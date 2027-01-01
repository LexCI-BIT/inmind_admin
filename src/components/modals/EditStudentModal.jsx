import { useEffect, useRef, useState } from 'react';
import {
  X, Check, UserCog, AlertCircle, Lock, User, Hash, Calendar, ListOrdered,
  VenetianMask, Languages, Activity, ChevronDown, Users, Phone, Mail, Info,
} from 'lucide-react';
import { GENDERS, STUDENT_STATUSES } from '../../lib/importSpec';
import { updateStudent, updateParentContact } from '../../lib/studentAdmin';

const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Marathi', 'Bengali'];

function splitName(full) {
  const parts = (full ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

// Outside the modal: defined inside it, they would be new components on every
// key press and the field being typed in would lose its focus.
const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
const field =
  'w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-lg text-[12.5px] text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60';
const selectField = `${field} appearance-none pr-8 cursor-pointer`;

const Heading = ({ Icon, children }) => (
  <div className="flex items-center gap-2 mb-3 mt-1">
    <Icon className="w-3.5 h-3.5 text-[#1a5276]" />
    <span className="text-[9.5px] font-bold text-[#1a5276] uppercase tracking-wider">{children}</span>
    <div className="flex-1 h-px bg-gray-100" />
  </div>
);

const Wrap = ({ id, labelText, Icon, children }) => (
  <div className="flex-1 min-w-0">
    <label htmlFor={id} className={label}>{labelText}</label>
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 z-10" />
      {children}
    </div>
  </div>
);

const Chevron = () => (
  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
);

/**
 * Edits a student's own record and, separately, the linked parent account.
 *
 * Section is NOT here — moving a student changes which day of content they
 * see, so it is its own confirmed action rather than a field on a form.
 */
export function EditStudentModal({ isOpen, onClose, student, onSaved, onAddParent, parentAdded }) {
  const [form, setForm] = useState({
    first_name: '', last_name: '', roll_number: '', date_of_birth: '',
    gender: '', preferred_language: '', status: 'Active',
  });
  const [parentForm, setParentForm] = useState({ full_name: '', phone_number: '', contact_email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Filled once per opening. Adding a parent reloads the student while this form
  // is open, and that must not wipe what was typed: only the parent part, which
  // was not on screen before, is filled then.
  const filledFor = useRef(null);
  const filledParent = useRef(null);

  useEffect(() => {
    if (!isOpen || !student) { filledFor.current = null; return; }
    const parentId = student.parent?.id ?? null;
    if (filledFor.current !== student.user_id || filledParent.current !== parentId) {
      filledParent.current = parentId;
      setParentForm({
        full_name: student.parent?.full_name ?? '',
        phone_number: student.parent?.phone_number ?? '',
        contact_email: student.parent?.contact_email ?? '',
      });
    }
    if (filledFor.current === student.user_id) return;
    filledFor.current = student.user_id;
    const { first, last } = splitName(student.full_name);
    setForm({
      first_name: first,
      last_name: last,
      roll_number: student.roll_number ?? '',
      date_of_birth: student.date_of_birth ?? '',
      gender: student.gender ?? '',
      preferred_language: student.preferred_language ?? '',
      status: student.status ?? 'Active',
    });
    setError('');
  }, [isOpen, student]);

  if (!isOpen || !student) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setParent = (key) => (e) => setParentForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!form.first_name.trim()) { setError('First name is required.'); return; }
    if (form.date_of_birth && !/^\d{4}-\d{2}-\d{2}$/.test(form.date_of_birth)) {
      setError('Date of birth must be a full date.');
      return;
    }

    setSubmitting(true);
    try {
      const fullName = [form.first_name.trim(), form.last_name.trim()].filter(Boolean).join(' ');
      await updateStudent({
        userId: student.user_id,
        fullName,
        patch: {
          roll_number: form.roll_number.trim() || null,
          date_of_birth: form.date_of_birth || null,
          gender: form.gender || null,
          preferred_language: form.preferred_language || null,
          status: form.status,
        },
      });

      if (student.parent) {
        await updateParentContact({ parentId: student.parent.id, ...parentForm });
      }

      onSaved?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save these changes.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          <div className="sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserCog className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Edit Student</h2>
                <p className="text-[10.5px] text-gray-500 truncate">
                  {student.full_name || 'Name not set'}
                </p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-4" noValidate>
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}

            <Heading Icon={User}>Student Details</Heading>

            <div className="flex gap-3 mb-3">
              <Wrap id="es-first" labelText="First Name" Icon={User}>
                <input id="es-first" value={form.first_name} onChange={set('first_name')} className={field} />
              </Wrap>
              <Wrap id="es-last" labelText="Last Name" Icon={User}>
                <input id="es-last" value={form.last_name} onChange={set('last_name')} className={field} />
              </Wrap>
            </div>

            {/* Frozen: login_id derives from this, and the auth email from
                login_id. Editing it here would leave the login on the old
                value while the console showed the new one. */}
            <div className="mb-1">
              <Wrap id="es-adm" labelText="Admission Number" Icon={Hash}>
                <input id="es-adm" value={student.admission_number ?? '—'} disabled readOnly
                  className={`${field} text-gray-500 cursor-not-allowed`} />
              </Wrap>
            </div>
            <p className="text-[9.5px] text-gray-500 leading-snug mb-4 flex items-start gap-1.5">
              <Lock className="w-3 h-3 shrink-0 mt-px" />
              Admission number can&apos;t be changed — it&apos;s part of the login
              (<span className="font-mono">{student.login_id || '—'}</span>).
            </p>

            <div className="flex gap-3 mb-3">
              <Wrap id="es-roll" labelText="Roll No" Icon={ListOrdered}>
                <input id="es-roll" value={form.roll_number} onChange={set('roll_number')} className={field} />
              </Wrap>
              <Wrap id="es-dob" labelText="Date of Birth" Icon={Calendar}>
                <input id="es-dob" type="date" value={form.date_of_birth} onChange={set('date_of_birth')} className={field} />
              </Wrap>
            </div>

            <div className="flex gap-3 mb-3">
              <Wrap id="es-gender" labelText="Gender" Icon={VenetianMask}>
                <>
                  <select id="es-gender" value={form.gender} onChange={set('gender')} className={selectField}>
                    <option value="">Not set</option>
                    {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <Chevron />
                </>
              </Wrap>
              <Wrap id="es-status" labelText="Status" Icon={Activity}>
                <>
                  <select id="es-status" value={form.status} onChange={set('status')} className={selectField}>
                    {STUDENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <Chevron />
                </>
              </Wrap>
            </div>

            <div className="mb-4">
              <Wrap id="es-lang" labelText="Preferred Language" Icon={Languages}>
                <>
                  <select id="es-lang" value={form.preferred_language} onChange={set('preferred_language')} className={selectField}>
                    <option value="">Not set</option>
                    {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <Chevron />
                </>
              </Wrap>
            </div>

            <Heading Icon={Users}>Parent / Guardian</Heading>

            {student.parent ? (
              <>
                {student.siblingsUnknown && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-[#d5d8dc] bg-[#f4f6f6] px-3 py-2.5">
                    <Info className="w-3.5 h-3.5 text-[#7f8c8d] shrink-0 mt-0.5" />
                    <p className="text-[10.5px] text-[#5d6d7e] leading-relaxed">
                      Couldn't check for linked siblings. If this parent account is
                      shared, changing these details affects the other children too.
                    </p>
                  </div>
                )}

                {student.siblings.length > 0 && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
                    <Info className="w-3.5 h-3.5 text-[#b9770e] shrink-0 mt-0.5" />
                    <p className="text-[10.5px] text-[#8a6116] leading-relaxed">
                      This parent is also linked to{' '}
                      <span className="font-bold">
                        {student.siblings.map((s) => s.full_name || 'an unnamed student').join(', ')}
                      </span>
                      . Changing these details affects{' '}
                      {student.siblings.length === 1 ? 'both children' : 'all of them'}.
                    </p>
                  </div>
                )}

                <div className="mb-3">
                  <Wrap id="es-pname" labelText="Parent Name" Icon={User}>
                    <input id="es-pname" value={parentForm.full_name} onChange={setParent('full_name')} className={field} />
                  </Wrap>
                </div>
                <div className="flex gap-3 mb-5">
                  <Wrap id="es-pphone" labelText="Mobile" Icon={Phone}>
                    <input id="es-pphone" value={parentForm.phone_number} onChange={setParent('phone_number')} className={field} />
                  </Wrap>
                  <Wrap id="es-pemail" labelText="Contact Email" Icon={Mail}>
                    <input id="es-pemail" type="email" value={parentForm.contact_email} onChange={setParent('contact_email')} className={field} />
                  </Wrap>
                </div>
              </>
            ) : student.parentError ? (
              <p className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[11px] font-medium text-red-700 leading-relaxed">
                Could not load the parent: {student.parentError}. Reload the page and try again.
              </p>
            ) : parentAdded ? (
              <p className="mb-5 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-3 text-[11px] text-gray-500 leading-relaxed">
                Parent added. Reload the page if their details do not show here.
              </p>
            ) : (
              <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-3">
                <p className="text-[11.5px] font-bold text-gray-700 mb-1">No parent account linked</p>
                <p className="text-[10.5px] text-gray-500 leading-relaxed mb-2.5">
                  Add a parent to give them a login. What you changed above stays here
                  until you save it.
                </p>
                <button
                  type="button"
                  onClick={onAddParent}
                  disabled={submitting}
                  className="rounded-lg border border-[#aed6f1] bg-white px-3 py-1.5 text-[11px] font-bold text-[#1a5276] hover:bg-[#e8f4fc] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Add parent
                </button>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                {submitting ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
