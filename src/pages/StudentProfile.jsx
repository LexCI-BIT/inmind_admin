import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import {
  LoadingCard, ErrorCard, EmptyCard, formatDate,
  StatusPill, CredentialPill, LoginId,
} from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { credentialState } from '../lib/queries';
import { ChevronLeft, KeyRound, UserCircle2, Users, Lock } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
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

function Card({ title, Icon, children }) {
  return (
    <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-[#1a5276]" />
        <h3 className="text-[14px] font-bold text-gray-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function StudentProfile() {
  const { gradeId, sectionId, studentId } = useParams();
  const navigate = useNavigate();
  const { loading, error, data } = useRoster();

  const student = (data?.students ?? []).find((s) => String(s.id) === String(studentId));
  const credential = student ? credentialState(data?.credentials?.get(student.user_id)) : null;
  const cred = student ? data?.credentials?.get(student.user_id) : null;

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Student Account" subtitle={dateStr} />

      <div className="px-4 pt-4 pb-2">
        <button
          onClick={() => navigate(`/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}`)}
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
                  <span className="text-[12px] text-white/80 font-medium">
                    Grade {student.class_name ?? '—'} · {student.section ?? '—'}
                  </span>
                </div>
                <StatusPill status={student.status} />
              </div>
            </div>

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
              <Row label="Issued" value={cred ? formatDate(cred.issued_at) : '—'} />
              <Row label="Expires" value={cred ? formatDate(cred.expires_at) : '—'} />
              <Row label="Redeemed" value={cred?.redeemed_at ? formatDate(cred.redeemed_at) : '—'} />
              <p className="text-[10px] text-gray-400 leading-relaxed mt-2">
                Only a hash of the code is stored. The plaintext exists once, in the
                import response, and cannot be retrieved here.
              </p>
            </Card>

            {/* Enrolment */}
            <Card title="Enrolment" Icon={UserCircle2}>
              <Row label="Admission number" value={student.admission_number} mono />
              <Row label="Roll number" value={student.roll_number} mono />
              <Row label="Class" value={student.class_name} />
              <Row label="Section" value={student.section} />
              <Row label="Email" value={student.email} />
              <Row label="Date of birth" value={student.date_of_birth ? formatDate(student.date_of_birth) : '—'} />
              <Row label="Gender" value={student.gender} />
              <Row label="Preferred language" value={student.preferred_language} />
            </Card>

            {/* Guardian */}
            <Card title="Parent / Guardian" Icon={Users}>
              <Row label="Name" value={student.parents_name} />
              <Row label="Mobile" value={student.parents_phone} mono />
            </Card>

            {/* Explicit boundary, so the absence reads as a decision rather
                than a screen someone forgot to finish. */}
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
                  student and their teacher. Administrators manage accounts only.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
