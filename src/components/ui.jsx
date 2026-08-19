import { AlertCircle, Inbox } from 'lucide-react';

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function LoadingCard() {
  return (
    <div className="bg-white rounded-[16px] p-8 shadow-sm border border-gray-100/50 grid place-items-center">
      <div className="size-7 rounded-full border-[3px] border-[#1a5276]/20 border-t-[#1a5276] animate-spin" />
    </div>
  );
}

export function ErrorCard({ message }) {
  return (
    <div className="flex items-start gap-2 rounded-[16px] border border-red-200 bg-red-50 px-4 py-3">
      <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
      <p className="text-[12px] font-medium text-red-700 leading-snug">{message}</p>
    </div>
  );
}

export function EmptyCard({ title, body }) {
  return (
    <div className="rounded-[16px] border border-dashed border-gray-300 bg-white px-4 py-8 text-center">
      <Inbox className="w-6 h-6 text-gray-300 mx-auto mb-2" />
      <p className="text-[13px] font-bold text-gray-800 mb-1">{title}</p>
      {body && <p className="text-[11.5px] text-gray-500 leading-relaxed max-w-[280px] mx-auto">{body}</p>}
    </div>
  );
}

const RECORD_TONE = {
  active: 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]',
  inactive: 'bg-gray-100 text-gray-600 border-gray-200',
  suspended: 'bg-[#fdedec] text-[#b03a2e] border-[#f5b7b1]',
  transferred: 'bg-[#fef5e7] text-[#b9770e] border-[#f8c471]',
};

export function StatusPill({ status, small = false }) {
  const tone = RECORD_TONE[String(status || '').toLowerCase()] || 'bg-gray-100 text-gray-600 border-gray-200';
  return (
    <span className={`inline-block rounded-full border font-bold capitalize ${tone} ${small ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]'}`}>
      {status || '—'}
    </span>
  );
}

const CREDENTIAL_TONE = {
  unused: 'bg-[#e8f4fc] text-[#1a5276] border-[#aed6f1]',
  redeemed: 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]',
  expired: 'bg-[#fdedec] text-[#b03a2e] border-[#f5b7b1]',
  none: 'bg-gray-100 text-gray-500 border-gray-200',
};

/** State of a one-time login code. The plaintext code exists only in the
 *  commit-import response — only hashes are stored, so it is never shown. */
export function CredentialPill({ state, small = false }) {
  return (
    <span className={`inline-block rounded-full border font-bold whitespace-nowrap ${CREDENTIAL_TONE[state.key]} ${small ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]'}`}>
      {state.label}
    </span>
  );
}

/** Monospaced login id, or a clear placeholder when one was never issued. */
export function LoginId({ value }) {
  if (!value) return <span className="text-[11px] text-gray-400 italic">no login id</span>;
  return (
    <span className="font-mono text-[11px] font-semibold text-gray-700 break-all">{value}</span>
  );
}

export function Breadcrumb({ items }) {
  return (
    <div className="flex items-center gap-1.5 mb-4 flex-wrap">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-[10px] text-gray-300">›</span>}
          {item.onClick ? (
            <button onClick={item.onClick} className="text-[10px] text-gray-400 hover:text-[#2980b9] transition-colors">
              {item.label}
            </button>
          ) : (
            <span className="text-[10px] font-bold text-[#1a5276]">{item.label}</span>
          )}
        </span>
      ))}
    </div>
  );
}
