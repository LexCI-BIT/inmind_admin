import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard, Breadcrumb } from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import { errorText, formatIndia, indiaDateLine, textLength } from '../lib/announcements';
import {
  CATEGORIES, DETAILS_MAX, PRIORITIES, STATUSES, SUBJECT_MAX, fetchTickets, labelOf, raiseTicket,
} from '../lib/tickets';
import { LifeBuoy, AlertCircle, CheckCircle2, ChevronDown, Send } from 'lucide-react';

const PAGE = 20;
const BLANK = { subject: '', body: '', category: 'general', priority: 'normal' };

const INPUT = 'w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-[12px] font-medium text-gray-900 focus:outline-none focus:border-[#1a5276] disabled:bg-gray-50';
const LABEL = 'block text-[9px] font-bold text-[#1a2b3c] uppercase tracking-wider mb-1.5';

const STATUS_TONE = {
  open: 'bg-[#e8f4fc] text-[#1a5276] border-[#aed6f1]',
  in_progress: 'bg-[#fef5e7] text-[#8a6116] border-[#f8c471]',
  waiting: 'bg-[#fef5e7] text-[#8a6116] border-[#f8c471]',
  resolved: 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]',
  closed: 'bg-gray-100 text-gray-600 border-gray-200',
};

function Select({ id, label, value, options, onChange }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT} appearance-none pr-8`}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
      </div>
    </div>
  );
}

function SchoolSupport({ schoolId }) {
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const loadIdRef = useRef(0);

  const load = useCallback(async () => {
    const loadId = ++loadIdRef.current;
    setLoading(true);
    try {
      const data = await fetchTickets(schoolId, limit);
      if (loadIdRef.current === loadId) { setList(data); setLoadError(''); }
    } catch (err) {
      if (loadIdRef.current === loadId) setLoadError(`${errorText(err)} Your tickets could not be loaded.`);
    } finally {
      if (loadIdRef.current === loadId) setLoading(false);
    }
  }, [schoolId, limit]);

  useEffect(() => { load(); }, [load]);

  const change = (patch) => { setForm((f) => ({ ...f, ...patch })); setNotice(null); };
  const subject = form.subject.trim();
  const body = form.body.trim();
  const ready = subject && body && textLength(subject) <= SUBJECT_MAX && textLength(body) <= DETAILS_MAX;

  const submit = async (e) => {
    e.preventDefault();
    if (saving || !ready) return;
    setSaving(true);
    setNotice(null);
    try {
      const ref = await raiseTicket({ ...form, schoolId, subject, body });
      setForm(BLANK);
      setNotice({ ok: true, text: `Ticket ${ref} was sent to the InMind team.` });
    } catch (err) {
      // Unlike a message, a ticket has no key, so a blind retry could raise it twice.
      setNotice({
        ok: false,
        text: `${errorText(err)} Your text is still here.${err.replyLost ? ' Check your internet, then look in the list below before you try again: the ticket may already be there.' : ''}`,
      });
    } finally {
      setSaving(false);
      load();
    }
  };

  const counter = (length, max) => (
    <div className={`text-right mt-1 text-[9px] ${length > max ? 'text-red-600 font-bold' : 'text-gray-500'}`}>{length} / {max}</div>
  );

  return (
    <>
      <form onSubmit={submit} noValidate className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 p-4 mb-6">
        <h3 className="text-[13px] font-bold text-[#1a2b3c] leading-tight mb-4">New ticket</h3>
        <fieldset disabled={saving} className="flex flex-col gap-4 min-w-0">
          <div>
            <label htmlFor="tk-subject" className={LABEL}>Subject</label>
            <input id="tk-subject" type="text" value={form.subject} onChange={(e) => change({ subject: e.target.value })} className={INPUT} />
            {counter(textLength(subject), SUBJECT_MAX)}
          </div>
          <div>
            <label htmlFor="tk-body" className={LABEL}>What is the problem?</label>
            <textarea id="tk-body" rows="5" value={form.body} onChange={(e) => change({ body: e.target.value })} className={`${INPUT} leading-relaxed resize-none`} />
            {counter(textLength(body), DETAILS_MAX)}
          </div>
          <Select id="tk-category" label="About" value={form.category} options={CATEGORIES} onChange={(category) => change({ category })} />
          <Select id="tk-priority" label="Priority" value={form.priority} options={PRIORITIES} onChange={(priority) => change({ priority })} />

          {notice && (
            <div
              role={notice.ok ? 'status' : 'alert'}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 ${notice.ok ? 'border-[#a9dfbf] bg-[#eafaf1]' : 'border-red-200 bg-red-50'}`}
            >
              {notice.ok ? <CheckCircle2 className="w-4 h-4 text-[#1e8449] shrink-0 mt-px" /> : <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />}
              <p className={`text-[11.5px] font-medium leading-snug ${notice.ok ? 'text-[#1e8449]' : 'text-red-700'}`}>{notice.text}</p>
            </div>
          )}

          <button
            type="submit" disabled={saving || !ready}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5" /> {saving ? 'Sending…' : 'Send ticket'}
          </button>
        </fieldset>
      </form>

      <div className="mb-4">
        <h3 className="text-[14px] font-bold text-[#1a2b3c] leading-tight">Your school’s tickets</h3>
        <p className="text-[10px] text-gray-500 mt-0.5">Newest first. Times are India time.</p>
      </div>

      {loadError && <div className="mb-3"><ErrorCard message={loadError} />
        <button onClick={load} disabled={loading} className="mt-2 text-[11.5px] font-bold text-[#1a5276] disabled:opacity-40">Try again</button>
      </div>}
      {!list && loading && <LoadingCard />}
      {list && list.tickets.length === 0 && (
        <EmptyCard title="No tickets yet" body="When you need help from the InMind team, send a ticket above." />
      )}
      {list && list.tickets.length > 0 && (
        <div className="flex flex-col gap-3">
          {list.tickets.map((t) => (
            <div key={t.id} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 p-4">
              <div className="flex items-start justify-between gap-2 mb-1">
                <h4 className="text-[13px] font-bold text-[#1a2b3c] leading-tight break-words min-w-0">{t.subject}</h4>
                <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold shrink-0 ${STATUS_TONE[t.status] ?? STATUS_TONE.closed}`}>
                  {labelOf(STATUSES, t.status)}
                </span>
              </div>
              <p className="text-[10px] text-gray-500 mb-2">{t.ref} · {labelOf(CATEGORIES, t.category)} · {labelOf(PRIORITIES, t.priority)} priority</p>
              {t.body && <p className="text-[11.5px] text-gray-600 leading-relaxed whitespace-pre-wrap break-words mb-2">{t.body}</p>}
              <p className="text-[10px] text-gray-500">
                Sent {formatIndia(t.created_at)}{t.resolved_at ? ` · Resolved ${formatIndia(t.resolved_at)}` : ''}
              </p>
            </div>
          ))}
          {list.total > list.tickets.length && (
            <button
              onClick={() => setLimit((n) => n + PAGE)} disabled={loading}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 text-[12px] font-bold text-[#1a5276] disabled:opacity-40"
            >
              {loading ? 'Loading…' : `Show more (${list.tickets.length} of ${list.total})`}
            </button>
          )}
        </div>
      )}
    </>
  );
}

export function Support() {
  const navigate = useNavigate();
  const { activeSchoolId } = useAuth();

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Support" subtitle={indiaDateLine()} />
      <div className="px-4 pt-4">
        <Breadcrumb items={[{ label: 'Help', onClick: () => navigate('/dashboard') }, { label: 'Support' }]} />
        <div className="flex items-center gap-2 mb-1">
          <LifeBuoy className="w-5 h-5 text-[#1a5276]" />
          <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Support</h2>
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed mb-5">
          Ask the InMind team for help and see how your school’s tickets are going.
        </p>
        {activeSchoolId
          ? <SchoolSupport key={activeSchoolId} schoolId={activeSchoolId} />
          : <EmptyCard title="No school selected" body="Choose a school from the menu first." />}
      </div>
    </div>
  );
}
