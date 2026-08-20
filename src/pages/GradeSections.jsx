import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate } from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { useAuth } from '../lib/AuthContext';
import { CreateSectionModal } from '../components/modals/CreateSectionModal';
import { Users, CalendarClock, UserCircle2, AlertTriangle, Plus, Upload } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

/** Programme day the class is on today, counting the start date as day 1. */
function programmeDay(startDate) {
  if (!startDate) return null;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const today = new Date();
  const days = Math.floor((today.setHours(0, 0, 0, 0) - start.getTime()) / 86400000);
  return days + 1;
}

export function GradeSections() {
  const { gradeId } = useParams();
  const navigate = useNavigate();
  const { loading, error, data, reload } = useRoster();
  const { activeSchoolId, activeSchool } = useAuth();
  const [addOpen, setAddOpen] = useState(false);

  const sections = (data?.sections ?? []).filter(
    (s) => String(s.class_name ?? '') === String(gradeId)
  );

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative">
      <Header title="Class Dashboard" subtitle={dateStr} />

      <div className="px-4 pt-4 pb-10">
        <Breadcrumb
          items={[
            { label: 'Class Dashboard', onClick: () => navigate('/classes') },
            { label: `Grade ${gradeId}` },
          ]}
        />

        <h2 className="text-[20px] font-bold text-gray-900 mb-1">Grade {gradeId} — Sections</h2>
        <p className="text-[11px] text-gray-500 mb-5">
          Each section&apos;s programme start date decides which day of content its students see.
        </p>

        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 text-[12px] font-bold text-white bg-[#0e3a56] hover:bg-[#1a5276] rounded-xl px-4 py-2.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" strokeWidth={3} />
            Add New Section
          </button>
          {/* Onboarding path: one file spanning every section of the grade.
              Each row names its own section, which must already exist. */}
          <button
            onClick={() => navigate(`/classes/${encodeURIComponent(gradeId)}/import`)}
            className="flex items-center gap-2 text-[12px] font-bold text-[#1a5276] bg-white border border-gray-200 rounded-xl px-4 py-2.5 transition-colors shadow-sm hover:bg-[#e8f4fc]"
          >
            <Upload className="w-4 h-4" />
            Import whole grade
          </button>
        </div>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && sections.length === 0 && (
          <EmptyCard
            title={`No sections in Grade ${gradeId}`}
            body="Either no students are enrolled in this grade, or the grade no longer exists."
          />
        )}

        <div className="flex flex-col gap-4">
          {sections.map((section) => {
            const primary = section.teachers.find((t) => t.is_primary) ?? section.teachers[0] ?? null;
            const day = programmeDay(section.cohort?.programme_start_date);

            return (
              <div key={section.key} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
                <div className="bg-gradient-to-r from-[#1a5276] to-[#2980b9] px-4 py-4 relative overflow-hidden flex items-center justify-between">
                  <div className="absolute top-0 right-10 w-40 h-40 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="size-[42px] rounded-xl bg-white/20 grid place-items-center text-white text-[20px] font-bold shadow-sm border border-white/10">
                      {section.section ?? '—'}
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-white leading-tight">
                        Section {section.section ?? '—'}
                      </h3>
                      <p className="text-[10px] text-blue-200">
                        Grade {section.class_name ?? '—'}
                        {section.cohort?.academic_year ? ` · ${section.cohort.academic_year}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="relative z-10 text-[9px] font-bold px-3 py-1.5 rounded-full border border-white/10 bg-white/20 text-white">
                    {section.students.length} student{section.students.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="p-4 bg-white">
                  {/* Programme start date — the single most consequential field
                      on this screen, so it leads rather than sits in a footer. */}
                  {section.cohort ? (
                    <div className="rounded-xl border border-[#aed6f1] bg-[#e8f4fc] p-3.5 mb-3">
                      <div className="flex items-center gap-2 mb-1.5">
                        <CalendarClock className="w-4 h-4 text-[#1a5276]" />
                        <p className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider">
                          Programme start
                        </p>
                      </div>
                      <p className="text-[15px] font-bold text-[#1a5276] leading-none mb-1">
                        {formatDate(section.cohort.programme_start_date)}
                      </p>
                      <p className="text-[10.5px] text-[#1a5276]/70">
                        {day === null
                          ? 'Start date unreadable'
                          : day < 1
                            ? `Starts in ${1 - day} day${1 - day === 1 ? '' : 's'}`
                            : `Currently on day ${day}`}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#f8c471] bg-[#fef5e7] p-3.5 mb-3 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                      <div>
                        <p className="text-[11.5px] font-bold text-[#8a6116] leading-tight mb-0.5">
                          No programme start date
                        </p>
                        <p className="text-[10.5px] text-[#8a6116]/80 leading-snug">
                          This section has no cohort row, so daily content cannot be resolved for it.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Class teacher */}
                  <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-3 mb-3 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-[36px] rounded-full bg-gray-100 grid place-items-center overflow-hidden border border-gray-200 shrink-0">
                        <UserCircle2 className="w-5 h-5 text-gray-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">
                          Class Teacher
                        </p>
                        <p className="text-[12px] font-bold text-gray-900 leading-none mt-1 truncate">
                          {primary?.full_name || (primary ? 'Unnamed teacher' : 'Not assigned')}
                        </p>
                      </div>
                    </div>
                    {section.teachers.length > 1 && (
                      <span className="text-[10px] font-bold text-gray-400 shrink-0">
                        +{section.teachers.length - 1}
                      </span>
                    )}
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between mb-4">
                    <div>
                      <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Students</p>
                      <p className="text-[14px] font-bold text-[#1a5276] leading-none">{section.students.length}</p>
                    </div>
                    <Users className="w-4 h-4 text-[#1a5276]" />
                  </div>

                  <button
                    onClick={() =>
                      navigate(
                        `/classes/${encodeURIComponent(section.class_name ?? '')}/${encodeURIComponent(section.section ?? '')}`
                      )
                    }
                    disabled={section.students.length === 0}
                    className="w-full py-2.5 bg-[#f0f4f8] hover:bg-[#e8ecf1] rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-gray-200/50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="text-[12px] font-bold text-[#1a5276]">
                      {section.students.length === 0 ? 'No students yet' : 'View students →'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <CreateSectionModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        schoolId={activeSchoolId}
        school={activeSchool}
        sections={data?.sections ?? []}
        fixedGrade={gradeId}
        onCreated={reload}
      />
    </div>
  );
}
