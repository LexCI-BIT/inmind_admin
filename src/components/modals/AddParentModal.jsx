import { useEffect, useRef, useState } from 'react';
import {
  X, Check, UserPlus, AlertCircle, User, Users, Phone, Mail, ChevronDown, Info, CheckCircle2,
} from 'lucide-react';
import {
  RELATIONSHIPS, addParent, findParentMatches, hasParent, linkParent,
} from '../../lib/studentAdmin';
import { setNavGuard, clearNavGuard } from '../../lib/navGuard';
import { CredentialSlips } from '../CredentialSlips';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LEAVE_SLIP = 'The one-time code is shown only once. Close without printing it or writing it down?';

/** The 10 digits of an Indian mobile number, '' when empty, null when it isn't one. */
function mobileDigits(value) {
  const digits = value.replace(/[\s+-]/g, '');
  if (!digits) return '';
  return /^(91|0)?(\d{10})$/.exec(digits)?.[2] ?? null;
}

const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
const field =
  'w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-lg text-[12.5px] text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60 disabled:opacity-60';
const primary =
  'flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 ' +
  'text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
const secondary =
  'flex-1 rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 ' +
  'transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

function Field({ id, labelText, Icon, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className={label}>{labelText}</label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 z-10" />
        {children}
      </div>
    </div>
  );
}

/**
 * Adds a parent to a student who has none.
 *
 * Steps: form, then "is it the same parent?" when this school already has one
 * with that mobile or email, then the one-time slip. `student` is a copy taken
 * when the modal was opened, so a reload of the screen behind never changes or
 * closes this one. A tap outside does nothing for the same reason.
 */
export function AddParentModal({ student, schoolName, schoolCode, onClose, onAdded }) {
  const [form, setForm] = useState({ full_name: '', relationship: '', phone_number: '', contact_email: '' });
  const [step, setStep] = useState('form'); // form | matches | slip | linked | codeLost
  const [matches, setMatches] = useState([]);
  const [slip, setSlip] = useState(null);
  const [linkedName, setLinkedName] = useState('');
  const [busy, setBusy] = useState(''); // '' | 'check' | 'add' | a parent id being linked
  const [error, setError] = useState('');

  // While the code is being made or shown, every way off this page asks first:
  // the menu (navGuard), a reload (beforeunload) and the phone's Back button.
  // Back is caught with one extra history entry for this same page.
  const guarded = useRef(false);
  const slipShown = useRef(false);

  const guard = () => {
    if (guarded.current) return;
    guarded.current = true;
    window.history.pushState(window.history.state, '');
    setNavGuard(LEAVE_SLIP);
  };
  const unguard = ({ popped = false } = {}) => {
    if (!guarded.current) return;
    guarded.current = false;
    clearNavGuard();
    if (!popped) window.history.back();
  };

  useEffect(() => {
    const onUnload = (e) => { if (guarded.current) { e.preventDefault(); e.returnValue = ''; } };
    const onPop = () => {
      if (!guarded.current) return;
      if (slipShown.current && window.confirm(LEAVE_SLIP)) {
        unguard({ popped: true });
        onClose();
      } else {
        window.history.pushState(window.history.state, '');
      }
    };
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('popstate', onPop);
    };
  }, [onClose]);

  useEffect(() => () => clearNavGuard(), []);

  const close = () => {
    if (busy) return;
    if (slip && !window.confirm(LEAVE_SLIP)) return;
    unguard();
    onClose();
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const phone = mobileDigits(form.phone_number);
  const email = form.contact_email.trim().toLowerCase();

  const create = async () => {
    setError('');
    setBusy('add');
    guard();
    try {
      const made = await addParent({
        studentId: student.user_id,
        full_name: form.full_name.trim(),
        phone_number: phone || null,
        contact_email: email || null,
        relationship: form.relationship,
      });
      slipShown.current = true;
      setSlip({
        role: 'parent', name: made.name, login_id: made.login_id,
        credential_code: made.credential_code, expires_at: made.expires_at ?? null,
        group: `Grade ${student.class_name ?? '—'} · Section ${student.section ?? '—'}`,
      });
      setStep('slip');
      onAdded();
    } catch (err) {
      unguard();
      if (!err?.unsure) {
        setError(err?.message || 'The parent could not be added.');
      } else {
        const found = await hasParent(student.user_id).catch(() => null);
        if (found) {
          setStep('codeLost');
          onAdded();
        } else if (found === false) {
          setError('Could not reach the server. The parent was not added. Try again.');
        } else {
          setError('The connection was lost, so we do not know if the parent was added. Reload the page and check before you try again.');
        }
      }
    } finally {
      setBusy('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!form.full_name.trim()) { setError("Enter the parent's name."); return; }
    if (!form.relationship) { setError('Choose the relationship.'); return; }
    if (phone === null) { setError('Enter a 10 digit mobile number, or leave it empty.'); return; }
    if (email && !EMAIL_RE.test(email)) { setError('Check the email address, or leave it empty.'); return; }

    if (phone || email) {
      setBusy('check');
      try {
        const found = await findParentMatches({ studentId: student.user_id, email, phone });
        if (found.length) {
          setMatches(found);
          setStep('matches');
          setBusy('');
          return;
        }
      } catch (err) {
        setError(`Could not check for parents already at this school: ${err?.message || 'try again'}`);
        setBusy('');
        return;
      }
    }
    await create();
  };

  const link = async (match) => {
    if (busy) return;
    setError('');
    setBusy(match.parent_id);
    try {
      await linkParent({
        studentId: student.user_id, parentId: match.parent_id, relationship: form.relationship,
      });
      setLinkedName(match.full_name || 'This parent');
      setStep('linked');
      onAdded();
    } catch (err) {
      setError(`Could not link this parent: ${err?.message || 'try again'}`);
    } finally {
      setBusy('');
    }
  };

  const studentName = student.full_name || 'this student';
  const title = {
    form: 'Add Parent', matches: 'Same parent?', slip: 'Parent added', linked: 'Parent linked', codeLost: 'Parent added',
  }[step];

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-[60]" />
      <div className="fixed inset-0 z-[70] grid place-items-center px-4 py-6 pointer-events-none">
        <div role="dialog" aria-modal="true" aria-label={title}
          className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          <div className="no-print sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserPlus className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">{title}</h2>
                <p className="text-[10.5px] text-gray-500 truncate">
                  {step === 'slip' ? 'Hand over the slip below' : `For ${studentName}`}
                </p>
              </div>
            </div>
            <button type="button" onClick={close} disabled={!!busy} aria-label="Close"
              className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors disabled:opacity-50">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <div className="px-5 py-4">
            {error && (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}

            {step === 'form' && (
              <form onSubmit={handleSubmit} noValidate>
                <Field id="ap-name" labelText="Parent Name" Icon={User}>
                  <input id="ap-name" value={form.full_name} onChange={set('full_name')} maxLength={120}
                    disabled={!!busy} className={field} />
                </Field>
                <Field id="ap-rel" labelText="Relationship" Icon={Users}>
                  <select id="ap-rel" value={form.relationship} onChange={set('relationship')}
                    disabled={!!busy} className={`${field} appearance-none pr-8 cursor-pointer`}>
                    <option value="">Select</option>
                    {RELATIONSHIPS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                </Field>
                <Field id="ap-phone" labelText="Mobile (optional)" Icon={Phone}>
                  <input id="ap-phone" type="tel" inputMode="tel" value={form.phone_number} onChange={set('phone_number')}
                    placeholder="10 digits" disabled={!!busy} className={field} />
                </Field>
                <Field id="ap-email" labelText="Email (optional)" Icon={Mail}>
                  <input id="ap-email" type="email" value={form.contact_email} onChange={set('contact_email')}
                    disabled={!!busy} className={field} />
                </Field>
                <p className="text-[10px] text-gray-500 leading-relaxed mb-4">
                  The parent gets a login ID and a one-time code. With a mobile or email we can
                  check if a brother or sister&apos;s parent is already at this school.
                </p>
                <div className="flex gap-2.5">
                  <button type="button" onClick={close} disabled={!!busy} className={secondary}>Cancel</button>
                  <button type="submit" disabled={!!busy} className={primary}>
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    {busy === 'check' ? 'Checking…' : busy ? 'Adding…' : 'Add parent'}
                  </button>
                </div>
              </form>
            )}

            {step === 'matches' && (
              <>
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
                  <Info className="w-3.5 h-3.5 text-[#b9770e] shrink-0 mt-0.5" />
                  <p className="text-[10.5px] text-[#8a6116] leading-relaxed">
                    This mobile or email is already used by a parent at your school. If it is the
                    same person, they keep one login for all their children.
                  </p>
                </div>
                {matches.map((m) => (
                  <div key={m.parent_id} className="mb-3 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-3">
                    <p className="text-[12.5px] font-bold text-gray-800">{m.full_name || 'Name not set'}</p>
                    <p className="text-[10.5px] text-gray-500 leading-relaxed mb-2.5">Parent of {m.children}</p>
                    <button type="button" onClick={() => link(m)} disabled={!!busy} className={`${primary} w-full`}>
                      {busy === m.parent_id ? 'Linking…' : 'Same parent'}
                    </button>
                  </div>
                ))}
                <div className="flex gap-2.5 mt-4">
                  <button type="button" onClick={() => { setError(''); setStep('form'); }} disabled={!!busy} className={secondary}>
                    Back
                  </button>
                  <button type="button" onClick={create} disabled={!!busy} className={secondary}>
                    {busy === 'add' ? 'Adding…' : 'Different person'}
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 leading-relaxed mt-2.5">
                  &ldquo;Different person&rdquo; makes a new login for {form.full_name.trim()}.
                </p>
              </>
            )}

            {step === 'slip' && (
              <>
                <CredentialSlips slips={[slip]} schoolName={schoolName} schoolCode={schoolCode} />
                <button type="button" onClick={close} className={`no-print w-full ${secondary}`}>Done</button>
              </>
            )}

            {(step === 'linked' || step === 'codeLost') && (
              <>
                <div className="flex items-start gap-2 mb-4">
                  {step === 'linked'
                    ? <CheckCircle2 className="w-4 h-4 text-[#1e8449] shrink-0 mt-0.5" />
                    : <AlertCircle className="w-4 h-4 text-[#b9770e] shrink-0 mt-0.5" />}
                  <p className="text-[12px] text-gray-700 leading-relaxed">
                    {step === 'linked'
                      ? `${linkedName} is now linked to ${studentName}. They use the same login as before, so there is no new slip.`
                      : 'The parent was added, but the connection was lost before the one-time code reached this screen. Ask InMind support for a new code. Do not add the parent again.'}
                  </p>
                </div>
                <button type="button" onClick={close} className={`w-full ${primary}`}>Done</button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
