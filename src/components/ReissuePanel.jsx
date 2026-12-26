import { useEffect, useState } from 'react';
import { KeyRound, AlertTriangle, X } from 'lucide-react';
import { CredentialSlips } from './CredentialSlips';
import { reissueMany } from '../lib/queries';
import { setNavGuard, clearNavGuard } from '../lib/navGuard';

/**
 * Reissue one-time codes for a selection of people.
 *
 * Two states: confirm, then the printable slips. The slips are the point —
 * a lost code cannot be looked up, only replaced, so the sheet is the only
 * moment the new plaintext exists.
 *
 * The nav guard is armed while slips are on screen because a sidebar click is
 * a React Router transition and fires no beforeunload; without it, navigating
 * away silently destroys codes that would then need reissuing again.
 */
export function ReissuePanel({ people, schoolName, schoolCode, onClose, onDone }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => clearNavGuard(), []);

  async function run() {
    setBusy(true);
    setError('');
    try {
      const outcome = await reissueMany(people);
      if (!outcome.slips.length) {
        // Every one failed — show why rather than an empty sheet.
        setError(outcome.failures.map((f) => `${f.name}: ${f.message}`).join(' · ')
          || 'No codes could be reissued.');
        setBusy(false);
        return;
      }
      setResult(outcome);
      setNavGuard('The new codes are shown only once. Leave without printing them?');
      onDone?.();
    } catch (e) {
      setError(e.message || 'Could not reissue.');
    }
    setBusy(false);
  }

  function close() {
    if (result && !window.confirm(
      'The new codes are shown only once and cannot be retrieved. Close anyway?')) return;
    clearNavGuard();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 no-print" onClick={close} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-[18px] shadow-2xl">
        <div className="no-print flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#eaf2f8] grid place-items-center shrink-0">
              <KeyRound className="w-[18px] h-[18px] text-[#1a5276]" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900 leading-tight">
                {result ? 'New codes issued' : 'Reissue login codes'}
              </h2>
              <p className="text-[12px] text-gray-500 mt-0.5">
                {result
                  ? `${result.slips.length} slip${result.slips.length === 1 ? '' : 's'} — print them now`
                  : `${people.length} ${people.length === 1 ? 'person' : 'people'} selected`}
              </p>
            </div>
          </div>
          <button onClick={close} className="text-gray-400 hover:text-gray-700 p-1" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-[14px] border border-[#f5b7b1] bg-[#fdedec] px-4 py-3">
              <p className="text-[12px] text-[#922b21] leading-relaxed">{error}</p>
            </div>
          )}

          {!result ? (
            <>
              <div className="flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-4 py-3 mb-5">
                <AlertTriangle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <p className="text-[12px] text-[#8a6116] leading-relaxed">
                  Their current codes stop working immediately. Anyone who has already
                  signed in and set a password is unaffected by that password — but they
                  will be asked to set a new one again.
                </p>
              </div>

              <ul className="mb-6 max-h-[220px] overflow-y-auto rounded-[14px] border border-gray-200 divide-y divide-gray-100">
                {people.map((p) => (
                  <li key={p.user_id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-semibold text-gray-900 truncate">{p.name}</span>
                    <span className="text-[11px] font-mono text-gray-500 shrink-0">{p.login_id}</span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end gap-3">
                <button onClick={close}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-[13px] font-bold text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={run} disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] text-[13px] font-bold text-white disabled:opacity-60">
                  {busy ? 'Reissuing…' : `Reissue ${people.length} code${people.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </>
          ) : (
            <>
              {result.failures.length > 0 && (
                <div className="no-print mb-4 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-4 py-3">
                  <p className="text-[12px] font-bold text-[#8a6116] mb-1">
                    {result.failures.length} could not be reissued
                  </p>
                  {result.failures.map((f) => (
                    <p key={f.name} className="text-[11.5px] text-[#8a6116]/90 leading-snug">
                      {f.name}: {f.message}
                    </p>
                  ))}
                </div>
              )}
              <CredentialSlips slips={result.slips} schoolName={schoolName} schoolCode={schoolCode} />
              <button onClick={close}
                className="no-print mt-5 w-full py-3 rounded-xl border border-gray-200 text-[13px] font-bold text-gray-700 hover:bg-gray-50">
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
