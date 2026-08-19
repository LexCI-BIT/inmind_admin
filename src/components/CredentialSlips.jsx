import { Printer, KeyRound, AlertTriangle } from 'lucide-react';
import { formatDate } from './ui';

const ROLE_LABEL = { student: 'Student', teacher: 'Teacher', parent: 'Parent / Guardian' };

/**
 * Printable one-time credential slips.
 *
 * These codes exist in plaintext exactly once, in the commit-import response —
 * the database holds only hashes. If this screen is closed before the slips are
 * printed, the codes are gone and every affected account has to be re-issued.
 * Hence the standing warning and the beforeunload guard on the parent screen.
 */
export function CredentialSlips({ slips, schoolName, schoolCode }) {
  const groups = slips.reduce((acc, slip) => {
    const key = slip.group || 'Other';
    (acc[key] ||= []).push(slip);
    return acc;
  }, {});

  const groupNames = Object.keys(groups).sort();

  return (
    <div>
      <div className="no-print mb-4 flex items-start gap-2 rounded-[14px] border border-[#f5b7b1] bg-[#fdedec] px-3.5 py-3">
        <AlertTriangle className="w-4 h-4 text-[#b03a2e] shrink-0 mt-px" />
        <div>
          <p className="text-[12px] font-bold text-[#922b21] leading-tight mb-0.5">
            Print these now — they cannot be shown again
          </p>
          <p className="text-[10.5px] text-[#922b21]/85 leading-snug">
            Only a hash of each code is stored. Once you leave this screen the
            plaintext is unrecoverable and the accounts must be re-issued.
          </p>
        </div>
      </div>

      <button
        onClick={() => window.print()}
        className="no-print mb-5 w-full flex items-center justify-center gap-2 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] py-3 text-[13px] font-bold text-white transition-colors"
      >
        <Printer className="w-4 h-4" />
        Print {slips.length} slip{slips.length === 1 ? '' : 's'}
      </button>

      <div id="slips">
        {groupNames.map((groupName) => (
          <section key={groupName} className="mb-6">
            <h3 className="text-[13px] font-bold text-gray-900 mb-2 pb-1 border-b border-gray-200">
              {groupName} · {groups[groupName].length} slip{groups[groupName].length === 1 ? '' : 's'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groups[groupName].map((slip, i) => (
                <article
                  key={`${slip.login_id}-${i}`}
                  className="slip rounded-[12px] border border-gray-300 bg-white p-4"
                >
                  <div className="flex items-baseline justify-between gap-2 mb-3 pb-2 border-b border-gray-200">
                    <span className="text-[13px] font-extrabold text-[#1a5276] italic">InMind</span>
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">
                      {ROLE_LABEL[slip.role] || slip.role}
                    </span>
                  </div>

                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Name</p>
                  <p className="text-[14px] font-bold text-gray-900 leading-tight mb-3">
                    {slip.name || '—'}
                  </p>

                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Login ID</p>
                  <p className="font-mono text-[13px] font-bold text-gray-800 break-all mb-3">
                    {slip.login_id}
                  </p>

                  <div className="rounded-lg border border-[#aed6f1] bg-[#e8f4fc] px-3 py-2 mb-3">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <KeyRound className="w-3 h-3 text-[#1a5276]" />
                      <p className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider">
                        One-time code
                      </p>
                    </div>
                    <p className="font-mono text-[15px] font-extrabold text-[#1a5276] tracking-wide break-all">
                      {slip.credential_code}
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[9px] text-gray-400">Use before</span>
                    <span className="text-[10.5px] font-bold text-gray-700">
                      {slip.expires_at ? formatDate(slip.expires_at) : '14 days from issue'}
                    </span>
                  </div>
                  <p className="text-[8.5px] text-gray-400 leading-snug mt-2">
                    {schoolName}{schoolCode ? ` · ${schoolCode}` : ''} — sign in at the InMind app
                    and set your own password.
                  </p>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
