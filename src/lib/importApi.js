import { supabase, SUPABASE_URL } from './supabase';
import { fetchAll, reissueCredential } from './queries';
import { KINDS, validateRows, summarise } from './importSpec';

/** Identifiers already taken at this school, upper-cased for comparison. */
export async function fetchExistingIdentifiers(kindKey, schoolId) {
  const spec = KINDS[kindKey];
  const table = kindKey === 'students' ? 'students' : 'teachers';

  const data = await fetchAll(() => supabase
    .from(table)
    .select(spec.identifier)
    .eq('school_id', schoolId)
    .order('id'));

  return new Set(
    data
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
 * admin can navigate away. Screens call commitBatch, which also copes with an
 * answer that never arrives.
 *
 * An error with `replyLost` set means the accounts may or may not exist; the
 * batch's own rows say which.
 */
async function commitImport(batchId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Your session expired. Sign in again.');

  const replyLost = () =>
    Object.assign(new Error('No clear answer came back from the server.'), { replyLost: true });

  let res;
  let body;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/commit-import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ batch_id: batchId }),
    });
    body = await res.json();
  } catch {
    throw replyLost();
  }

  if (res.ok && Array.isArray(body?.created)) return body;
  // Both mean an earlier try, whose answer was lost, already did the work.
  if (res.status === 409 || body?.error === 'No valid rows to commit') throw replyLost();
  if (body?.error) throw new Error(body.error);
  // Anything else from 500 up is the server being cut off, perhaps part way.
  if (res.ok || res.status >= 500) throw replyLost();
  throw new Error(body?.message || `Commit failed (${res.status}).`);
}

const CHECK_EVERY_MS = 2000;
// One account takes a second or two, so this long without a new one means the
// server has stopped rather than being slow.
const QUIET_MS = 30000;

const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const madeCount = (state) => state?.rows.filter((r) => r.created_user_id).length ?? 0;
const isLeft = (row) => !row.created_user_id && !(row.errors?.length > 0);

async function readBatch(batchId) {
  const [{ data, error }, rows] = await Promise.all([
    supabase.from('import_batches').select('status').eq('id', batchId).single(),
    fetchAll(() => supabase
      .from('import_rows')
      .select('row_number, raw, errors, created_user_id')
      .eq('batch_id', batchId)
      .order('row_number')),
  ]);
  if (error) throw error;
  return { status: data.status, rows };
}

/** The batch once the server has finished with it, or null if it can't be read. */
async function settledBatch(batchId) {
  let made = -1;
  let quietSince = Date.now();
  for (;;) {
    const state = await readBatch(batchId).catch(() => null);
    if (state && state.status !== 'previewed') return state;
    if (state && madeCount(state) !== made) {
      made = madeCount(state);
      quietSince = Date.now();
    }
    if (Date.now() - quietSince >= QUIET_MS) return state;
    await pause(CHECK_EVERY_MS);
  }
}

/**
 * New codes for accounts whose first codes were lost with the answer. Nobody
 * ever saw those, so replacing them takes nothing away from anyone.
 */
async function recoverCodes(kind, rows) {
  const table = kind === 'students' ? 'students' : 'teachers';
  const loginIds = new Map();
  for (let i = 0; i < rows.length; i += 100) {
    const { data } = await supabase
      .from(table)
      .select('user_id, login_id')
      .in('user_id', rows.slice(i, i + 100).map((r) => r.created_user_id));
    for (const p of data ?? []) loginIds.set(p.user_id, p.login_id);
  }

  const created = [];
  for (const row of rows) {
    const loginId = loginIds.get(row.created_user_id);
    // Asked twice at most: a second new code is harmless if the first was lost.
    const code = loginId
      ? await reissueCredential(row.created_user_id)
        .catch(() => reissueCredential(row.created_user_id))
        .catch(() => null)
      : null;

    const warnings = [];
    if (!code) warnings.push('The account was created, but its login code could not be fetched. Use "Reissue" to make a new one.');
    if (row.raw.parent_guardian_name) {
      warnings.push('The connection dropped, so if a new parent login was made, its code was lost. Ask InMind support to replace it.');
    }
    created.push({
      row_number: row.row_number,
      user_id: row.created_user_id,
      name: [row.raw.first_name, row.raw.last_name].filter(Boolean).join(' '),
      login_id: loginId ?? null,
      credential_code: code,
      expires_at: null,
      extra_slips: [],
      warnings,
    });
  }
  return created;
}

/**
 * Commits a batch and always comes back with what really happened.
 *
 * When the answer is lost (the internet drops, or a big file outlasts the
 * server's time limit) the accounts may still have been made. The batch's rows
 * record each one, so this reads them, lets the server finish any that are
 * left (it skips those already made), and gets new codes for the lost ones.
 *
 * An error with `unsure` set means even that could not be read.
 */
export async function commitBatch({ batchId, kind, total, onStatus }) {
  let state = null;
  let answer = null;
  let stopped = 'The server stopped before this row. Import it again.';

  for (;;) {
    try {
      answer = await commitImport(batchId);
      break;
    } catch (err) {
      const before = madeCount(state);
      if (!err.replyLost) {
        if (!before) throw err;
        stopped = err.message;
        break;
      }
      onStatus?.('The connection dropped. Checking what was created…');
      state = await settledBatch(batchId);
      if (!state) {
        throw Object.assign(
          new Error('The connection was lost, so we do not know if the accounts were created.'),
          { unsure: true }
        );
      }
      const moreToDo = state.status === 'previewed' && state.rows.some(isLeft);
      if (!moreToDo || madeCount(state) <= before) break;
      onStatus?.('Creating the remaining accounts…');
    }
  }

  // Fewer than expected: an earlier try made the others, and its codes are lost.
  const answered = new Set([...(answer?.created ?? []), ...(answer?.failed ?? [])].map((r) => r.row_number));
  let unread = false;
  if (answer && !state && answered.size < total) {
    state = await settledBatch(batchId);
    unread = !state;
  }

  const others = (state?.rows ?? []).filter((r) => !answered.has(r.row_number));
  const lost = others.filter((r) => r.created_user_id);

  if (!answer && lost.length === 0 && state.status !== 'failed') {
    throw new Error(
      state.status === 'cancelled'
        ? 'This import expired before it was finished. Nothing was created. Start again.'
        : 'The connection dropped and no account was created. Check your internet and try again.'
    );
  }

  if (lost.length) onStatus?.('Making new login codes…');
  const created = [...(answer?.created ?? []), ...await recoverCodes(kind, lost)]
    .sort((a, b) => a.row_number - b.row_number);
  const failed = [
    ...(answer?.failed ?? []),
    ...others.filter((r) => !r.created_user_id).map((r) => ({
      row_number: r.row_number,
      error: r.errors?.length ? r.errors.join(' ') : stopped,
    })),
    ...(unread ? [{
      row_number: '?',
      error: 'Some accounts were made in an earlier try and have no code here. Use "Reissue" for them.',
    }] : []),
  ];

  return { created, failed, created_count: created.length, failed_count: failed.length };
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
  // Checked now rather than when the form opened: a check that failed then used
  // to pass as "no one has this number".
  let existing;
  try {
    existing = await fetchExistingIdentifiers(kind, schoolId);
  } catch {
    const number = kind === 'students' ? 'admission number' : 'employee code';
    throw new Error(
      `Could not check if this ${number} is already used. Nothing was created. Check your internet and try again.`
    );
  }

  const validated = validateRows(kind, [row], { ...context, existing });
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

  let response;
  try {
    response = await commitBatch({ batchId: batch.id, kind, total: 1 });
  } catch (err) {
    if (!err.unsure) throw err;
    throw new Error(
      'The connection was lost, so we do not know if the account was created. When you are back online, ' +
      'reload this page and look for this person in the list. If they are there, use "Reissue" to get their login code.'
    );
  }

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
