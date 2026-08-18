import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { School, Users, Layers } from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const GRADES = [
  { id: 8,  level: 'Secondary Level',       sections: 2, students: 62, capacity: 80 },
  { id: 9,  level: 'Secondary Level',       sections: 1, students: 34, capacity: 40 },
  { id: 10, level: 'Secondary Level',       sections: 1, students: 38, capacity: 40 },
  { id: 11, level: 'Senior Secondary',      sections: 1, students: 28, capacity: 40 },
  { id: 12, level: 'Senior Secondary',      sections: 1, students: 26, capacity: 40 },
];

export function ClassDashboard({ onMenuClick }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto">
      <Header title="Class Dashboard" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-5 pb-10">
        {/* Title */}
        <h2 className="text-[20px] font-bold text-gray-900 mb-1">Select a Grade</h2>
        <p className="text-[11px] text-gray-500 mb-6">Choose a grade level to view its classes, sections, and student details.</p>

        {/* Grade Cards */}
        <div className="flex flex-col gap-4">
          {GRADES.map((grade) => {
            const pct = Math.round((grade.students / grade.capacity) * 100);
            return (
              <div key={grade.id} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
                {/* Blue header strip */}
                <div className="bg-gradient-to-r from-[#1a5276] to-[#2980b9] px-4 py-4 relative overflow-hidden flex items-center justify-between">
                  {/* Decorative background shape */}
                  <div className="absolute top-0 right-10 w-40 h-40 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
                  
                  <div className="flex items-center gap-3 relative z-10">
                    <span className="text-[32px] font-bold text-white leading-none">{grade.id}</span>
                    <div>
                      <h3 className="text-[15px] font-bold text-white leading-tight">Grade {grade.id}</h3>
                      <p className="text-[10px] text-blue-200">{grade.level}</p>
                    </div>
                  </div>
                  <div className="size-9 rounded-lg bg-white/20 hover:bg-white/30 transition-colors grid place-items-center relative z-10 shadow-sm border border-white/10">
                    <School className="w-5 h-5 text-white" />
                  </div>
                </div>

                {/* Body */}
                <div className="p-4">
                  {/* Stats boxes row */}
                  <div className="flex gap-3 mb-4">
                    <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                      <div>
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sections</p>
                        <p className="text-[20px] font-bold text-[#1a5276] leading-none">{grade.sections}</p>
                      </div>
                      <Layers className="w-4 h-4 text-[#1a5276]" />
                    </div>
                    <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                      <div>
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Students</p>
                        <p className="text-[20px] font-bold text-[#1a5276] leading-none">{grade.students}</p>
                      </div>
                      <Users className="w-4 h-4 text-[#1a5276]" />
                    </div>
                  </div>

                  {/* Capacity bar */}
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[10px] text-gray-500">Capacity</p>
                    <p className="text-[10px] font-bold text-[#1a5276]">{grade.students} / {grade.capacity}</p>
                  </div>
                  <div className="h-[5px] bg-gray-100 rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-gradient-to-r from-[#1a5276] to-[#2980b9] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* View details button */}
                  <button
                    onClick={() => navigate(`/classes/${grade.id}`)}
                    className="w-full py-2.5 bg-[#f0f4f8] hover:bg-[#e8ecf1] rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-gray-200/50"
                  >
                    <span className="text-[12px] font-bold text-[#1a5276]">View details →</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
