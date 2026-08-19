import { useEffect, useState } from 'react';
import { X, Filter } from 'lucide-react';

const SORTS = [
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'roll', label: 'Roll number' },
  { id: 'login', label: 'Login ID' },
];

const CREDENTIALS = [
  { id: 'All', label: 'Any' },
  { id: 'unused', label: 'Unused' },
  { id: 'redeemed', label: 'Redeemed' },
  { id: 'expired', label: 'Expired' },
  { id: 'none', label: 'Not issued' },
];

/**
 * Filters are account-level only — status, credential state, sort order.
 * There is deliberately nothing here about scores or attendance: this console
 * manages accounts and never surfaces behavioural data.
 */
export function FilterStudentsModal({ isOpen, onClose, onApply, config, statuses }) {
  const [status, setStatus] = useState(config.status);
  const [credential, setCredential] = useState(config.credential);
  const [sortBy, setSortBy] = useState(config.sortBy);

  // Re-sync whenever the sheet is reopened, so a cancelled edit doesn't stick.
  useEffect(() => {
    if (isOpen) {
      setStatus(config.status);
      setCredential(config.credential);
      setSortBy(config.sortBy);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const statusOptions = ['All', ...statuses];

  const Chip = ({ active, children, onClick }) => (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-xl text-[11.5px] font-bold border transition-colors ${
        active
          ? 'bg-[#1a5276] text-white border-[#1a5276]'
          : 'bg-white text-gray-600 border-gray-200 hover:border-[#2980b9]/40'
      }`}
    >
      {children}
    </button>
  );

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[440px] rounded-t-[20px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#1a5276]" />
            <h2 className="text-[15px] font-bold text-gray-900">Filter students</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="size-8 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="px-5 py-5 max-h-[60dvh] overflow-y-auto">
          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Status</p>
          <div className="flex flex-wrap gap-2 mb-5">
            {statusOptions.map((opt) => (
              <Chip key={opt} active={status === opt} onClick={() => setStatus(opt)}>{opt}</Chip>
            ))}
          </div>

          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Login code</p>
          <div className="flex flex-wrap gap-2 mb-5">
            {CREDENTIALS.map((opt) => (
              <Chip key={opt.id} active={credential === opt.id} onClick={() => setCredential(opt.id)}>{opt.label}</Chip>
            ))}
          </div>

          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sort by</p>
          <div className="flex flex-wrap gap-2">
            {SORTS.map((opt) => (
              <Chip key={opt.id} active={sortBy === opt.id} onClick={() => setSortBy(opt.id)}>{opt.label}</Chip>
            ))}
          </div>
        </div>

        <div className="flex gap-3 border-t border-gray-100 px-5 py-4">
          <button
            onClick={() => { setStatus('All'); setCredential('All'); setSortBy('name'); }}
            className="flex-1 rounded-xl border border-gray-200 py-3 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={() => { onApply({ status, credential, sortBy }); onClose(); }}
            className="flex-1 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] py-3 text-[12.5px] font-bold text-white transition-colors"
          >
            Apply
          </button>
        </div>
      </div>
    </>
  );
}
