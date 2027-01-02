import { useEffect, useMemo, useState } from 'react';
import {
  X, Check, UserCog, AlertCircle, BookOpen, Phone, Calendar,
  GraduationCap, ChevronDown, Activity, ArrowLeftRight,
} from 'lucide-react';
import { STAFF_ROLES, TEACHER_STATUSES } from '../../lib/importSpec';
import { updateTeacher, setPrimaryClass } from '../../lib/teachers';

// Outside the component: defined inside, they would be new on every render
// and each keystroke would rebuild the input and drop the cursor.
const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
const field =
  'w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-[12.5px] text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60';
const selectField = `${field} appearance-none pr-8 cursor-pointer`;

const Wrap = ({ id, labelText, Icon, children }) => (
  <div className="flex-1 min-w-0">
    <label htmlFor={id} className={label}>{labelText}</label>
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 z-10" />
      {children}
    </div>
  </div>
);

/**
 * Edits the fields that actually exist on teachers, plus the primary class
 * assignment. Name and email live on users and are set at account creation,
 * so they are shown read-only rather than offered as editable.
 */
export function EditTeacherModal({ isOpen, onClose, teacher, schoolId, sections, academicYear, onSaved }) {
  const [form, setForm] = useState({
    staff_role: '', subjects: '', mobile_number: '', joining_date: '', status: 'Active',
  });
  const [assignment, setAssignment] = useState('');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const sectionOptions = useMemo(
    () => (sections ?? [])
      .filter((s) => s.class_name && s.section)
      .map((s) => ({ value: `${s.class_name}|${s.section}`, label: `Grade ${s.class_name} — ${s.section}` })),
    [sections]
  );

  useEffect(() => {
    if (!isOpen || !teacher) return;
    setForm({
      staff_role: teacher.staff_role ?? '',
      subjects: (teacher.subjects ?? []).join('; '),
      mobile_number: teacher.mobile_number ?? '',
      joining_date: teacher.joining_date ?? '',
      status: teacher.status ?? 'Active',
    });
    const primary = teacher.assignments?.find((a) => a.is_primary) ?? null;
    setAssignment(primary ? `${primary.class_name}|${primary.section}` : '');
    setConfirmReplace(false);
    setError('');
  }, [isOpen, teacher]);

  // The section list already carries each section's teachers, so the
  // incumbent is known without another query.
  const targetSection = (sections ?? []).find(
    (s) => `${s.class_name}|${s.section}` === assignment
  );
  const incumbentPrimary = targetSection?.teachers?.find((t) => t.is_primary) ?? null;
  const displacing =
    incumbentPrimary && incumbentPrimary.user_id !== teacher?.user_id ? incumbentPrimary : null;

  if (!isOpen || !teacher) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (form.joining_date && !/^\d{4}-\d{2}-\d{2}$/.test(form.joining_date)) {
      setError('Joining date must be a full date.');
      return;
    }
    if (displacing && !confirmReplace) {
      setError(
        `Grade ${targetSection.class_name} — ${targetSection.section} already has ` +
        `${displacing.full_name || 'another teacher'} as class teacher. ` +
        'Confirm the replacement below to continue.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await updateTeacher({
        userId: teacher.user_id,
        patch: {
          staff_role: form.staff_role || null,
          subjects: form.subjects.trim()
            ? form.subjects.split(';').map((s) => s.trim()).filter(Boolean)
            : null,
          mobile_number: form.mobile_number.trim() || null,
          joining_date: form.joining_date || null,
          status: form.status,
        },
      });

      const [className, section] = assignment ? assignment.split('|') : [null, null];
      await setPrimaryClass({
        schoolId, teacherId: teacher.user_id, className, section, academicYear,
        replaceExisting: !!displacing && confirmReplace,
      });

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
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[16px] bg-white shadow-2xl pointer-events-auto">

          <div className="sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0 text-white text-[13px] font-bold">
                {(teacher.full_name || teacher.email || '?').trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight truncate">
                  {teacher.full_name || 'Unnamed teacher'}
                </h2>
                <p className="text-[10.5px] text-gray-500 truncate">{teacher.email || '—'}</p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-4" noValidate>
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}

            <div className="flex gap-3 mb-3">
              <Wrap id="et-role" labelText="Role" Icon={UserCog}>
                <>
                  <select id="et-role" value={form.staff_role} onChange={set('staff_role')} className={selectField}>
                    <option value="">Not set</option>
                    {STAFF_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                </>
              </Wrap>
              <Wrap id="et-status" labelText="Status" Icon={Activity}>
                <>
                  <select id="et-status" value={form.status} onChange={set('status')} className={selectField}>
                    {TEACHER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                </>
              </Wrap>
            </div>

            <div className="mb-3">
              <Wrap id="et-subjects" labelText="Subjects" Icon={BookOpen}>
                <input id="et-subjects" value={form.subjects} onChange={set('subjects')}
                  placeholder="Mathematics; Statistics" className={field} />
              </Wrap>
              <p className="text-[9.5px] text-gray-400 mt-1">Separate multiple subjects with a semicolon.</p>
            </div>

            <div className="flex gap-3 mb-3">
              <Wrap id="et-mobile" labelText="Mobile" Icon={Phone}>
                <input id="et-mobile" value={form.mobile_number} onChange={set('mobile_number')}
                  placeholder="+91 98765 43210" className={field} />
              </Wrap>
              <Wrap id="et-joined" labelText="Joined" Icon={Calendar}>
                <input id="et-joined" type="date" value={form.joining_date} onChange={set('joining_date')}
                  className={field} />
              </Wrap>
            </div>

            <div className="mb-5">
              <Wrap id="et-class" labelText="Class Teacher Of" Icon={GraduationCap}>
                <>
                  <select id="et-class" value={assignment} onChange={(e) => setAssignment(e.target.value)} className={selectField}>
                    <option value="">No class assigned</option>
                    {sectionOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                </>
              </Wrap>
              {displacing ? (
                <label className="mt-2 flex items-start gap-2 rounded-xl border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmReplace}
                    onChange={(e) => setConfirmReplace(e.target.checked)}
                    className="mt-0.5 size-3.5 shrink-0 accent-[#b9770e]"
                  />
                  <span className="text-[10.5px] text-[#8a6116] leading-snug">
                    <span className="font-bold flex items-center gap-1 mb-0.5">
                      <ArrowLeftRight className="w-3 h-3" />
                      Replace {displacing.full_name || 'the current class teacher'}
                    </span>
                    A section can only have one class teacher, so saving this will
                    remove them from Grade {targetSection.class_name} — {targetSection.section}.
                  </span>
                </label>
              ) : (
                <p className="text-[9.5px] text-gray-400 mt-1">
                  Tenure is calculated from the joining date — there is no separate
                  experience field.
                </p>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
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
