import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard } from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { School, Users, Layers, CalendarClock } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
});

export function ClassDashboard() {
  const navigate = useNavigate();
  const { loading, error, data } = useRoster();

  const grades = data?.grades ?? [];
  const missingCohorts = (data?.sections ?? []).filter((s) => !s.cohort).length;

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto">
      <Header title="Class Dashboard" subtitle={dateStr} />

      <div className="px-4 pt-5 pb-10">
        <h2 className="text-[20px] font-bold text-gray-900 mb-1">Select a Grade</h2>
        <p className="text-[11px] text-gray-500 mb-6">
          Sections come from enrolled students and from classes created here — a new
          section appears with no students until an import fills it.
        </p>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && grades.length === 0 && (
          <EmptyCard
            title="No classes yet"
            body="Sections appear here once students are enrolled. Use the bulk importer to add your first roster."
          />
        )}

        {!loading && !error && missingCohorts > 0 && (
          <div className="mb-4 flex items-start gap-2 rounded-[14px] border border-[#f8c471] bg-[#fef5e7] px-3.5 py-2.5">
            <CalendarClock className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
            <p className="text-[11.5px] font-medium text-[#8a6116] leading-snug">
              {missingCohorts} section{missingCohorts === 1 ? ' has' : 's have'} no programme start
              date. Those classes cannot be served daily content until a cohort row exists.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {grades.map((grade) => (
            <div key={String(grade.class_name)} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
              <div className="bg-gradient-to-r from-[#1a5276] to-[#2980b9] px-4 py-4 relative overflow-hidden flex items-center justify-between">
                <div className="absolute top-0 right-10 w-40 h-40 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
                <div className="flex items-center gap-3 relative z-10">
                  <span className="text-[32px] font-bold text-white leading-none">{grade.class_name ?? '—'}</span>
                  <div>
                    <h3 className="text-[15px] font-bold text-white leading-tight">
                      Grade {grade.class_name ?? '—'}
                    </h3>
                    <p className="text-[10px] text-blue-200">
                      {grade.sections.length} section{grade.sections.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="size-9 rounded-lg bg-white/20 grid place-items-center relative z-10 shadow-sm border border-white/10">
                  <School className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="p-4">
                <div className="flex gap-3 mb-4">
                  <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                    <div>
                      <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sections</p>
                      <p className="text-[20px] font-bold text-[#1a5276] leading-none">{grade.sections.length}</p>
                    </div>
                    <Layers className="w-4 h-4 text-[#1a5276]" />
                  </div>
                  <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                    <div>
                      <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Students</p>
                      <p className="text-[20px] font-bold text-[#1a5276] leading-none">{grade.studentCount}</p>
                    </div>
                    <Users className="w-4 h-4 text-[#1a5276]" />
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/classes/${encodeURIComponent(grade.class_name ?? '')}`)}
                  className="w-full py-2.5 bg-[#f0f4f8] hover:bg-[#e8ecf1] rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-gray-200/50"
                >
                  <span className="text-[12px] font-bold text-[#1a5276]">View sections →</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
