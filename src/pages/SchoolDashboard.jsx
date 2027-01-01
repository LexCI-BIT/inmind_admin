import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard } from '../components/ui';
import { CreateSectionModal } from '../components/modals/CreateSectionModal';
import { useAuth } from '../lib/AuthContext';
import { fetchDashboard } from '../lib/dashboard';
import { Users, GraduationCap, School, UserPlus, PlusCircle } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
});

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Axis top that is a round number and divides cleanly into five gridlines. */
function niceMax(rawMax) {
  const target = Math.max(1, rawMax);
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
  const step = steps.find((s) => s * 5 >= target) ?? Math.ceil(target / 5);
  return step * 5;
}

const GRADE_COLOURS = ['#1a5276', '#2980b9', '#5dade2', '#85c1e9', '#aed6f1', '#d6eaf8'];
const DONUT_R = 38;
const DONUT_C = 2 * Math.PI * DONUT_R;

function StatCard({ label, value, sub, Icon }) {
  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">{label}</p>
          <h3 className="text-[32px] font-bold text-[#1a5276] leading-none mb-2">{value}</h3>
          <p className="text-[10px] text-gray-500">{sub}</p>
        </div>
        <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center">
          <Icon className="w-5 h-5 text-[#1a5276]" />
        </div>
      </div>
    </div>
  );
}

export function SchoolDashboard() {
  const navigate = useNavigate();
  const { profile, activeSchoolId } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addClassOpen, setAddClassOpen] = useState(false);

  const load = useCallback(() => {
    if (!activeSchoolId) { setData(null); setLoading(false); return; }
    setLoading(true);
    fetchDashboard(activeSchoolId)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e?.message || 'Could not load this school.'))
      .finally(() => setLoading(false));
  }, [activeSchoolId]);

  useEffect(load, [load]);

  const school = data?.school;
  const displayName = profile?.full_name?.trim() || profile?.email?.split('@')[0] || 'there';

  const byYear = data?.byYear ?? [];
  const byGrade = data?.byGrade ?? [];
  const yearMax = niceMax(Math.max(0, ...byYear.map((y) => y.count)));
  const gradeTotal = byGrade.reduce((n, g) => n + g.count, 0);

  // Donut offsets accumulate, so each segment starts where the last ended.
  let donutOffset = 0;
  const donutSegments = byGrade.map((g, i) => {
    const len = gradeTotal > 0 ? (g.count / gradeTotal) * DONUT_C : 0;
    const seg = { ...g, len, offset: -donutOffset, colour: GRADE_COLOURS[i % GRADE_COLOURS.length] };
    donutOffset += len;
    return seg;
  });

  const newStudents = data?.addedThisWeek.students ?? 0;
  const newTeachers = data?.addedThisWeek.teachers ?? 0;
  const inactive = data?.inactiveTeachers ?? 0;

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto">
      <Header title="School Dashboard" subtitle={dateStr} />

      <div className="px-4 pt-5 pb-10">
        {/* Greeting */}
        <div className="mb-6">
          <h2 className="text-[18px] font-bold text-gray-900">
            {greeting()}, {displayName} 👋
          </h2>
          <p className="text-[12px] text-gray-500 mt-0.5">
            Here&apos;s what&apos;s happening at {school?.name || 'your school'} today.
          </p>
        </div>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && !school && (
          <div className="rounded-[16px] border border-gray-200 bg-white px-4 py-6 text-center">
            <p className="text-[13px] font-bold text-gray-800 mb-1">No school linked</p>
            <p className="text-[11.5px] text-gray-500 leading-relaxed">
              This account is not attached to a school yet.
            </p>
          </div>
        )}

        {!loading && !error && school && (
          <>
            {/* Stat Cards */}
            <div className="flex flex-col gap-3 mb-6">
              <StatCard
                label="Total Students"
                value={(school.active_students ?? 0).toLocaleString('en-GB')}
                Icon={Users}
                sub={
                  newStudents > 0 ? (
                    <>
                      <span className="text-[#27ae60] font-bold">+{newStudents}</span> added this week
                    </>
                  ) : (
                    'No new students this week'
                  )
                }
              />

              <StatCard
                label="Teachers"
                value={(school.active_teachers ?? 0).toLocaleString('en-GB')}
                Icon={GraduationCap}
                sub={
                  <>
                    {inactive} inactive
                    {newTeachers > 0 && (
                      <>
                        {' · '}
                        <span className="text-[#27ae60] font-bold">+{newTeachers}</span> this week
                      </>
                    )}
                  </>
                }
              />

              <StatCard
                label="Active Classes"
                value={(school.class_sections ?? 0).toLocaleString('en-GB')}
                Icon={School}
                sub={`${byGrade.length} Grade${byGrade.length === 1 ? '' : 's'} • ${school.class_sections ?? 0} Section${(school.class_sections ?? 0) === 1 ? '' : 's'}`}
              />
            </div>

            {/* Enrollment Growth */}
            <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
              <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Enrollment Growth</h3>
              <p className="text-[10px] text-gray-400 mb-6">
                {byYear.length === 0
                  ? 'No enrolments recorded'
                  : byYear.length === 1
                    ? byYear[0].label
                    : `${byYear[0].label} – ${byYear[byYear.length - 1].label}`}
              </p>

              {byYear.length === 0 ? (
                <p className="text-[11px] text-gray-400 py-6 text-center">
                  Enrolments appear here once students are imported.
                </p>
              ) : (
                <div className="relative">
                  {/* Y-axis labels */}
                  <div className="absolute left-0 top-0 h-[140px] flex flex-col justify-between text-[8px] text-gray-400 font-medium pr-2">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i}>{(yearMax - i * (yearMax / 5)).toLocaleString('en-GB')}</span>
                    ))}
                  </div>

                  {/* Chart area */}
                  <div className="ml-8">
                    <div className="relative h-[140px] border-b border-gray-100">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div key={i} className="absolute w-full h-px bg-gray-100" style={{ top: `${i * 25}%` }} />
                      ))}

                      <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2 px-2">
                        {byYear.map((y, i) => (
                          <div key={y.label} className="flex-1 flex flex-col items-center">
                            <div
                              className="w-full rounded-t-md transition-all"
                              style={{
                                height: `${(y.count / yearMax) * 100}%`,
                                backgroundColor: i % 2 === 0 ? '#2980b9' : '#1a5276',
                                minHeight: '8px',
                              }}
                              title={`${y.label}: ${y.count}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* X-axis labels */}
                    <div className="flex justify-between px-2 mt-2">
                      {byYear.map((y) => (
                        <span key={y.label} className="text-[8px] text-gray-400 font-medium flex-1 text-center">
                          {y.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {byYear.length > 0 && byYear.length < 2 && (
                <p className="text-[10px] text-gray-400 mt-4 leading-relaxed">
                  Growth trends appear as more academic years are added.
                </p>
              )}
            </div>

            {/* Students by Grade */}
            <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
              <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Students by Grade</h3>
              <p className="text-[10px] text-gray-400 mb-6">
                {byGrade.length === 0
                  ? 'No active students'
                  : `Distribution across ${byGrade.length} grade${byGrade.length === 1 ? '' : 's'}`}
              </p>

              {byGrade.length === 0 ? (
                <p className="text-[11px] text-gray-400 py-6 text-center">
                  Grades appear here once students are imported.
                </p>
              ) : (
                <>
                  <div className="flex justify-center mb-4">
                    <div className="relative size-[150px]">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r={DONUT_R} fill="none" stroke="#f3f4f6" strokeWidth="14" />
                        {donutSegments.map((seg) => (
                          <circle
                            key={seg.label}
                            cx="50" cy="50" r={DONUT_R}
                            fill="none"
                            stroke={seg.colour}
                            strokeWidth="14"
                            strokeDasharray={`${seg.len} ${DONUT_C - seg.len}`}
                            strokeDashoffset={seg.offset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 grid place-items-center">
                        <div className="text-center">
                          <p className="text-[20px] font-bold text-[#1a5276] leading-none">{gradeTotal}</p>
                          <p className="text-[8px] text-gray-400 font-medium mt-0.5">students</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                    {donutSegments.map((seg) => (
                      <div key={seg.label} className="flex items-center gap-1.5">
                        <div className="size-2 rounded-full" style={{ backgroundColor: seg.colour }} />
                        <span className="text-[9px] text-gray-500 font-medium">
                          Grade {seg.label} ({seg.count})
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Quick Actions */}
            <div className="mb-4">
              <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Quick Actions</h3>
              <p className="text-[10px] text-gray-400 mb-4">Frequently used administrative tasks</p>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => navigate('/teachers/import')}
                  className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 flex items-center gap-4 hover:border-[#2980b9]/30 transition-colors text-left"
                >
                  <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                    <UserPlus className="w-5 h-5 text-[#1a5276]" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-gray-900">Add Teacher</p>
                    <p className="text-[10px] text-gray-500">Register new staff</p>
                  </div>
                </button>

                <button
                  onClick={() => setAddClassOpen(true)}
                  className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 flex items-center gap-4 hover:border-[#2980b9]/30 transition-colors text-left"
                >
                  <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                    <PlusCircle className="w-5 h-5 text-[#1a5276]" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-gray-900">Add Class</p>
                    <p className="text-[10px] text-gray-500">Create new section</p>
                  </div>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <CreateSectionModal
        isOpen={addClassOpen}
        onClose={() => setAddClassOpen(false)}
        schoolId={activeSchoolId}
        school={school}
        sections={byGrade.map((g) => ({ class_name: g.label }))}
        onCreated={load}
      />
    </div>
  );
}
