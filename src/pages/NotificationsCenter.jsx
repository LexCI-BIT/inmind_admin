import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard, Breadcrumb } from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import {
  AUDIENCES, BODY_MAX, LIST_MAX, TITLE_MAX, audienceLabel, deleteAnnouncement, errorText, fetchAnnouncements,
  formatIndia, fromIndiaInputs, indiaDateLine, saveAnnouncement, textLength, toIndiaInputs,
} from '../lib/announcements';
import {
  Send, Users, Mail, Bell, Edit3, Save, Clock4, Trash2, Pencil, AlertCircle, CheckCircle2, AlertTriangle,
} from 'lucide-react';

const PAGE = 20;
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const people = (n) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'person' : 'people'}`;

const blankMessage = () => ({
  // One key for each message, kept through retries, so a retry never sends twice.
  key: crypto.randomUUID(),
  title: '', body: '', audience: 'parents', later: false, date: '', time: '', editing: null,
});

const INPUT = 'w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-[12px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276] disabled:bg-gray-50';
const LABEL = 'block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5';

function StatTile({ label, value, note, Icon, color, tint }) {
  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[96px]">
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full blur-[2px]" style={{ background: tint }} />
      <div className="relative z-10 flex justify-between items-start mb-2">
        <div>
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
          <p className="text-[28px] font-bold leading-none" style={{ color }}>{value}</p>
        </div>
        <div className="size-8 rounded-xl grid place-items-center shadow-sm" style={{ background: color }}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <p className="relative z-10 text-[9px] text-gray-500">{note}</p>
    </div>
  );
}

function Notice({ notice }) {
  if (!notice) return null;
  const Icon = notice.ok ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={notice.ok ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 ${notice.ok ? 'border-[#a9dfbf] bg-[#eafaf1]' : 'border-red-200 bg-red-50'}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-px ${notice.ok ? 'text-[#1e8449]' : 'text-red-500'}`} />
      <p className={`text-[11.5px] font-medium leading-snug ${notice.ok ? 'text-[#1e8449]' : 'text-red-700'}`}>{notice.text}</p>
    </div>
  );
}

function ConfirmDialog({ title, children, confirmLabel, busyLabel, busy, danger, error, onConfirm, onClose }) {
  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={busy ? undefined : onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto px-5 py-5">
          <h2 className="text-[15px] font-bold text-gray-900 leading-tight mb-2">{title}</h2>
          <div className="text-[12px] text-gray-600 leading-relaxed mb-4">{children}</div>
          {error && <div className="mb-4"><Notice notice={{ ok: false, text: error }} /></div>}
          <div className="flex gap-2.5">
            <button
              type="button" autoFocus onClick={onClose} disabled={busy}
              className="flex-1 rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40"
            >
              Go back
            </button>
            <button
              type="button" onClick={onConfirm} disabled={busy}
              className={`flex-1 rounded-lg py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${danger ? 'bg-[#b03a2e] hover:bg-[#922b21]' : 'bg-[#1a5276] hover:bg-[#154360]'}`}
            >
              {busy ? busyLabel : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

const STATUS = {
  draft: { label: 'Draft', when: 'Last saved', Icon: Edit3, tone: 'text-gray-600 bg-gray-100', border: '' },
  scheduled: { label: 'Scheduled', when: 'Goes out', Icon: Clock4, tone: 'text-[#b9770e] bg-[#fef5e7]', border: 'border-l-4 border-l-[#f39c12]' },
  sent: { label: 'Sent', when: 'Sent', Icon: CheckCircle2, tone: 'text-[#1e8449] bg-[#eafaf1]', border: '' },
};

function HistoryItem({ item, busy, onEdit, onDelete }) {
  const s = STATUS[item.status];
  const sent = item.status === 'sent';
  return (
    <div className={`bg-white rounded-[16px] shadow-sm border border-gray-100/50 p-4 ${s.border}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <h4 className="text-[13px] font-bold text-[#1a2b3c] leading-tight break-words">{item.title}</h4>
          <p className="text-[10px] text-gray-500 mt-0.5">
            To: {audienceLabel(item.audience)}{item.by_name ? ` · By ${item.by_name}` : ''}
          </p>
        </div>
        <span className={`text-[9px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shrink-0 ${s.tone}`}>
          <s.Icon className="w-3 h-3" /> {s.label}
        </span>
      </div>

      <p className="text-[11.5px] text-gray-600 leading-relaxed whitespace-pre-wrap break-words mb-3">{item.body}</p>

      <div className={`grid gap-2 ${sent ? 'grid-cols-[2fr_1fr_1fr]' : 'grid-cols-1'}`}>
        {[
          [s.when, formatIndia(sent ? item.sent_at : item.status === 'scheduled' ? item.send_at : item.updated_at)],
          ...(sent ? [['Reached', (item.reach ?? 0).toLocaleString('en-IN')], ['Read', (item.read_count ?? 0).toLocaleString('en-IN')]] : []),
        ].map(([label, value]) => (
          <div key={label} className="bg-gray-50 rounded-lg p-2.5">
            <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-1">{label}</p>
            <p className="text-[11px] font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      {!sent && (
        <div className="flex justify-end gap-2 mt-3">
          <button
            onClick={onEdit} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <Pencil className="w-3 h-3" /> Edit
          </button>
          <button
            onClick={onDelete} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#f5b7b1] rounded-lg text-[11px] font-bold text-[#b03a2e] hover:bg-[#fdedec] disabled:opacity-40"
          >
            <Trash2 className="w-3 h-3" /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function SchoolNotifications({ schoolId, schoolName }) {
  const [page, setPage] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(PAGE);

  const [msg, setMsg] = useState(blankMessage);
  const [busy, setBusy] = useState('');       // '' | check | draft | send | schedule | delete
  const [notice, setNotice] = useState(null);
  const [confirm, setConfirm] = useState(null); // { action, count, sendAt }
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const composeRef = useRef(null);
  const loadIdRef = useRef(0);

  // Throws nothing: returns the page, or null after showing the error.
  const load = useCallback(async () => {
    const loadId = ++loadIdRef.current;
    setLoading(true);
    try {
      // One extra row says whether there are more to show.
      const data = await fetchAnnouncements(schoolId, Math.min(limit + 1, LIST_MAX));
      if (loadIdRef.current === loadId) { setPage(data); setLoadError(''); }
      return data;
    } catch (err) {
      if (loadIdRef.current === loadId) setLoadError(`${errorText(err)} The messages could not be loaded.`);
      return null;
    } finally {
      if (loadIdRef.current === loadId) setLoading(false);
    }
  }, [schoolId, limit]);

  useEffect(() => { load(); }, [load]);

  const change = (patch) => { setMsg((m) => ({ ...m, ...patch })); setNotice(null); };
  const startNew = () => { setMsg(blankMessage()); setNotice(null); };

  const title = msg.title.trim();
  const body = msg.body.trim();
  const tooLong = textLength(title) > TITLE_MAX || textLength(body) > BODY_MAX;
  const ready = !!title && !!body && !tooLong;
  const count = page?.audience?.[msg.audience];
  const dirty = !!(title || body);

  const save = async (action, sendAt = null) => {
    setBusy(action);
    setNotice(null);
    try {
      const saved = await saveAnnouncement({ schoolId, key: msg.key, title, body, audience: msg.audience, action, sendAt });
      // An earlier try, or its scheduled time, may already have sent this message as it was before.
      const same = saved.title === title && saved.body === body && saved.audience === msg.audience;
      if (saved.status === 'sent' && (action !== 'send' || !same)) {
        setMsg((m) => ({ ...m, key: crypto.randomUUID(), editing: null }));
        setNotice({ ok: false, text: `This message was already sent at ${formatIndia(saved.sent_at)}, before your last changes. Your changes were not sent. Sending now will send a second message.` });
      } else {
        setMsg(blankMessage());
        setNotice({
          ok: true,
          text: action === 'draft' ? 'Draft saved.'
            : action === 'schedule' ? `Scheduled for ${formatIndia(saved.send_at)}.`
              : `Sent to ${people(saved.reach ?? 0)}.`,
        });
      }
    } catch (err) {
      setNotice({
        ok: false,
        text: err.replyLost
          ? `${errorText(err)} Your message is still here. Check your internet and try again. Trying again will not send it twice.`
          : `${errorText(err)} Your message is still here.`,
      });
    } finally {
      setConfirm(null);
      setBusy('');
      load();
    }
  };

  const askToSend = async () => {
    let sendAt = null;
    if (msg.later) {
      if (!msg.date || !msg.time) { setNotice({ ok: false, text: 'Choose a date and a time.' }); return; }
      const at = fromIndiaInputs(msg.date, msg.time);
      if (!(at.getTime() > Date.now())) { setNotice({ ok: false, text: 'Choose a time in the future.' }); return; }
      if (at.getTime() > Date.now() + YEAR_MS) { setNotice({ ok: false, text: 'Choose a date within one year.' }); return; }
      sendAt = at.toISOString();
    }
    setBusy('check');
    setNotice(null);
    // Sending can't be undone, so the number shown must be today's, not the one from when the page opened.
    const fresh = await load();
    setBusy('');
    if (!fresh) { setNotice({ ok: false, text: 'Could not check how many people will get this. Nothing was sent. Try again.' }); return; }
    const now = fresh.audience[msg.audience];
    if (now === 0) return; // the "nobody to send to" line is already on screen
    setConfirm({ action: msg.later ? 'schedule' : 'send', count: now, sendAt });
  };

  const edit = (item) => {
    // eslint-disable-next-line no-alert
    if (dirty && item.client_key !== msg.key && !window.confirm('Replace the message you are writing now?')) return;
    const scheduled = item.status === 'scheduled';
    setMsg({
      key: item.client_key, title: item.title, body: item.body, audience: item.audience, later: scheduled,
      ...(scheduled ? toIndiaInputs(item.send_at) : { date: '', time: '' }), editing: item.status,
    });
    setNotice(null);
    composeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const remove = async () => {
    setBusy('delete');
    setDeleteError('');
    try {
      await deleteAnnouncement(toDelete.id);
      if (toDelete.client_key === msg.key) startNew();
      setToDelete(null);
    } catch (err) {
      setDeleteError(`${errorText(err)}${err.replyLost ? ' Check your internet and try again.' : ''}`);
    } finally {
      setBusy('');
      load();
    }
  };

  const items = (page?.items ?? []).slice(0, limit);
  const hasMore = (page?.items?.length ?? 0) > limit;
  const sendOff = !!busy || !ready || !count;
  const counter = (length, max) => (
    <span className={`text-[9px] ${length > max ? 'text-red-600 font-bold' : 'text-gray-500'}`}>{length} / {max}</span>
  );

  return (
    <>
      {loadError && <div className="mb-5"><ErrorCard message={loadError} />
        <button onClick={load} disabled={loading} className="mt-2 text-[11.5px] font-bold text-[#1a5276] disabled:opacity-40">Try again</button>
      </div>}
      {!page && loading && <div className="mb-5"><LoadingCard /></div>}

      {page && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          <StatTile label="Sent" value={page.sent_30d} note="Messages in the last 30 days" Icon={Send} color="#1a5276" tint="#e8f4fc" />
          <StatTile label="Scheduled" value={page.scheduled} note="Waiting to go out" Icon={Clock4} color="#b9770e" tint="#fef5e7" />
          <StatTile label="People reached" value={page.reach_30d.toLocaleString('en-IN')} note="Total over all messages, last 30 days" Icon={Users} color="#2980b9" tint="#e8f4fc" />
          <StatTile
            label="Read rate"
            value={page.reach_30d > 0 ? `${Math.floor((100 * page.read_30d) / page.reach_30d)}%` : '—'}
            note={page.reach_30d > 0 ? `${page.read_30d.toLocaleString('en-IN')} of ${page.reach_30d.toLocaleString('en-IN')} read, last 30 days` : 'Nothing sent in the last 30 days'}
            Icon={Mail} color="#1a5276" tint="#e8f4fc"
          />
        </div>
      )}

      {/* Compose */}
      <div ref={composeRef} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden mb-6 scroll-mt-20">
        <div className="px-4 py-4 flex items-start gap-3">
          <div className="size-8 rounded-lg bg-[#e8f4fc] grid place-items-center shrink-0">
            <Edit3 className="w-4 h-4 text-[#1a5276]" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[13px] font-bold text-[#1a2b3c] leading-tight">
              {msg.editing === 'draft' ? 'Edit draft' : msg.editing === 'scheduled' ? 'Edit scheduled message' : 'New message'}
            </h3>
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">
              Messages appear in the InMind app, and as a phone pop-up for people who turned pop-ups on.
            </p>
          </div>
          {msg.editing && (
            <button onClick={startNew} disabled={!!busy} className="text-[11px] font-bold text-[#1a5276] shrink-0 disabled:opacity-40">
              Stop editing
            </button>
          )}
        </div>

        <fieldset disabled={!!busy} className="px-4 pb-4 flex flex-col gap-4 min-w-0">
          {msg.editing === 'scheduled' && (
            <p className="text-[11px] text-[#8a6116] bg-[#fef5e7] border border-[#f8c471] rounded-lg px-3 py-2 leading-snug">
              The old version still goes out at its set time until you save your changes. “Save draft” takes it off the schedule.
            </p>
          )}

          <div>
            <label htmlFor="an-title" className={LABEL}>Title</label>
            <input id="an-title" type="text" value={msg.title} onChange={(e) => change({ title: e.target.value })} className={INPUT} />
            <div className="text-right mt-1">{counter(textLength(title), TITLE_MAX)}</div>
          </div>

          <div>
            <label htmlFor="an-body" className={LABEL}>Message</label>
            <textarea
              id="an-body" rows="6" value={msg.body} onChange={(e) => change({ body: e.target.value })}
              className={`${INPUT} leading-relaxed resize-none`}
            />
            <div className="text-right mt-1">{counter(textLength(body), BODY_MAX)}</div>
          </div>

          <div>
            <p id="an-audience" className={LABEL}>Who gets it</p>
            <div role="radiogroup" aria-labelledby="an-audience" className="grid grid-cols-2 gap-2">
              {AUDIENCES.map((a) => {
                const on = msg.audience === a.value;
                const n = page?.audience?.[a.value];
                return (
                  <button
                    key={a.value} type="button" role="radio" aria-checked={on} onClick={() => change({ audience: a.value })}
                    className={`py-2 px-3 rounded-lg text-left transition-colors border ${on ? 'bg-[#0e3a56] border-[#0e3a56] text-white' : 'bg-white border-gray-200 text-gray-700'}`}
                  >
                    <span className="block text-[12px] font-bold">{a.label}</span>
                    <span className={`block text-[10px] ${on ? 'text-white/80' : 'text-gray-500'}`}>{n === undefined ? '—' : people(n)}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-gray-500 mt-1.5">Only parents whose link to a student is verified are counted.</p>
            {count === 0 && (
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#8a6116] mt-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> There is nobody in this group to send to yet. You can still save a draft.
              </p>
            )}
          </div>

          <div className="bg-gray-50/50 rounded-xl border border-gray-100 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock4 className="w-3.5 h-3.5 text-[#1a5276]" />
                <span id="an-later" className="text-[11px] font-bold text-[#1a2b3c]">Schedule for later</span>
              </div>
              <button
                type="button" role="switch" aria-checked={msg.later} aria-labelledby="an-later"
                onClick={() => change({ later: !msg.later })}
                className={`w-9 h-5 rounded-full relative transition-colors ${msg.later ? 'bg-[#1a5276]' : 'bg-gray-300'}`}
              >
                <span className={`block size-4 bg-white rounded-full absolute top-[2px] transition-all shadow-sm ${msg.later ? 'left-[18px]' : 'left-[2px]'}`} />
              </button>
            </div>
            {msg.later && (
              <>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label htmlFor="an-date" className={LABEL}>Date</label>
                    <input id="an-date" type="date" min={toIndiaInputs().date} value={msg.date} onChange={(e) => change({ date: e.target.value })} className={INPUT} />
                  </div>
                  <div>
                    <label htmlFor="an-time" className={LABEL}>Time</label>
                    <input id="an-time" type="time" value={msg.time} onChange={(e) => change({ time: e.target.value })} className={INPUT} />
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">India time.</p>
              </>
            )}
          </div>

          <Notice notice={notice} />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button" onClick={() => save('draft')} disabled={!!busy || !ready}
              className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" /> {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </button>
            <button
              type="button" onClick={askToSend} disabled={sendOff}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#1a5276] hover:bg-[#154360] text-white rounded-lg text-[11px] font-bold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {msg.later ? <Clock4 className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
              {busy === 'check' ? 'Checking…' : msg.later ? 'Schedule' : 'Send now'}
            </button>
          </div>
        </fieldset>
      </div>

      {/* History */}
      {page && (
        <div>
          <div className="mb-4">
            <h3 className="text-[14px] font-bold text-[#1a2b3c] leading-tight">Messages</h3>
            <p className="text-[10px] text-gray-500 mt-0.5">Sent, scheduled and drafts. Times are India time.</p>
          </div>
          {items.length === 0 ? (
            <EmptyCard title="No messages yet" body="Messages you send, schedule or save will be listed here." />
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item) => (
                <HistoryItem
                  key={item.id} item={item} busy={!!busy}
                  onEdit={() => edit(item)} onDelete={() => { setDeleteError(''); setToDelete(item); }}
                />
              ))}
            </div>
          )}
          {hasMore && (
            <button
              onClick={() => setLimit((n) => Math.min(n + PAGE, LIST_MAX))} disabled={loading}
              className="w-full mt-3 rounded-xl border border-gray-200 bg-white py-2.5 text-[12px] font-bold text-[#1a5276] disabled:opacity-40"
            >
              {loading ? 'Loading…' : 'Show more'}
            </button>
          )}
          {items.length >= LIST_MAX && <p className="text-[10px] text-gray-500 mt-3">Showing the latest {LIST_MAX} messages.</p>}
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.action === 'send' ? 'Send this message now?' : 'Schedule this message?'}
          confirmLabel={confirm.action === 'send' ? `Send to ${people(confirm.count)}` : 'Schedule'}
          busyLabel={confirm.action === 'send' ? 'Sending…' : 'Saving…'}
          busy={!!busy} onClose={() => setConfirm(null)} onConfirm={() => save(confirm.action, confirm.sendAt)}
        >
          <p className="font-bold text-gray-900 break-words mb-1.5">“{title}”</p>
          <p>
            To: <b>{audienceLabel(msg.audience)}{msg.audience === 'all' ? ' (parents, students and staff)' : ''}</b>
            {schoolName ? ` at ${schoolName}` : ''}, <b>{people(confirm.count)}</b>{confirm.action === 'schedule' ? ' today' : ''}.
          </p>
          {confirm.action === 'send'
            ? <p>A sent message can’t be changed or taken back.</p>
            : <p>It goes out on <b>{formatIndia(confirm.sendAt)}</b> (India time), to everyone in the group at that time. You can change or delete it before then.</p>}
        </ConfirmDialog>
      )}

      {toDelete && (
        <ConfirmDialog
          title={toDelete.status === 'scheduled' ? 'Delete this scheduled message?' : 'Delete this draft?'}
          confirmLabel="Delete" busyLabel="Deleting…" danger error={deleteError}
          busy={!!busy} onClose={() => setToDelete(null)} onConfirm={remove}
        >
          <p className="font-bold text-gray-900 break-words mb-1.5">“{toDelete.title}”</p>
          <p>{toDelete.status === 'scheduled' ? 'It will not be sent.' : 'It can’t be brought back.'}</p>
        </ConfirmDialog>
      )}
    </>
  );
}

export function NotificationsCenter() {
  const navigate = useNavigate();
  const { activeSchoolId, activeSchool } = useAuth();

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Notifications" subtitle={indiaDateLine()} />
      <div className="px-4 pt-4">
        <Breadcrumb items={[{ label: 'Operations', onClick: () => navigate('/dashboard') }, { label: 'Notifications' }]} />
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-5 h-5 text-[#1a5276]" />
          <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Notifications</h2>
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed mb-5">
          Write a message to your school, send it now or schedule it, and see who read it.
        </p>
        {activeSchoolId
          // A new key for each school: a half-written message must not follow a superadmin to another school.
          ? <SchoolNotifications key={activeSchoolId} schoolId={activeSchoolId} schoolName={activeSchool?.name} />
          : <EmptyCard title="No school selected" body="Choose a school from the menu first." />}
      </div>
    </div>
  );
}
