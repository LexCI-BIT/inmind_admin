import { useEffect, useMemo, useState } from 'react';
import {
  X, Check, UserPlus, AlertCircle, Hash, Building2, User, Calendar,
  VenetianMask, GraduationCap, Tag, ListOrdered, Mail, UserCog, Languages, ChevronDown,
} from 'lucide-react';
import { GENDERS } from '../../lib/importSpec';
import { createStudentManually } from '../../lib/importApi';
import { useSlipGuard } from '../../lib/useSlipGuard';
import { CredentialSlips } from '../CredentialSlips';

const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Marathi', 'Bengali'];

const EMPTY = {
  admission_number: '', first_name: '', last_name: '', date_of_birth: '', gender: '',
  grade: '', section: '', roll_number: '', academic_year: '',
  student_email: '', parent_guardian_name: '', parent_guardian_email: '',
  preferred_language: 'English',
};

// Outside the component: defined inside, they would be new on every render
// and each keystroke would rebuild the input and drop the cursor.
const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
const field =
  'w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-[12.5px] text-gray-800 ' +
  'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60';
const selectField = `${field} appearance-none pr-8 cursor-pointer`;

const SectionHeading = ({ Icon, children }) => (
  <div className="flex items-center gap-2 mb-3 mt-1">
    <Icon className="w-3.5 h-3.5 text-[#1a5276]" />
    <span className="text-[9.5px] font-bold text-[#1a5276] uppercase tracking-wider">{children}</span>
    <div className="flex-1 h-px bg-gray-100" />
  </div>
);

const Field = ({ id, labelText, Icon, children }) => (
  <div className="flex-1 min-w-0">
    <label htmlFor={id} className={label}>{labelText}</label>
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 z-10" />
      {children}
    </div>
  </div>
);

/**
 * Single-student add.
 *
 * Submitting builds a one-row import batch and commits it through the same
 * edge function the spreadsheet path uses — the browser cannot create auth
 * users, and duplicating that logic client-side would mean two ways for an
 * account to come into existence. So this form is a one-row importer, and it
 * inherits the same validation, audit entry and credential slip.
 */
export function AddStudentModal({
  isOpen, onClose, schoolId, school, sections, profileId,
  defaultGrade = '', defaultSection = '', onCreated,
}) {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState([]);
  const [result, setResult] = useState(null);
  const { guard, unguard, close } = useSlipGuard({ busy: submitting, slipShown: result?.slips.length > 0, onClose });

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      ...EMPTY,
      grade: defaultGrade,
      section: defaultSection,
      academic_year: school?.academic_year ?? '',
    });
    setErrors([]);
    setResult(null);
  }, [isOpen, schoolId, school?.academic_year, defaultGrade, defaultSection]);

  const knownSections = useMemo(() => {
    const set = new Set();
    for (const s of sections ?? []) set.add(`${s.class_name ?? ''}|${s.section ?? ''}`);
    return set;
  }, [sections]);

  const grades = useMemo(
    () => [...new Set((sections ?? []).map((s) => s.class_name).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })),
    [sections]
  );

  const sectionsForGrade = useMemo(
    () => (sections ?? [])
      .filter((s) => String(s.class_name) === String(form.grade))
      .map((s) => s.section)
      .filter(Boolean)
      .sort(),
    [sections, form.grade]
  );

  if (!isOpen) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrors([]);

    setSubmitting(true);
    guard();
    try {
      const outcome = await createStudentManually({
        schoolId,
        createdBy: profileId,
        row: { ...form, school_code: school?.code ?? '', status: 'Active' },
        context: {
          schoolCode: school?.code,
          knownSections,
          seatsLicensed: school?.seats_licensed ?? 0,
          currentStudents: school?.active_students ?? 0,
        },
      });

      if (!outcome.ok) {
        unguard();
        setErrors(outcome.errors ?? ['The student could not be created.']);
        return;
      }

      const created = outcome.response.created?.[0];
      const slips = [
        {
          role: 'student', name: created.name, login_id: created.login_id,
          credential_code: created.credential_code, expires_at: created.expires_at ?? null,
          group: `Grade ${form.grade} · Section ${form.section}`,
        },
        ...(created.extra_slips ?? []).map((x) => ({
          ...x, group: `Grade ${form.grade} · Section ${form.section}`,
        })),
      ];
      const shown = slips.filter((s) => s.credential_code);
      if (shown.length === 0) unguard();
      setResult({ slips: shown, warnings: outcome.warnings ?? [] });
      onCreated?.();
    } catch (err) {
      unguard();
      setErrors([err?.message || 'The student could not be created.']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={close} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[16px] bg-white shadow-2xl pointer-events-auto">

          <div className="sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserPlus className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">
                  {result ? 'Student added' : 'Add New Student'}
                </h2>
                <p className="text-[10.5px] text-gray-500">
                  {result ? (result.slips.length ? 'Hand over the slip below' : 'No login code yet') : 'Enter student details'}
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
                <div className="mb-4 rounded-xl border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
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
                className="no-print mt-4 w-full rounded-xl border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="px-5 py-4" noValidate>
              {errors.length > 0 && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                  <div>
                    {errors.map((e, i) => (
                      <p key={i} className="text-[11.5px] font-medium text-red-700 leading-snug">{e}</p>
                    ))}
                  </div>
                </div>
              )}

              <SectionHeading Icon={User}>Student Details</SectionHeading>

              <div className="flex gap-3 mb-3">
                <Field id="st-school" labelText="School Code" Icon={Building2}>
                  <input id="st-school" value={school?.code ?? ''} disabled readOnly
                    className={`${field} text-gray-500 cursor-not-allowed`} />
                </Field>
                <Field id="st-adm" labelText="Admission No" Icon={Hash}>
                  <input id="st-adm" value={form.admission_number} onChange={set('admission_number')}
                    placeholder="OAK2026001" className={field} />
                </Field>
              </div>

              <div className="flex gap-3 mb-3">
                <Field id="st-first" labelText="First Name" Icon={User}>
                  <input id="st-first" value={form.first_name} onChange={set('first_name')}
                    placeholder="Aarav" className={field} />
                </Field>
                <Field id="st-last" labelText="Last Name" Icon={User}>
                  <input id="st-last" value={form.last_name} onChange={set('last_name')}
                    placeholder="Sharma" className={field} />
                </Field>
              </div>

              <div className="flex gap-3 mb-4">
                <Field id="st-dob" labelText="Date of Birth" Icon={Calendar}>
                  <input id="st-dob" type="date" value={form.date_of_birth} onChange={set('date_of_birth')}
                    className={field} />
                </Field>
                <Field id="st-gender" labelText="Gender" Icon={VenetianMask}>
                  <>
                    <select id="st-gender" value={form.gender} onChange={set('gender')} className={selectField}>
                      <option value="">Select</option>
                      {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  </>
                </Field>
              </div>

              <SectionHeading Icon={GraduationCap}>Academic Info</SectionHeading>

              <div className="flex gap-3 mb-3">
                <Field id="st-grade" labelText="Grade" Icon={GraduationCap}>
                  <>
                    <select id="st-grade" value={form.grade}
                      onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value, section: '' }))}
                      className={selectField}>
                      <option value="">Select</option>
                      {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  </>
                </Field>
                <Field id="st-section" labelText="Section" Icon={Tag}>
                  <>
                    <select id="st-section" value={form.section} onChange={set('section')} className={selectField}>
                      <option value="">Select</option>
                      {sectionsForGrade.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  </>
                </Field>
              </div>

              <div className="flex gap-3 mb-4">
                <Field id="st-roll" labelText="Roll No" Icon={ListOrdered}>
                  <input id="st-roll" value={form.roll_number} onChange={set('roll_number')}
                    placeholder="09" className={field} />
                </Field>
                <Field id="st-year" labelText="Academic Year" Icon={Calendar}>
                  <input id="st-year" value={form.academic_year} onChange={set('academic_year')}
                    placeholder="2026-27" className={field} />
                </Field>
              </div>

              <SectionHeading Icon={Mail}>Contact &amp; Guardian</SectionHeading>

              <div className="mb-3">
                <Field id="st-email" labelText="Student Email" Icon={Mail}>
                  <input id="st-email" type="email" value={form.student_email} onChange={set('student_email')}
                    placeholder="student@oakridge.edu" className={field} />
                </Field>
              </div>
              <div className="mb-3">
                <Field id="st-gname" labelText="Guardian Name" Icon={UserCog}>
                  <input id="st-gname" value={form.parent_guardian_name} onChange={set('parent_guardian_name')}
                    placeholder="e.g. Rajesh Sharma" className={field} />
                </Field>
              </div>
              <div className="mb-3">
                <Field id="st-gemail" labelText="Guardian Email" Icon={Mail}>
                  <input id="st-gemail" type="email" value={form.parent_guardian_email} onChange={set('parent_guardian_email')}
                    placeholder="guardian@email.com" className={field} />
                </Field>
              </div>
              <div className="mb-5">
                <Field id="st-lang" labelText="Preferred Language" Icon={Languages}>
                  <>
                    <select id="st-lang" value={form.preferred_language} onChange={set('preferred_language')} className={selectField}>
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  </>
                </Field>
              </div>

              <p className="text-[10px] text-gray-400 leading-relaxed mb-4">
                A guardian name creates a linked parent account with its own login slip.
                Leave it blank if the family has no parent account.
              </p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={close}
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
                  {submitting ? 'Adding…' : 'Add Student'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
