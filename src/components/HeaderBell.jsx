import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, X } from 'lucide-react';
import { LoadingCard, ErrorCard, EmptyCard } from './ui';
import { supabase } from '../lib/supabase';

// my_unread_count looks at the newest 100, so the panel loads the same 100.
// Fewer would leave the dot on with nothing unread to show for it.
const LIMIT = 100;

const formatWhen = (value) => new Date(value).toLocaleString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  hour12: true, timeZone: 'Asia/Kolkata',
});

function BellPanel({ countError, refreshCount, onClose }) {
  const [items, setItems] = useState(null); // null while loading
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    refreshCount();
    supabase.rpc('my_notifications', { p_limit: LIMIT }).then(({ data, error: e }) => {
      if (!alive) return;
      if (e) setError(e.message || 'Unknown error');
      else setItems(data ?? []);
    });
    return () => { alive = false; };
  }, [refreshCount]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unread = (items ?? []).filter((n) => !n.read_at);

  // Only the ids on screen: one that arrives meanwhile must stay unread.
  const markRead = async (ids) => {
    setSaving(true);
    setSaveError('');
    const { error: e } = await supabase.rpc('mark_notifications_read', { p_ids: ids });
    if (e) {
      setSaveError(e.message || 'Unknown error');
    } else {
      const now = new Date().toISOString();
      setItems((list) => list.map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)));
      await refreshCount();
    }
    setSaving(false);
  };

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-x-0 top-[60px] z-50 mx-auto w-full max-w-[440px] px-3 pointer-events-none">
        <div role="dialog" aria-modal="true" aria-label="My notifications" className="rounded-[16px] bg-white shadow-2xl pointer-events-auto flex flex-col max-h-[75dvh]">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <h2 className="text-[14px] font-bold text-gray-900">My notifications</h2>
            <div className="flex items-center gap-2">
              {unread.length > 0 && (
                <button
                  onClick={() => markRead(unread.map((n) => n.id))}
                  disabled={saving}
                  className="text-[11.5px] font-bold text-[#2980b9] hover:text-[#1a5276] disabled:opacity-40"
                >
                  {saving ? 'Saving…' : 'Mark all as read'}
                </button>
              )}
              <button autoFocus onClick={onClose} aria-label="Close notifications" className="size-8 rounded-lg hover:bg-gray-100 grid place-items-center">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-3 flex flex-col gap-2">
            {countError && <ErrorCard message={`Could not check for unread notifications: ${countError}`} />}
            {saveError && <ErrorCard message={`Could not mark as read: ${saveError}`} />}
            {error && <ErrorCard message={`Could not load notifications: ${error}`} />}
            {!error && !items && <LoadingCard />}
            {items?.length === 0 && (
              <EmptyCard title="No notifications" body="Messages sent to you will show here." />
            )}
            {items?.map((n) => (
              <div key={n.id} className={`rounded-xl border px-3.5 py-3 ${n.read_at ? 'border-gray-100 bg-white' : 'border-[#aed6f1] bg-[#e8f4fc]'}`}>
                <div className="flex items-start gap-2">
                  {!n.read_at && <span aria-label="Unread" role="img" className="size-[6px] rounded-full bg-red-500 shrink-0 mt-[6px]" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-gray-900 leading-snug break-words">{n.title}</p>
                    {n.body && <p className="text-[11.5px] text-gray-600 leading-snug mt-0.5 whitespace-pre-line break-words">{n.body}</p>}
                    <div className="flex items-center justify-between gap-3 mt-1.5">
                      <p className="text-[10px] text-gray-400">{formatWhen(n.created_at)}</p>
                      {!n.read_at && (
                        <button
                          onClick={() => markRead([n.id])}
                          disabled={saving}
                          className="text-[10.5px] font-bold text-[#2980b9] hover:text-[#1a5276] disabled:opacity-40"
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

export function HeaderBell() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [countError, setCountError] = useState('');
  const buttonRef = useRef(null);

  // A count that failed shows no dot; the panel says why.
  const refreshCount = useCallback(async () => {
    const { data, error } = await supabase.rpc('my_unread_count');
    setUnread(error ? 0 : data ?? 0);
    setCountError(error ? error.message || 'Unknown error' : '');
  }, []);

  useEffect(() => { refreshCount(); }, [refreshCount]);

  const close = useCallback(() => { setOpen(false); buttonRef.current?.focus(); }, []);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(true)}
        aria-label={unread > 0 ? `My notifications, ${unread} unread` : 'My notifications'}
        className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center transition-colors relative"
      >
        <Bell className="w-[18px] h-[18px] text-gray-500" />
        {unread > 0 && <div className="absolute top-[6px] right-[6px] size-[6px] bg-red-500 rounded-full" />}
      </button>
      {open && <BellPanel countError={countError} refreshCount={refreshCount} onClose={close} />}
    </>
  );
}
