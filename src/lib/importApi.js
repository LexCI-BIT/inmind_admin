import { supabase, SUPABASE_URL } from './supabase';
import { KINDS, validateRows, summarise } from './importSpec';

/** Identifiers already taken at this school, upper-cased for comparison. */
export async function fetchExistingIdentifiers(kindKey, schoolId) {
  const spec = KINDS[kindKey];
  const table = kindKey === 'students' ? 'students' : 'teachers';

  const { data, error } = await supabase
    .from(table)
    .select(spec.identifier)
    .eq('school_id', schoolId);

  if (error) throw error;

  return new Set(
    (data ?? [])
      .map((r) => String(r[spec.identifier] ?? '').trim().toUpperCase())
      .filter(Boolean)
  );
}

/** Creates the staging batch. Status starts at 'validating'. */
export async function createBatch({ schoolId, kind, filename, className, section, createdBy, totalRows }) {
  const { data, error } = await supabase
    .from('import_batches')
    .insert({
      school_id: schoolId,
      kind,
      filename,
      class_name: className || null,
      section: section || null,
      status: 'validating',
      total_rows: totalRows,
      created_by: createdBy,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Stages the whole file in one insert, carrying the validation result with it.
 *
 * An earlier version inserted `raw` first and then upserted errors/warnings by
 * primary key. That cannot work: import_rows.id is GENERATED ALWAYS AS
 * IDENTITY, and PostgREST's upsert is an INSERT ... ON CONFLICT, so sending an
 * explicit id is rejected outright with "cannot insert a non-DEFAULT value
 * into column id". Validating before the insert reaches the same end state —
 * staged rows holding raw + errors + warnings — in a single round trip.
 */
export async function insertRows(batchId, results) {
  const payload = results.map((r) => ({
    batch_id: batchId,
    row_number: r.row_number,
    raw: r.raw,
    errors: r.errors,
    warnings: r.warnings,
  }));

  const { data, error } = await supabase
    .from('import_rows')
    .insert(payload)
    .select('id, row_number');

  if (error) throw error;
  return data ?? [];
}

export async function markPreviewed(batchId, summary) {
  const { error } = await supabase
    .from('import_batches')
    .update({
      status: 'previewed',
      total_rows: summary.total,
      valid_rows: summary.valid,
      error_rows: summary.errorRows,
    })
    .eq('id', batchId);

  if (error) throw error;
}

export async function cancelBatch(batchId) {
  // Best effort: a stranded 'validating' batch is noise in the audit trail,
  // but failing to tidy it must never surface as an error to the admin.
  await supabase.from('import_batches').update({ status: 'cancelled' }).eq('id', batchId);
}

/**
 * Commits via the edge function. This is the only server-side step: it creates
 * the auth users, profiles, enrolments, parent links, teacher_class rows and
 * one-time credentials under the service role.
 *
 * The response is the ONLY time plaintext credential codes exist — the database
 * stores hashes only. Whatever calls this must render the slips before the
 * admin can navigate away.
 */
export async function commitImport(batchId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Your session expired. Sign in again.');

  const res = await fetch(`${SUPABASE_URL}/functions/v1/commit-import`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ batch_id: batchId }),
  });

  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error(`Commit failed (${res.status}).`);
  }

  if (!res.ok) throw new Error(body?.error || `Commit failed (${res.status}).`);
  return body;
}

/** Batch history for the import screen. */
export async function fetchBatches(schoolId, limit = 10) {
  const { data, error } = await supabase
    .from('import_batches')
    .select('id, kind, class_name, section, filename, status, total_rows, valid_rows, error_rows, created_at, committed_at')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

/** Hard cap on one upload. Stated in the UI, so it has to be enforced. */
export const MAX_IMPORT_ROWS = 500;

/**
 * Single-record add, routed through the import pipeline.
 *
 * The browser holds the anon key and cannot create auth users, so every
 * account has to be born in commit-import regardless. Rather than build a
 * second creation path, a manual entry becomes a one-row batch: same
 * validation, same staging rows, same audit entry, same credential slip.
 */
export async function createRecordManually({ kind, schoolId, createdBy, row, context }) {
  const validated = validateRows(kind, [row], context);
  const summary = summarise(validated);

  if (summary.errorRows > 0) {
    return { ok: false, errors: validated[0].errors, warnings: validated[0].warnings };
  }

  const batch = await createBatch({
    schoolId,
    kind,
    filename: 'manual entry',
    createdBy,
    totalRows: 1,
  });

  try {
    await insertRows(batch.id, validated);
    await markPreviewed(batch.id, summary);
  } catch (err) {
    await cancelBatch(batch.id);
    throw err;
  }

  const response = await commitImport(batch.id);

  if (!response.created_count) {
    const reason = response.failed?.[0]?.error || 'The account could not be created.';
    return { ok: false, errors: [reason], warnings: validated[0].warnings };
  }

  // The server can add its own, such as a class that could not be saved.
  const warnings = [...validated[0].warnings, ...(response.created?.[0]?.warnings ?? [])];
  return { ok: true, response, warnings };
}

export const createStudentManually = (args) => createRecordManually({ ...args, kind: 'students' });
export const createTeacherManually = (args) => createRecordManually({ ...args, kind: 'teachers' });

/**
 * Cancels previewed/validating batches older than 24h.
 *
 * The database function is the authority — this is only called so the history
 * screen does not display a stale batch as if it were still committable.
 */
export async function expireStaleBatches() {
  const { data, error } = await supabase.rpc('expire_stale_import_batches');
  if (error) throw error;
  return data ?? 0;
}
