import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import {
  LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate,
  StatusPill, CredentialPill, LoginId,
} from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { credentialState } from '../lib/queries';
import { Users, UserPlus, Building, Search, UserCircle2, AlertTriangle, Plus } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const TABS = ['Section Mapping', 'Teachers'];

// Stable identity so the memos below don't recompute on every render while
// the roster is still loading and `data` is null.
const EMPTY = [];

function StatCard({ label, value, tone = 'default', Icon, sub }) {
  const valueTone = tone === 'warn' ? 'text-[#e74c3c]' : 'text-[#1a5276]';
  const iconTone = tone === 'warn' ? 'bg-[#e74c3c]' : 'bg-[#1a5276]';
  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[104px]">
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
      <div className="relative z-10 flex justify-between items-start mb-2">
        <div>
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
          <h3 className={`text-[28px] font-bold leading-none ${valueTone}`}>{value}</h3>
        </div>
        <div className={`size-8 rounded-xl grid place-items-center shadow-sm ${iconTone}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      {sub && <p className="relative z-10 text-[9px] text-gray-400">{sub}</p>}
    </div>
  );
}

export function TeacherManagement() {
  const navigate = useNavigate();
  const { loading, error, data } = useRoster();
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [search, setSearch] = useState('');

  const teachers = data?.teachers ?? EMPTY;
  const sections = data?.sections ?? EMPTY;
  const credentials = data?.credentials;

  const assignedCount = teachers.filter((t) => t.assignments.length > 0).length;
  const vacantSections = sections.filter((s) => s.teachers.length === 0);

  const visibleTeachers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return teachers;
    return teachers.filter((t) =>
      [t.full_name, t.email, t.login_id, t.employee_id, t.staff_role]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term))
    );
  }, [teachers, search]);

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Teacher & Class Management" subtitle={dateStr} />

      <div className="px-4 pt-4">
        <Breadcrumb items={[{ label: 'Operations', onClick: () => navigate('/dashboard') }, { label: 'Teachers & Classes' }]} />

        <div className="flex items-start justify-between mb-5 gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Faculty & Sections</h2>
            <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
              Teaching staff and class-teacher assignments.
            </p>
          </div>
          {/* Records are created by the bulk importer (next phase), not here.
              The buttons stay so the affordance is discoverable, but they are
              disabled rather than silently doing nothing. */}
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              disabled
              title="Adding staff arrives with the bulk importer"
              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-400 cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" /> Class
            </button>
            <button
              disabled
              title="Adding staff arrives with the bulk importer"
              className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 border border-gray-200 text-gray-400 rounded-lg text-[11px] font-bold cursor-not-allowed"
            >
              <UserPlus className="w-3.5 h-3.5" /> Teacher
            </button>
          </div>
        </div>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <StatCard label="Teachers" value={teachers.length} Icon={Users} sub="On the roster" />
              <StatCard label="Assigned" value={assignedCount} Icon={Building} sub={`of ${teachers.length}`} />
              <StatCard label="Sections" value={sections.length} Icon={Building} sub="With students or a cohort" />
              <StatCard
                label="Vacant"
                value={vacantSections.length}
                tone={vacantSections.length > 0 ? 'warn' : 'default'}
                Icon={AlertTriangle}
                sub="No class teacher"
              />
            </div>

            {/* Tabs */}
            <div className="flex gap-1 rounded-xl bg-gray-100 p-1 mb-4">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 rounded-lg py-2 text-[11.5px] font-bold transition-colors ${
                    activeTab === tab ? 'bg-white text-[#1a5276] shadow-sm' : 'text-gray-500'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === 'Section Mapping' && (
              sections.length === 0 ? (
                <EmptyCard title="No sections yet" body="Sections appear once students are enrolled or a cohort is created." />
              ) : (
                <>
                  <div className="rounded-[16px] overflow-hidden border border-gray-200 mb-2">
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
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              {s.students.length} student{s.students.length === 1 ? '' : 's'}
                              {s.cohort ? ` · starts ${formatDate(s.cohort.programme_start_date)}` : ' · no cohort'}
                            </p>
                          </div>
                          {s.teachers.length > 1 && (
                            <span className="text-[10px] font-bold text-gray-400 shrink-0">+{s.teachers.length - 1}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-gray-500 font-medium">
                    Showing {sections.length} section{sections.length === 1 ? '' : 's'}
                  </p>
                </>
              )
            )}

            {activeTab === 'Teachers' && (
              <>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Name, email, employee ID"
                    aria-label="Search teachers"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                  />
                </div>

                {teachers.length === 0 ? (
                  <EmptyCard title="No teachers yet" body="Staff accounts arrive through the bulk importer." />
                ) : visibleTeachers.length === 0 ? (
                  <EmptyCard title="No teachers match" body="Try a different search term." />
                ) : (
                  <>
                    <div className="flex flex-col gap-3 mb-2">
                      {visibleTeachers.map((t) => (
                        <div key={t.id} className="bg-white rounded-[16px] border border-gray-200 p-4 shadow-sm">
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

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-3">
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Role</p>
                              <p className="text-[11.5px] font-semibold text-gray-700">{t.staff_role || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Employee ID</p>
                              <p className="text-[11.5px] font-semibold text-gray-700 font-mono">{t.employee_id || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Joined</p>
                              <p className="text-[11.5px] font-semibold text-gray-700">{formatDate(t.joining_date)}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Subjects</p>
                              <p className="text-[11.5px] font-semibold text-gray-700 truncate">
                                {t.subjects?.length ? t.subjects.join(', ') : '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5 mb-2.5">
                            <span className="text-[10px] text-gray-500 shrink-0">Login ID</span>
                            <LoginId value={t.login_id} />
                          </div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[10px] text-gray-500 shrink-0">One-time code</span>
                            <CredentialPill state={credentialState(credentials?.get(t.user_id))} small />
                          </div>

                          <div>
                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Classes</p>
                            {t.assignments.length === 0 ? (
                              <p className="text-[11px] text-gray-400 italic">No class assignments</p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {t.assignments.map((a, i) => (
                                  <button
                                    key={`${a.class_name}-${a.section}-${i}`}
                                    onClick={() =>
                                      navigate(`/classes/${encodeURIComponent(a.class_name)}/${encodeURIComponent(a.section)}`)
                                    }
                                    className="rounded-full border border-[#aed6f1] bg-[#e8f4fc] px-2.5 py-1 text-[10px] font-bold text-[#1a5276] hover:bg-[#d6eaf8] transition-colors"
                                  >
                                    {a.class_name}-{a.section}{a.is_primary ? ' · primary' : ''}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-500 font-medium">
                      Showing {visibleTeachers.length} of {teachers.length} teacher{teachers.length === 1 ? '' : 's'}
                    </p>
                  </>
                )}
              </>
            )}

            {vacantSections.length > 0 && activeTab === 'Section Mapping' && (
              <div className="mt-4 flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-3.5 py-2.5">
                <UserCircle2 className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-[#8a6116] leading-snug">
                  {vacantSections.length} section{vacantSections.length === 1 ? '' : 's'} without a class
                  teacher: {vacantSections.map((s) => `${s.class_name}-${s.section}`).join(', ')}.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
