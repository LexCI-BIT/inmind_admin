import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { CreateSectionModal } from '../components/modals/CreateSectionModal';
import { EditTeacherModal } from '../components/modals/EditTeacherModal';
import { AddTeacherModal } from '../components/modals/AddTeacherModal';
import { ReissuePanel } from '../components/ReissuePanel';
import {
  LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate, StatusPill, CredentialPill,
} from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { useAuth } from '../lib/AuthContext';
import { tenureYears } from '../lib/teachers';
import { credentialState } from '../lib/queries';
import {
  Users, UserPlus, Plus, Search, Pencil, Zap, UserX, Upload,
  Building2, ArrowLeftRight, CalendarClock, KeyRound,
} from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const TABS = [
  { key: 'Teachers', Icon: Users },
  { key: 'Classes', Icon: Building2 },
  { key: 'Section Mapping', Icon: ArrowLeftRight },
];

const EMPTY = [];

/** Stat card with the coloured top rule from the design. */
function StatCard({ label, value, sub, note, tone, Icon, pct }) {
  const tones = {
    blue: { rule: 'bg-[#2980b9]', chip: 'bg-[#1a5276]', num: 'text-[#1a5276]', bar: 'bg-[#1a5276]' },
    red: { rule: 'bg-[#e74c3c]', chip: 'bg-[#e74c3c]', num: 'text-[#e74c3c]', bar: 'bg-[#e74c3c]' },
  }[tone] ?? { rule: 'bg-[#2980b9]', chip: 'bg-[#1a5276]', num: 'text-[#1a5276]', bar: 'bg-[#1a5276]' };

  return (
    <div className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
      <div className={`h-[3px] w-full ${tones.rule}`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider pt-1">{label}</p>
          <div className={`size-8 rounded-xl grid place-items-center shrink-0 ${tones.chip}`}>
            <Icon className="w-4 h-4 text-white" />
          </div>
        </div>
        <h3 className={`text-[28px] font-bold leading-none mb-2 ${tones.num}`}>{value}</h3>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[10px] text-gray-500">{sub}</p>
          {note && <span className="text-[9px] font-bold text-gray-400 shrink-0">{note}</span>}
        </div>
        <div className="h-[3px] bg-gray-100 rounded-full mt-2.5 overflow-hidden">
          <div className={`h-full rounded-full ${tones.bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      </div>
    </div>
  );
}

function FieldCell({ label, children }) {
  return (
    <div className="bg-[#f7f8fa] rounded-xl px-3 py-2.5 min-w-0">
      <p className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="text-[11.5px] font-bold text-[#1a5276] truncate">{children}</div>
    </div>
  );
}

export function TeacherManagement() {
  const navigate = useNavigate();
  const { loading, error, data, reload } = useRoster();
  const { activeSchoolId, activeSchool, profile } = useAuth();

  const [activeTab, setActiveTab] = useState('Teachers');
  const [search, setSearch] = useState('');
  const [addClassOpen, setAddClassOpen] = useState(false);
  const [addTeacherOpen, setAddTeacherOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [reissueFor, setReissueFor] = useState(null);

  const teachers = data?.teachers ?? EMPTY;
  const sections = data?.sections ?? EMPTY;

  const assigned = teachers.filter((t) => t.assignments.length > 0);
  const unmapped = teachers.filter((t) => t.assignments.length === 0);
  const vacantSections = sections.filter((s) => s.teachers.length === 0);

  const visibleTeachers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return teachers;
    return teachers.filter((t) =>
      [t.full_name, t.email, t.login_id, t.employee_id, t.staff_role, ...(t.subjects ?? [])]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(term))
    );
  }, [teachers, search]);

  const pct = (n) => (teachers.length ? (n / teachers.length) * 100 : 0);

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Teacher & Class Management" subtitle={dateStr} />

      <div className="px-4 pt-4">
        <Breadcrumb
          items={[
            { label: 'Operations', onClick: () => navigate('/dashboard') },
            { label: 'Teachers & Classes' },
          ]}
        />

        {/* Title + actions */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Faculty &amp; Sections</h2>
            <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
              Overview of teaching staff and class-teacher assignments.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setAddClassOpen(true)}
              className="flex items-center gap-1 px-2.5 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Class
            </button>
            <button
              onClick={() => navigate('/teachers/import')}
              className="flex items-center gap-1 px-2.5 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <button
              onClick={() => setAddTeacherOpen(true)}
              className="flex items-center gap-1 px-2.5 py-2 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-lg text-[11px] font-bold transition-colors shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" /> Teacher
            </button>
          </div>
        </div>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <StatCard
                label="Total" value={teachers.length} sub="Teachers"
                tone="blue" Icon={Users} pct={100}
              />
              <StatCard
                label="Active" value={assigned.length} sub="Teaching now"
                note={`of ${teachers.length}`} tone="blue" Icon={Zap} pct={pct(assigned.length)}
              />
              <StatCard
                label="Unmapped" value={unmapped.length} sub="No class"
                note={unmapped.length > 0 ? `● ${unmapped.length}` : ''}
                tone={unmapped.length > 0 ? 'red' : 'blue'} Icon={UserX} pct={pct(unmapped.length)}
              />
            </div>

            {/* Tabs */}
            <div className="flex gap-1 rounded-xl bg-gray-100 p-1 mb-4">
              {TABS.map(({ key, Icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-[10.5px] font-bold transition-colors ${
                    activeTab === key ? 'bg-white text-[#1a5276] shadow-sm' : 'text-gray-500'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {key}
                </button>
              ))}
            </div>

            {/* ---------------------------------------------------- TEACHERS */}
            {activeTab === 'Teachers' && (
              <div className="bg-white rounded-[16px] border border-gray-200 shadow-sm overflow-hidden">
                <div className="px-4 pt-4 pb-3">
                  <h3 className="text-[14px] font-bold text-gray-900 leading-tight">Teacher List</h3>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {teachers.length} faculty member{teachers.length === 1 ? '' : 's'}
                    {visibleTeachers.length !== teachers.length ? ` · showing ${visibleTeachers.length}` : ''}
                  </p>

                  <div className="relative mt-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name, email, subject"
                      aria-label="Search teachers"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-gray-50/60 text-[12px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                    />
                  </div>
                </div>

                {teachers.length === 0 ? (
                  <div className="px-4 pb-4">
                    <EmptyCard title="No teachers yet" body="Staff accounts arrive through the bulk importer." />
                  </div>
                ) : visibleTeachers.length === 0 ? (
                  <div className="px-4 pb-4">
                    <EmptyCard title="No teachers match" body="Try a different search term." />
                  </div>
                ) : (
                  visibleTeachers.map((t) => {
                    const primary = t.assignments.find((a) => a.is_primary) ?? t.assignments[0] ?? null;
                    const years = tenureYears(t.joining_date);
                    const inactive = t.status !== 'Active';
                    return (
                      <div
                        key={t.id}
                        className={`border-t border-gray-100 px-4 py-4 ${
                          inactive ? 'border-l-[3px] border-l-[#f39c12] bg-[#fffdf8]' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <div className="size-10 rounded-full bg-[#e8f4fc] grid place-items-center shrink-0 text-[13px] font-bold text-[#1a5276]">
                            {(t.full_name || t.email || '?').trim().charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13.5px] font-bold text-gray-900 leading-tight truncate">
                              {t.full_name || <span className="text-gray-400 italic font-medium">Name not set</span>}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate mt-0.5">{t.email || '—'}</p>
                          </div>
                          <StatusPill status={t.status} small />
                        </div>

                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <FieldCell label="Subject">
                            {t.subjects?.length ? t.subjects.join(', ') : <span className="text-gray-400">Not set</span>}
                          </FieldCell>
                          <FieldCell label="Class">
                            {primary
                              ? `Grade ${primary.class_name}-${primary.section}`
                              : <span className="text-[#b9770e]">Unmapped</span>}
                          </FieldCell>
                        </div>

                        <div className="grid grid-cols-2 gap-2 items-stretch">
                          <FieldCell label="Tenure">
                            {years === null
                              ? <span className="text-gray-400">No join date</span>
                              : `${years} year${years === 1 ? '' : 's'}`}
                          </FieldCell>
                          <button
                            onClick={() => setEditing(t)}
                            className="rounded-xl border border-gray-200 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-[#1a5276] hover:bg-[#e8f4fc] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <FieldCell label="Login code">
                            <CredentialPill state={credentialState(data?.credentials?.get(t.user_id))} small />
                          </FieldCell>
                          <button
                            onClick={() => setReissueFor(t)}
                            className="rounded-xl border border-gray-200 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-[#1a5276] hover:bg-gray-50 transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5" /> Reissue code
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ----------------------------------------------------- CLASSES */}
            {activeTab === 'Classes' && (
              sections.length === 0 ? (
                <EmptyCard title="No classes yet" body="Create one with the Class button, or import students." />
              ) : (
                <div className="bg-white rounded-[16px] border border-gray-200 shadow-sm overflow-hidden">
                  <div className="px-4 pt-4 pb-2">
                    <h3 className="text-[14px] font-bold text-gray-900 leading-tight">Classes</h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {sections.length} section{sections.length === 1 ? '' : 's'} in this school
                    </p>
                  </div>
                  {sections.map((s) => (
                    <button
                      key={s.key}
                      onClick={() =>
                        navigate(`/classes/${encodeURIComponent(s.class_name ?? '')}/${encodeURIComponent(s.section ?? '')}`)
                      }
                      className="w-full text-left border-t border-gray-100 px-4 py-3.5 active:bg-gray-50 transition"
                    >
                      <div className="flex items-center gap-3 mb-2.5">
                        <div className="size-9 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0 text-[11px] font-bold text-[#1a5276]">
                          {s.class_name ?? '—'}{s.section ?? ''}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-bold text-gray-900 leading-tight">
                            Grade {s.class_name ?? '—'} — Section {s.section ?? '—'}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate mt-0.5">
                            {s.students.length} student{s.students.length === 1 ? '' : 's'}
                            {s.cohort?.capacity ? ` of ${s.cohort.capacity} seats` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <FieldCell label="Room">
                          {s.cohort?.room || <span className="text-gray-400">Not set</span>}
                        </FieldCell>
                        <FieldCell label="Programme start">
                          {s.cohort
                            ? formatDate(s.cohort.programme_start_date)
                            : <span className="text-[#b9770e]">No cohort</span>}
                        </FieldCell>
                      </div>
                    </button>
                  ))}
                </div>
              )
            )}

            {/* ---------------------------------------------- SECTION MAPPING */}
            {activeTab === 'Section Mapping' && (
              sections.length === 0 ? (
                <EmptyCard title="No sections yet" body="Sections appear once students are enrolled or a class is created." />
              ) : (
                <>
                  <div className="rounded-[16px] overflow-hidden border border-gray-200 mb-3">
                    {sections.map((s, i) => {
                      const primary = s.teachers.find((t) => t.is_primary) ?? s.teachers[0] ?? null;
                      return (
                        <button
                          key={s.key}
                          onClick={() =>
                            navigate(`/classes/${encodeURIComponent(s.class_name ?? '')}/${encodeURIComponent(s.section ?? '')}`)
                          }
                          className={`w-full text-left px-4 py-3 flex items-center gap-3 active:bg-gray-100 transition ${
                            i % 2 === 0 ? 'bg-white' : 'bg-[#f7f8fa]'
                          }`}
                        >
                          <div className="size-9 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0 text-[11px] font-bold text-[#1a5276]">
                            {s.class_name ?? '—'}{s.section ?? ''}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-bold text-gray-900 leading-tight">
                              Grade {s.class_name ?? '—'} · {s.section ?? '—'}
                            </p>
                            <p className="text-[10.5px] text-gray-500 truncate mt-0.5">
                              {primary
                                ? (primary.full_name || 'Unnamed teacher')
                                : <span className="text-[#b9770e] font-semibold">Vacant — no class teacher</span>}
                            </p>
                          </div>
                          {s.teachers.length > 1 && (
                            <span className="text-[10px] font-bold text-gray-400 shrink-0">+{s.teachers.length - 1}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {vacantSections.length > 0 && (
                    <div className="flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-3.5 py-2.5">
                      <CalendarClock className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                      <p className="text-[11.5px] font-medium text-[#8a6116] leading-snug">
                        {vacantSections.length} section{vacantSections.length === 1 ? '' : 's'} without a
                        class teacher: {vacantSections.map((s) => `${s.class_name}-${s.section}`).join(', ')}.
                      </p>
                    </div>
                  )}
                </>
              )
            )}
          </>
        )}
      </div>

      <CreateSectionModal
        isOpen={addClassOpen}
        onClose={() => setAddClassOpen(false)}
        schoolId={activeSchoolId}
        school={activeSchool}
        sections={sections}
        onCreated={reload}
      />

      <EditTeacherModal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        teacher={editing}
        schoolId={activeSchoolId}
        sections={sections}
        academicYear={activeSchool?.academic_year}
        onSaved={reload}
      />

      {reissueFor && (
        <ReissuePanel
          people={[{
            user_id: reissueFor.user_id,
            name: reissueFor.full_name || reissueFor.login_id,
            login_id: reissueFor.login_id,
            role: 'teacher',
            group: 'Staff',
          }]}
          schoolName={activeSchool?.name}
          schoolCode={activeSchool?.code}
          onDone={reload}
          onClose={() => setReissueFor(null)}
        />
      )}

      <AddTeacherModal
        isOpen={addTeacherOpen}
        onClose={() => setAddTeacherOpen(false)}
        schoolId={activeSchoolId}
        school={activeSchool}
        sections={sections}
        teachers={teachers}
        profileId={profile?.id}
        onCreated={reload}
      />
    </div>
  );
}
