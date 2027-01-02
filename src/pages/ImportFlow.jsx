import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Header } from '../components/Header';
import { CredentialSlips } from '../components/CredentialSlips';
import { LoadingCard, ErrorCard, Breadcrumb } from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import { useRoster } from '../lib/useRoster';
import { useSlipGuard } from '../lib/useSlipGuard';
import { KINDS, validateRows, summarise } from '../lib/importSpec';
import { downloadTemplate, parseFile } from '../lib/importXlsx';
import {
  fetchExistingIdentifiers, createBatch, insertRows,
  markPreviewed, cancelBatch, commitBatch, MAX_IMPORT_ROWS,
} from '../lib/importApi';
import {
  Download, Upload, AlertTriangle, AlertCircle, CheckCircle2, ArrowLeft,
} from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

/**
 * One import engine, three scopes.
 *
 *   section  — everyday path. Grade AND section come from the route, so the
 *              admin never types them and a row for another section is an
 *              error rather than a silent mis-file.
 *   grade    — onboarding path. Grade is locked, section is free per row but
 *              must already exist. import_batches.section stays null, which
 *              is honest: the batch genuinely spans sections.
 *   teachers — no section to scope to; a teacher spans several.
 */
export function ImportFlow({ scope }) {
  const navigate = useNavigate();
  const { gradeId, sectionId } = useParams();
  const { activeSchool, activeSchoolId, profile } = useAuth();
  const roster = useRoster();

  const kind = scope === 'teachers' ? 'teachers' : 'students';
  const spec = KINDS[kind];
  const lockedGrade = scope === 'section' || scope === 'grade' ? gradeId : null;
  const lockedSection = scope === 'section' ? sectionId : null;

  const [step, setStep] = useState('choose');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [batch, setBatch] = useState(null);
  const [results, setResults] = useState([]);
  const [parseInfo, setParseInfo] = useState(null);
  const [commitResult, setCommitResult] = useState(null);
  const [slips, setSlips] = useState([]);
  const fileRef = useRef(null);

  const backTo = scope === 'section'
    ? `/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}`
    : scope === 'grade'
      ? `/classes/${encodeURIComponent(gradeId)}`
      : '/teachers';

  const title = scope === 'section'
    ? `Add students to ${gradeId}-${sectionId}`
    : scope === 'grade'
      ? `Import whole grade ${gradeId}`
      : 'Import teachers';

  // Plaintext codes exist only here; guard every way out of the screen.
  const { guard, unguard, mayLeave, leaveTo } = useSlipGuard({
    busy: !!busy,
    slipShown: slips.length > 0,
    onClose: () => navigate(backTo, { replace: true }),
    message: 'The one-time codes on this screen cannot be shown again. ' +
      'Leave without printing them?',
  });
  const go = (path) => leaveTo(navigate, path);

  const knownSections = useMemo(() => {
    const set = new Set();
    for (const s of roster.data?.sections ?? []) {
      set.add(`${s.class_name ?? ''}|${s.section ?? ''}`);
    }
    return set;
  }, [roster.data]);

  const contextReady = !roster.loading && !roster.error && !!activeSchool?.code;
  const contextProblem = roster.error
    ? 'The roster could not be loaded, so rows cannot be checked against existing sections.'
    : !activeSchool?.code
      ? "This school's record could not be loaded, so the school_code column cannot be verified."
      : '';

  const summary = useMemo(() => summarise(results), [results]);
  const blocking = summary.errorRows > 0;

  const reset = () => {
    setStep('choose'); setBatch(null); setResults([]); setParseInfo(null);
    setCommitResult(null); setSlips([]); setError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file || !activeSchoolId) return;
    if (!contextReady) {
      setError(contextProblem || 'Still loading this school. Try again in a moment.');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setError('');
    setBusy('Reading the file…');
    let createdBatch = null;
    try {
      const parsed = await parseFile(file, kind);
      if (parsed.rows.length === 0) throw new Error('That file has a header row but no data rows.');
      if (parsed.rows.length > MAX_IMPORT_ROWS) {
        throw new Error(
          `That file has ${parsed.rows.length} rows. Split it into uploads of ` +
          `${MAX_IMPORT_ROWS} or fewer — the commit creates one account per row.`
        );
      }
      if (parsed.missingColumns.length) {
        throw new Error(
          `The file is missing required columns: ${parsed.missingColumns.join(', ')}. ` +
          'Download the template and use it as-is.'
        );
      }

      setBusy('Checking for existing records…');
      const existing = await fetchExistingIdentifiers(kind, activeSchoolId);

      setBusy('Validating rows…');
      const validated = validateRows(kind, parsed.rows, {
        schoolCode: activeSchool?.code,
        existing,
        knownSections,
        lockedGrade,
        lockedSection,
        seatsLicensed: activeSchool?.seats_licensed ?? 0,
        currentStudents: activeSchool?.active_students ?? 0,
      });

      setBusy('Staging the batch…');
      createdBatch = await createBatch({
        schoolId: activeSchoolId,
        kind,
        filename: file.name,
        className: lockedGrade,
        section: lockedSection,
        createdBy: profile?.id,
        totalRows: validated.length,
      });

      await insertRows(createdBatch.id, validated);
      await markPreviewed(createdBatch.id, summarise(validated));

      setBatch(createdBatch);
      setResults(validated);
      setParseInfo(parsed);
      setStep('preview');
    } catch (err) {
      if (createdBatch) await cancelBatch(createdBatch.id);
      setError(err?.message || 'Could not read that file.');
    } finally {
      setBusy('');
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleCommit() {
    if (!batch || blocking) return;
    setError('');
    setBusy('Creating accounts…');
    guard();
    try {
      const response = await commitBatch({
        batchId: batch.id, kind, total: results.length, onStatus: setBusy,
      });
      const byRow = new Map(results.map((r) => [r.row_number, r.raw]));
      const flat = [];
      for (const c of response.created ?? []) {
        const raw = byRow.get(c.row_number) ?? {};
        const group = kind === 'students'
          ? `Grade ${raw.grade ?? '—'} · Section ${raw.section ?? '—'}`
          : 'Staff';
        // No code when an account was made but its code could not be fetched;
        // its warning says so.
        if (c.credential_code) flat.push({
          role: kind === 'students' ? 'student' : 'teacher',
          name: c.name, login_id: c.login_id, credential_code: c.credential_code,
          expires_at: c.expires_at ?? null, group,
        });
        for (const extra of c.extra_slips ?? []) flat.push({ ...extra, group });
      }
      setCommitResult(response);
      setSlips(flat);
      if (flat.length === 0) unguard();
      setStep('done');
      roster.reload();
    } catch (err) {
      unguard();
      setError(err?.unsure
        ? `${err.message} When you are back online, press the button again. Nobody is created twice.`
        : err?.message || 'The commit failed.');
    } finally {
      setBusy('');
    }
  }

  const previewColumns = kind === 'students'
    ? ['admission_number', 'first_name', 'last_name', 'grade', 'section', 'roll_number']
    : ['employee_id', 'first_name', 'last_name', 'role', 'class_sections'];

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title={title} subtitle={dateStr} />

      <div className="px-4 pt-4">
        <div className="no-print">
          <Breadcrumb
            items={
              scope === 'teachers'
                ? [{ label: 'Teachers', onClick: () => go('/teachers') }, { label: 'Import' }]
                : scope === 'grade'
                  ? [
                    { label: 'Classes', onClick: () => go('/classes') },
                    { label: `Grade ${gradeId}`, onClick: () => go(`/classes/${encodeURIComponent(gradeId)}`) },
                    { label: 'Import' },
                  ]
                  : [
                    { label: `Grade ${gradeId}`, onClick: () => go(`/classes/${encodeURIComponent(gradeId)}`) },
                    { label: `Section ${sectionId}`, onClick: () => go(backTo) },
                    { label: 'Add students' },
                  ]
            }
          />
        </div>

        {busy && (
          <div className="mb-4">
            <LoadingCard />
            <p className="text-center text-[11px] text-gray-500 mt-2">{busy}</p>
          </div>
        )}
        {error && <div className="mb-4"><ErrorCard message={error} /></div>}

        {/* ------------------------------------------------------- CHOOSE */}
        {step === 'choose' && !busy && (
          <>
            <div className="rounded-[14px] border border-[#aed6f1] bg-[#e8f4fc] px-4 py-3 mb-4">
              <p className="text-[11px] text-[#1a5276] leading-relaxed">
                {scope === 'section' && (
                  <>Importing into <span className="font-bold">Grade {gradeId} — Section {sectionId}</span>.
                    Grade and section are set for you; a row for any other section is rejected.</>
                )}
                {scope === 'grade' && (
                  <>Importing across <span className="font-bold">Grade {gradeId}</span>.
                    Each row names its own section, which must already exist.</>
                )}
                {scope === 'teachers' && (
                  <>A teacher can span several sections, so list them in{' '}
                    <span className="font-mono">class_sections</span> as <span className="font-mono">9-A; 9-B</span>.</>
                )}
              </p>
            </div>

            {!contextReady && !roster.loading && (
              <div className="mb-3 flex items-start gap-2 rounded-[14px] border border-[#f5b7b1] bg-[#fdedec] px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 text-[#b03a2e] shrink-0 mt-px" />
                <div>
                  <p className="text-[11.5px] font-bold text-[#922b21] leading-tight mb-0.5">Import unavailable</p>
                  <p className="text-[10.5px] text-[#922b21]/85 leading-snug">{contextProblem}</p>
                </div>
              </div>
            )}

            <button
              onClick={() => downloadTemplate(kind, {
                schoolCode: activeSchool?.code, grade: lockedGrade, section: lockedSection,
              })}
              className="w-full bg-white rounded-[16px] p-4 shadow-sm border border-gray-200 flex items-center gap-4 hover:border-[#2980b9]/40 transition-colors text-left mb-3"
            >
              <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                <Download className="w-5 h-5 text-[#1a5276]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-gray-900">Download template</p>
                <p className="text-[10px] text-gray-500">
                  {spec.columns.length} columns
                  {lockedSection
                    ? `, pre-filled for ${gradeId}-${sectionId}`
                    : lockedGrade ? `, pre-filled for grade ${gradeId}` : ', with your school code'}
                </p>
              </div>
            </button>

            <label className={`block w-full bg-white rounded-[16px] p-4 shadow-sm border border-gray-200 transition-colors mb-5 ${
              contextReady ? 'hover:border-[#2980b9]/40 cursor-pointer' : 'opacity-50 cursor-not-allowed'
            }`}>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv"
                onChange={handleFile} disabled={!contextReady} className="hidden" />
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                  <Upload className="w-5 h-5 text-[#1a5276]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-gray-900">Upload filled file</p>
                  <p className="text-[10px] text-gray-500">.xlsx or .csv — parsed in your browser</p>
                </div>
              </div>
            </label>

            <div className="rounded-[16px] border border-gray-200 bg-white p-4">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Columns expected</p>
              <div className="flex flex-wrap gap-1.5">
                {spec.columns.map((c) => {
                  const fixed = (c.key === 'school_code')
                    || (lockedGrade && c.key === 'grade')
                    || (lockedSection && c.key === 'section');
                  return (
                    <span key={c.key}
                      className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] ${
                        fixed
                          ? 'border-[#a9dfbf] bg-[#eafaf1] text-[#1e8449] font-bold'
                          : c.required
                            ? 'border-[#aed6f1] bg-[#e8f4fc] text-[#1a5276] font-bold'
                            : 'border-gray-200 bg-gray-50 text-gray-500'
                      }`}>
                      {c.label}
                    </span>
                  );
                })}
              </div>
              <p className="text-[10px] text-gray-400 mt-2">
                Green columns are filled in for you · blue are required.
              </p>
            </div>
          </>
        )}

        {/* ------------------------------------------------------ PREVIEW */}
        {step === 'preview' && !busy && (
          <>
            <button
              onClick={async () => { if (batch) await cancelBatch(batch.id); reset(); }}
              className="flex items-center gap-1.5 text-[12px] font-bold text-[#2980b9] hover:text-[#1a5276] transition-colors bg-white px-3 py-1.5 rounded-lg w-fit shadow-sm border border-gray-100 mb-4"
            >
              <ArrowLeft className="w-4 h-4" /> Discard and start over
            </button>

            <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight mb-1">Preview</h2>
            <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
              <span className="font-mono">{batch?.filename}</span> — nothing has been created yet.
            </p>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: 'Rows', value: summary.total, tone: 'text-[#1a5276]' },
                { label: 'Errors', value: summary.errorRows, tone: summary.errorRows ? 'text-[#e74c3c]' : 'text-gray-400' },
                { label: 'Warnings', value: summary.warningRows, tone: summary.warningRows ? 'text-[#f39c12]' : 'text-gray-400' },
              ].map((s) => (
                <div key={s.label} className="rounded-[14px] border border-gray-200 bg-white p-3 text-center">
                  <p className={`text-[22px] font-bold leading-none ${s.tone}`}>{s.value}</p>
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1.5">{s.label}</p>
                </div>
              ))}
            </div>

            {parseInfo?.extraColumns?.length > 0 && (
              <div className="mb-3 flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-3.5 py-2.5">
                <AlertTriangle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <p className="text-[11px] font-medium text-[#8a6116] leading-snug">
                  Ignoring {parseInfo.extraColumns.length} unrecognised column
                  {parseInfo.extraColumns.length === 1 ? '' : 's'}: {parseInfo.extraColumns.join(', ')}
                </p>
              </div>
            )}

            {blocking ? (
              <div className="mb-4 flex items-start gap-2 rounded-[14px] border border-[#f5b7b1] bg-[#fdedec] px-3.5 py-2.5">
                <AlertCircle className="w-4 h-4 text-[#b03a2e] shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-[#922b21] leading-snug">
                  {summary.errorRows} row{summary.errorRows === 1 ? '' : 's'} must be fixed before
                  this can be committed. Correct the file and upload it again.
                </p>
              </div>
            ) : (
              <div className="mb-4 flex items-start gap-2 rounded-[14px] border border-[#a9dfbf] bg-[#eafaf1] px-3.5 py-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1e8449] shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-[#186a3b] leading-snug">
                  {summary.total} row{summary.total === 1 ? '' : 's'} ready.
                  {summary.warningRows > 0 && ' Warnings do not block the import.'}
                </p>
              </div>
            )}

            <div className="rounded-[16px] overflow-hidden border border-gray-200 mb-4">
              {results.map((r) => {
                const hasError = r.errors.length > 0;
                const hasWarning = !hasError && r.warnings.length > 0;
                return (
                  <div key={r.row_number}
                    className={`px-4 py-3 border-b border-gray-100 last:border-0 ${
                      hasError ? 'bg-[#fdedec]' : hasWarning ? 'bg-[#fef5e7]' : 'bg-white'
                    }`}>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-[10px] font-bold text-gray-400 shrink-0">#{r.row_number}</span>
                      <p className="text-[12.5px] font-bold text-gray-900 truncate">
                        {[r.raw.first_name, r.raw.last_name].filter(Boolean).join(' ') || '—'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mb-1">
                      {previewColumns.map((c) => (
                        <span key={c} className="text-[10px] text-gray-500">
                          <span className="text-gray-400">{c}:</span>{' '}
                          <span className="font-medium text-gray-700">{r.raw[c] || '—'}</span>
                        </span>
                      ))}
                    </div>
                    {r.errors.map((e, i) => (
                      <p key={`e${i}`} className="text-[10.5px] font-semibold text-[#b03a2e] leading-snug mt-0.5">✕ {e}</p>
                    ))}
                    {r.warnings.map((w, i) => (
                      <p key={`w${i}`} className="text-[10.5px] font-medium text-[#b9770e] leading-snug mt-0.5">! {w}</p>
                    ))}
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleCommit}
              disabled={blocking}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#1a5276] to-[#2980b9] text-white font-bold text-[14px] shadow-lg transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {blocking ? 'Fix the errors to continue' : `Create ${summary.valid} account${summary.valid === 1 ? '' : 's'}`}
            </button>
          </>
        )}

        {/* --------------------------------------------------------- DONE */}
        {step === 'done' && !busy && commitResult && (
          <>
            <div className="no-print mb-4 rounded-[16px] border border-[#a9dfbf] bg-[#eafaf1] p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-[#1e8449]" />
                <h2 className="text-[15px] font-bold text-[#186a3b]">
                  {commitResult.created_count} account{commitResult.created_count === 1 ? '' : 's'} created
                </h2>
              </div>
              <p className="text-[11px] text-[#186a3b]/85 leading-snug">
                {slips.length} slip{slips.length === 1 ? '' : 's'} to hand out.
              </p>
            </div>

            {commitResult.failed_count > 0 && (
              <div className="no-print mb-4 rounded-[16px] border border-[#f5b7b1] bg-[#fdedec] p-4">
                <p className="text-[12px] font-bold text-[#922b21] mb-1.5">
                  {commitResult.failed_count} row{commitResult.failed_count === 1 ? '' : 's'} failed
                </p>
                {(commitResult.failed ?? []).map((f) => (
                  <p key={f.row_number} className="text-[10.5px] text-[#922b21]/85 leading-snug">
                    #{f.row_number}: {f.error}
                  </p>
                ))}
              </div>
            )}

            {(commitResult.created ?? []).some((c) => c.warnings?.length > 0) && (
              <div className="no-print mb-4 rounded-[16px] border border-[#f8c471] bg-[#fef5e7] p-4">
                {commitResult.created.flatMap((c) => (c.warnings ?? []).map((w, i) => (
                  <p key={`${c.row_number}-${i}`} className="text-[10.5px] font-medium text-[#8a6116] leading-snug">
                    #{c.row_number}: {w}
                  </p>
                )))}
              </div>
            )}

            {slips.length > 0 && (
              <CredentialSlips slips={slips} schoolName={activeSchool?.name} schoolCode={activeSchool?.code} />
            )}

            <button
              onClick={() => go(backTo)}
              className="no-print mt-5 w-full rounded-xl bg-[#1a5276] hover:bg-[#154360] py-3 text-[12.5px] font-bold text-white transition-colors"
            >
              {scope === 'section' ? `Back to section ${sectionId}` : scope === 'grade' ? `Back to grade ${gradeId}` : 'Back to teachers'}
            </button>
            <button
              onClick={() => { if (mayLeave()) { unguard(); reset(); } }}
              className="no-print mt-2 w-full rounded-xl border border-gray-200 bg-white py-2.5 text-[12px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Import another file
            </button>
          </>
        )}
      </div>
    </div>
  );
}
