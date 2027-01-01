import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { EditStudentModal } from '../components/modals/EditStudentModal';
import { AddParentModal } from '../components/modals/AddParentModal';
import { MoveSectionModal } from '../components/modals/MoveSectionModal';
import {
  LoadingCard, ErrorCard, EmptyCard, formatDate,
  StatusPill, CredentialPill, LoginId,
} from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import { useRoster } from '../lib/useRoster';
import { credentialState, formatDay, registerPct } from '../lib/queries';
import { fetchStudentDetail, programmeDayFor, RELATIONSHIPS } from '../lib/studentAdmin';
import {
  ChevronLeft, KeyRound, Users, Lock, Pencil, ArrowLeftRight,
  Activity, CalendarCheck, History, GraduationCap,
} from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
});

function Row({ label, value, mono = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5 border-b border-gray-100 last:border-0">
      <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
      <span className={`text-right break-all ${mono ? 'font-mono text-[11px] font-semibold text-gray-700' : 'text-[11.5px] font-bold text-gray-800'}`}>
        {value || '—'}
      </span>
    </div>
  );
}

function Card({ title, Icon, action, children }) {
  return (
    <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-[#1a5276]" />
          <h3 className="text-[14px] font-bold text-gray-900">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

/** App use colour. Never used for attendance. */
function appUseTone(pct) {
  if (pct === null || pct === undefined) return 'text-gray-400';
  if (pct >= 80) return 'text-[#1e8449]';
  if (pct >= 40) return 'text-[#b9770e]';
  return 'text-[#b03a2e]';
}

const monthName = (ym) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-GB', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

/** The school register for one student: this year, then this month and last month. */
function RegisterSummary({ register }) {
  const { year, months } = register;
  const pct = registerPct(year.days, year.absent);

  return (
    <>
      <p className="text-[10px] text-gray-400 mb-1">
        This school year{year.name ? ` (${year.name})` : ''}
      </p>
      {pct === null ? (
        <p className="text-[14px] font-bold text-gray-500 mb-2">Not marked yet</p>
      ) : (
        <>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span className="text-[28px] font-bold leading-none text-[#1a5276]">{pct}%</span>
            <span className="text-[11px] text-gray-500">
              present {year.days - year.absent} of {year.days} marked day{year.days === 1 ? '' : 's'}
            </span>
          </div>
          <div className="h-[4px] bg-gray-100 rounded-full overflow-hidden mb-2">
            <div className="h-full bg-[#1a5276] rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[10.5px] text-gray-500 mb-2">{year.absent} absent · {year.late} late</p>
        </>
      )}

      {(months ?? []).map((m, i) => {
        const monthPct = registerPct(m.days, m.absent_on.length);
        return (
          <div key={m.month} className="py-2.5 border-t border-gray-100">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11px] text-gray-500">
                {i === 0 ? 'This month' : 'Last month'} · {monthName(m.month)}
              </span>
              <span className={`text-[11.5px] font-bold ${monthPct === null ? 'text-gray-400' : 'text-gray-800'}`}>
                {monthPct === null ? 'Not marked yet' : `${monthPct}%`}
              </span>
            </div>
            {monthPct !== null && (
              <p className="text-[10.5px] text-gray-500 leading-relaxed mt-1">
                {m.days} day{m.days === 1 ? '' : 's'} marked · {m.late} late ·{' '}
                {m.absent_on.length === 0
                  ? 'no absences'
                  : `absent on ${m.absent_on.map(formatDay).join(', ')}`}
              </p>
            )}
          </div>
        );
      })}

      <p className="text-[9.5px] text-gray-400 leading-relaxed mt-1">
        From the register teachers mark. Late counts as present. Days that were not marked do not count.
      </p>
    </>
  );
}

export function StudentProfile() {
  const { gradeId, sectionId, studentId } = useParams();
  const navigate = useNavigate();
  const { activeSchoolId, activeSchool } = useAuth();
  const roster = useRoster();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  // A copy of the student the parent is being added to, so that the reload
  // behind the one-time slip can't change or remove it.
  const [parentFor, setParentFor] = useState(null);
  // Who got a parent here, so "Add parent" isn't offered again if that reload fails.
  const [parentAddedTo, setParentAddedTo] = useState(null);

  // Header search can jump from one student to another on this same screen, so
  // a slow answer for the first must not replace the second.
  const loadIdRef = useRef(0);

  const load = useCallback(() => {
    const loadId = ++loadIdRef.current;
    const ifLatest = (fn) => (v) => { if (loadIdRef.current === loadId) fn(v); };
    if (!activeSchoolId) { setLoading(false); return; }
    setLoading(true);
    fetchStudentDetail({ schoolId: activeSchoolId, studentId })
      .then(ifLatest((s) => { setStudent(s); setError(''); }))
      .catch(ifLatest((e) => setError(e?.message || 'Could not load this student.')))
      .finally(ifLatest(() => setLoading(false)));
  }, [activeSchoolId, studentId]);

  useEffect(load, [load]);

  const sections = roster.data?.sections ?? [];
  const currentSection = sections.find(
    (s) => String(s.class_name) === String(student?.class_name)
      && String(s.section) === String(student?.section)
  ) ?? null;
  const day = programmeDayFor(currentSection?.cohort);

  const credential = student ? credentialState(student.credential) : null;
  const usePct = student?.appUse?.attendance_pct ?? null;

  const backTo = `/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}`;

  const afterChange = () => { load(); roster.reload(); };
  const closeAddParent = useCallback(() => setParentFor(null), []);
  const parentAdded = !!student && parentAddedTo === student.user_id;

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Student Account" subtitle={dateStr} />

      <div className="px-4 pt-4 pb-2">
        <button
          onClick={() => navigate(backTo)}
          className="flex items-center gap-1.5 text-[12px] font-bold text-[#2980b9] hover:text-[#1a5276] transition-colors bg-white px-3 py-1.5 rounded-lg w-fit shadow-sm border border-gray-100"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Section {sectionId}
        </button>
      </div>

      <div className="px-4 pt-3">
        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && !student && (
          <EmptyCard title="Student not found" body="This student is not on your school's roster." />
        )}

        {!loading && !error && student && (
          <>
            {/* Identity */}
            <div className="bg-gradient-to-br from-[#1a5276] to-[#2980b9] rounded-[16px] p-6 shadow-sm mb-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
              <div className="flex flex-col items-center relative z-10 text-center">
                <div className="size-[72px] rounded-full bg-white/20 grid place-items-center mb-3 text-[26px] font-bold text-white">
                  {(student.full_name || student.login_id || '?').trim().charAt(0).toUpperCase()}
                </div>
                <h2 className="text-[20px] font-bold text-white leading-tight mb-1">
                  {student.full_name || 'Name not set'}
                </h2>
                <div className="flex items-center gap-2 mb-4 flex-wrap justify-center">
                  <span className="text-[12px] text-white/80 font-medium">Roll {student.roll_number || '—'}</span>
                  <span className="w-1 h-1 rounded-full bg-white/30" />
                  <span className="text-[12px] font-bold text-white">
                    Grade {student.class_name ?? '—'} · Section {student.section ?? '—'}
                  </span>
                </div>
                <StatusPill status={student.status} />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mb-4">
              <button
                onClick={() => setEditOpen(true)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors shadow-sm"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit details
              </button>
              <button
                onClick={() => setMoveOpen(true)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white py-2.5 text-[12.5px] font-bold text-[#1a5276] hover:bg-[#e8f4fc] transition-colors shadow-sm"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Move section
              </button>
            </div>

            {/* Current placement */}
            <Card title="Current Placement" Icon={GraduationCap}>
              <Row label="Grade" value={student.class_name} />
              <Row label="Section" value={student.section} />
              <Row
                label="Programme start"
                value={currentSection?.cohort
                  ? formatDate(currentSection.cohort.programme_start_date)
                  : 'No cohort — content cannot resolve'}
              />
              <Row
                label="Programme day"
                value={day === null ? '—' : day < 1 ? `Starts in ${1 - day} days` : `Day ${day}`}
              />
            </Card>

            {/* Attendance — the school register teachers mark */}
            <Card title="Attendance" Icon={CalendarCheck}>
              {student.attendanceError ? (
                <ErrorCard message={`Could not load attendance: ${student.attendanceError}`} />
              ) : student.attendance ? (
                <RegisterSummary register={student.attendance} />
              ) : (
                <p className="text-[11px] text-gray-400">Not marked yet</p>
              )}
            </Card>

            {/* App use — days the app was opened, never attendance */}
            <Card title="App use" Icon={Activity}>
              {student.appUseError ? (
                <ErrorCard message={`Could not load app use: ${student.appUseError}`} />
              ) : student.appUse ? (
                <>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className={`text-[28px] font-bold leading-none ${appUseTone(usePct)}`}>
                      {usePct === null ? '—' : `${usePct}%`}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      opened on {student.appUse.days_present} of {student.appUse.school_days} weekdays
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-2">
                    Last 30 days · {student.appUse.last_seen ? `last opened ${formatDay(student.appUse.last_seen)}` : 'not opened'}
                  </p>
                  <div className="h-[4px] bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#1a5276] rounded-full" style={{ width: `${usePct ?? 0}%` }} />
                  </div>
                  <p className="text-[9.5px] text-gray-400 leading-relaxed mt-2">
                    Days the student opened the InMind app. This is not attendance, and shows nothing they wrote or answered.
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-gray-400">No app use recorded yet.</p>
              )}
            </Card>

            {/* Enrolment history */}
            <Card title="Enrolment History" Icon={History}>
              {student.enrollments.length === 0 ? (
                <p className="text-[11px] text-gray-400">No enrolment records.</p>
              ) : (
                student.enrollments.map((e) => (
                  <div
                    key={e.academic_year}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-100 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold text-gray-800">{e.academic_year}</p>
                      <p className="text-[10px] text-gray-400">
                        Roll {e.roll_number || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11.5px] font-bold text-[#1a5276]">
                        Grade {e.grade} · {e.section}
                      </span>
                      {e.is_current && (
                        <span className="rounded-full border border-[#a9dfbf] bg-[#eafaf1] px-2 py-0.5 text-[9px] font-bold text-[#1e8449]">
                          Current
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </Card>

            {/* Login */}
            <Card title="Login" Icon={KeyRound}>
              <div className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-100">
                <span className="text-[11px] text-gray-500 shrink-0">Login ID</span>
                <LoginId value={student.login_id} />
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-100">
                <span className="text-[11px] text-gray-500 shrink-0">One-time code</span>
                <CredentialPill state={credential} />
              </div>
              <Row label="Admission number" value={student.admission_number} mono />
              <Row label="Expires" value={student.credential ? formatDate(student.credential.expires_at) : '—'} />
              <Row label="Redeemed" value={student.credential?.redeemed_at ? formatDate(student.credential.redeemed_at) : '—'} />
            </Card>

            {/* Parent */}
            <Card title="Parent / Guardian" Icon={Users}>
              {student.parent ? (
                <>
                  <Row label="Name" value={student.parent.full_name} />
                  <Row
                    label="Relationship"
                    value={RELATIONSHIPS.find((r) => r.value === student.parent.relationship)?.label
                      ?? student.parent.relationship}
                  />
                  <Row label="Mobile" value={student.parent.phone_number} mono />
                  <Row label="Contact email" value={student.parent.contact_email} />
                  {student.siblingsUnknown && (
                    <p className="text-[10px] text-gray-400 leading-relaxed mt-2">
                      Couldn't check for linked siblings — this account may be
                      shared with another child.
                    </p>
                  )}
                  {student.siblings.length > 0 && (
                    <p className="text-[10px] text-[#b9770e] leading-relaxed mt-2">
                      Also linked to{' '}
                      {student.siblings.map((s) => s.full_name || 'an unnamed student').join(', ')} —
                      one account for the family.
                    </p>
                  )}
                </>
              ) : student.parentError ? (
                <ErrorCard message={`Could not load the parent: ${student.parentError}`} />
              ) : (
                <>
                  <p className="text-[11px] text-gray-400 leading-relaxed mb-2.5">
                    No parent account linked.
                  </p>
                  <button
                    onClick={() => setParentFor(student)}
                    className="rounded-lg border border-[#aed6f1] bg-white px-3 py-1.5 text-[11px] font-bold text-[#1a5276] hover:bg-[#e8f4fc] transition-colors"
                  >
                    Add parent
                  </button>
                </>
              )}
            </Card>

            {/* Boundary */}
            <div className="rounded-[16px] border border-gray-200 bg-white p-4 flex items-start gap-3">
              <div className="size-9 rounded-xl bg-gray-100 grid place-items-center shrink-0">
                <Lock className="w-4 h-4 text-gray-400" />
              </div>
              <div>
                <p className="text-[12px] font-bold text-gray-800 leading-tight mb-1">
                  Wellbeing data is not shown here
                </p>
                <p className="text-[10.5px] text-gray-500 leading-relaxed">
                  Trait scores, behaviour metrics, check-ins and reflections belong to the
                  student and their teacher. Attendance is the school
                  register. App use only counts days the app was opened.
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      <EditStudentModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        student={student}
        onSaved={afterChange}
        onAddParent={() => setParentFor(student)}
        parentAdded={parentAdded}
      />

      {parentFor && (
        <AddParentModal
          student={parentFor}
          schoolName={activeSchool?.name}
          schoolCode={activeSchool?.code}
          onClose={closeAddParent}
          onAdded={() => { setParentAddedTo(parentFor.user_id); afterChange(); }}
        />
      )}

      <MoveSectionModal
        isOpen={moveOpen}
        onClose={() => setMoveOpen(false)}
        student={student}
        sections={sections}
        schoolId={activeSchoolId}
        academicYear={activeSchool?.academic_year}
        onMoved={afterChange}
      />
    </div>
  );
}
