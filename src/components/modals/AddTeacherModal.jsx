import { useEffect, useMemo, useState } from 'react';
import {
  X, Check, UserPlus, AlertCircle, Building2, IdCard, User, Mail, Phone,
  VenetianMask, UserCog, BookOpen, GraduationCap, Tag, Calendar, ChevronDown, Info,
} from 'lucide-react';
import { GENDERS, STAFF_ROLES } from '../../lib/importSpec';
import { createTeacherManually } from '../../lib/importApi';
import { useSlipGuard } from '../../lib/useSlipGuard';
import { CredentialSlips } from '../CredentialSlips';

const NEW_SUBJECT = '__new__';

const EMPTY = {
  employee_id: '', first_name: '', last_name: '', email: '', gender: '',
  mobile_number: '', role: '', joining_date: '',
};

// Outside the component: defined inside, they would be new on every render
// and each keystroke would rebuild the input and drop the cursor.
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
 * Add New Teacher.
 *
 * Like the student form, this stages a one-row import and commits it through
 * commit-import — the browser cannot create auth users, and a second
 * creation path would mean two places for the credential rules to drift.
 */
export function AddTeacherModal({
  isOpen, onClose, schoolId, school, sections, teachers, profileId, onCreated,
}) {
  const [form, setForm] = useState(EMPTY);
  const [subjectChoice, setSubjectChoice] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [section, setSection] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [result, setResult] = useState(null);
  const { guard, unguard, close } = useSlipGuard({ busy: submitting, slipShown: result?.slips.length > 0, onClose });

  const knownSubjects = useMemo(
    () => [...new Set((teachers ?? []).flatMap((t) => t.subjects ?? []).filter(Boolean))].sort(),
    [teachers]
  );

  const grades = useMemo(
    () => [...new Set((sections ?? []).map((s) => s.class_name).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })),
    [sections]
  );

  const sectionsForGrade = useMemo(
    () => (sections ?? []).filter((s) => String(s.class_name) === String(grade))
      .map((s) => s.section).filter(Boolean).sort(),
    [sections, grade]
  );

  useEffect(() => {
    if (!isOpen) return;
    setForm(EMPTY);
    setSubjectChoice('');
    setNewSubject('');
    setGrade('');
    setSection('');
    setErrors([]);
    setResult(null);
  }, [isOpen, schoolId]);

  if (!isOpen) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const subject = subjectChoice === NEW_SUBJECT ? newSubject.trim() : subjectChoice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrors([]);

    // class_sections is "9-A"; only send it when both halves are chosen,
    // since a half-filled pair is silently dropped by the edge function.
    const classSections = grade && section ? `${grade}-${section}` : '';

    setSubmitting(true);
    guard();
    try {
      const outcome = await createTeacherManually({
        schoolId,
        createdBy: profileId,
        row: {
          ...form,
          school_code: school?.code ?? '',
          subjects: subject,
          grade_levels: grade || '',
          class_sections: classSections,
          status: 'Active',
        },
        context: {
          schoolCode: school?.code,
          knownSections: new Set((sections ?? []).map((s) => `${s.class_name ?? ''}|${s.section ?? ''}`)),
          seatsLicensed: 0,
          currentStudents: 0,
        },
      });

      if (!outcome.ok) {
        unguard();
        setErrors(outcome.errors ?? ['The teacher could not be created.']);
        return;
      }

      const created = outcome.response.created?.[0];
      if (!created.credential_code) unguard();
      setResult({
        slips: [{
          role: 'teacher', name: created.name, login_id: created.login_id,
          credential_code: created.credential_code, expires_at: created.expires_at ?? null,
          group: 'Staff',
        }].filter((s) => s.credential_code),
        warnings: outcome.warnings ?? [],
      });
      onCreated?.();
    } catch (err) {
      unguard();
      setErrors([err?.message || 'The teacher could not be created.']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={close} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          <div className="sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserPlus className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">
                  {result ? 'Teacher added' : 'Add New Teacher'}
                </h2>
                <p className="text-[10.5px] text-gray-500">
                  {result ? (result.slips.length ? 'Hand over the slip below' : 'No login code yet') : 'Enter teacher details'}
                </p>
              </div>
            </div>
            <button onClick={close} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          {result ? (
            <div className="px-5 py-5">
              {result.warnings.length > 0 && (
                <div className="mb-4 rounded-lg border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
                  {result.warnings.map((w, i) => (
                    <p key={i} className="text-[10.5px] font-medium text-[#8a6116] leading-snug">{w}</p>
                  ))}
                </div>
              )}
              {result.slips.length > 0 && (
                <CredentialSlips slips={result.slips} schoolName={school?.name} schoolCode={school?.code} />
              )}
              <button
                onClick={close}
                className="no-print mt-4 w-full rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="px-5 py-4" noValidate>
              {errors.length > 0 && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                  <div>
                    {errors.map((e, i) => (
                      <p key={i} className="text-[11.5px] font-medium text-red-700 leading-snug">{e}</p>
                    ))}
                  </div>
                </div>
              )}

              <Heading Icon={User}>Teacher Details</Heading>

              <div className="flex gap-3 mb-3">
                <Wrap id="at-school" labelText="School Code" Icon={Building2}>
                  <input id="at-school" value={school?.code ?? ''} disabled readOnly
                    className={`${field} text-gray-500 cursor-not-allowed`} />
                </Wrap>
                <Wrap id="at-emp" labelText="Employee Code" Icon={IdCard}>
                  <input id="at-emp" value={form.employee_id} onChange={set('employee_id')}
                    placeholder="EMP-2026-01" className={field} />
                </Wrap>
              </div>

              <div className="flex gap-3 mb-3">
                <Wrap id="at-first" labelText="First Name" Icon={User}>
                  <input id="at-first" value={form.first_name} onChange={set('first_name')}
                    placeholder="Arjun" className={field} />
                </Wrap>
                <Wrap id="at-last" labelText="Last Name" Icon={User}>
                  <input id="at-last" value={form.last_name} onChange={set('last_name')}
                    placeholder="Kapoor" className={field} />
                </Wrap>
              </div>

              <div className="flex gap-3 mb-3">
                <Wrap id="at-email" labelText="Email" Icon={Mail}>
                  <input id="at-email" type="email" value={form.email} onChange={set('email')}
                    placeholder="work@oakridge.edu" className={field} />
                </Wrap>
                <Wrap id="at-gender" labelText="Gender" Icon={VenetianMask}>
                  <>
                    <select id="at-gender" value={form.gender} onChange={set('gender')} className={selectField}>
                      <option value="">Select</option>
                      {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <Chevron />
                  </>
                </Wrap>
              </div>

              <div className="mb-4">
                <Wrap id="at-mobile" labelText="Mobile Number" Icon={Phone}>
                  <input id="at-mobile" value={form.mobile_number} onChange={set('mobile_number')}
                    placeholder="+91 98200 00000" className={field} />
                </Wrap>
              </div>

              <Heading Icon={UserCog}>Professional Info</Heading>

              <div className="mb-3">
                <Wrap id="at-role" labelText="Role" Icon={UserCog}>
                  <>
                    <select id="at-role" value={form.role} onChange={set('role')} className={selectField}>
                      <option value="">Select role</option>
                      {STAFF_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Chevron />
                  </>
                </Wrap>
              </div>

              <div className="mb-3">
                <Wrap id="at-subject" labelText="Subject" Icon={BookOpen}>
                  <>
                    <select id="at-subject" value={subjectChoice}
                      onChange={(e) => setSubjectChoice(e.target.value)} className={selectField}>
                      <option value="">Select subject</option>
                      {knownSubjects.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                      <option value={NEW_SUBJECT}>+ New subject…</option>
                    </select>
                    <Chevron />
                  </>
                </Wrap>
                {subjectChoice === NEW_SUBJECT && (
                  <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="Mathematics; Statistics"
                    className={`${field} pl-3 mt-2`} />
                )}
              </div>

              <div className="flex gap-3 mb-4">
                <Wrap id="at-grade" labelText="Grade Level" Icon={GraduationCap}>
                  <>
                    <select id="at-grade" value={grade}
                      onChange={(e) => { setGrade(e.target.value); setSection(''); }}
                      className={selectField}>
                      <option value="">Select</option>
                      {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <Chevron />
                  </>
                </Wrap>
                <Wrap id="at-section" labelText="Section" Icon={Tag}>
                  <>
                    <select id="at-section" value={section} onChange={(e) => setSection(e.target.value)}
                      className={selectField}>
                      <option value="">Select</option>
                      {sectionsForGrade.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <Chevron />
                  </>
                </Wrap>
              </div>

              <Heading Icon={Info}>Additional</Heading>

              <div className="mb-4">
                <Wrap id="at-joined" labelText="Joining Date" Icon={Calendar}>
                  <input id="at-joined" type="date" value={form.joining_date}
                    onChange={set('joining_date')} className={field} />
                </Wrap>
              </div>

              <div className="mb-5 flex items-start gap-2 rounded-lg bg-[#e8f4fc] px-3 py-2.5">
                <Info className="w-3.5 h-3.5 text-[#1a5276] shrink-0 mt-0.5" />
                <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
                  {form.role === 'Class Teacher' && grade && section
                    ? `This teacher will be made class teacher of Grade ${grade}-${section}.`
                    : grade && section
                      ? `This teacher will be assigned to Grade ${grade}-${section}. Choose the Class Teacher role to make them its class teacher.`
                      : 'A login ID and one-time code are issued on creation, shown once on the next screen.'}
                </p>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={close}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  {submitting ? 'Adding…' : 'Add Teacher'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
