import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { School, Users, DoorOpen, Plus } from 'lucide-react';
import { AddSectionModal } from '../components/modals/AddSectionModal';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const GRADE_DATA = {
  8: {
    level: 'Secondary',
    sections: [
      {
        letter: 'A',
        teacher: null,
        room: 'B-201',
        students: 32,
        capacity: 40,
        status: 'no-teacher',
      },
      {
        letter: 'B',
        teacher: 'Arjun Kapoor',
        room: 'B-202',
        students: 30,
        capacity: 40,
        status: 'active',
      },
    ],
  },
  9: {
    level: 'Secondary',
    sections: [
      { letter: 'A', teacher: 'Meena Sharma', room: 'C-101', students: 34, capacity: 40, status: 'active' },
    ],
  },
  10: {
    level: 'Secondary',
    sections: [
      { letter: 'A', teacher: 'Priya Singh', room: 'C-201', students: 38, capacity: 40, status: 'active' },
    ],
  },
  11: {
    level: 'Senior Secondary',
    sections: [
      { letter: 'A', teacher: null, room: 'D-101', students: 28, capacity: 40, status: 'no-teacher' },
    ],
  },
  12: {
    level: 'Senior Secondary',
    sections: [
      { letter: 'A', teacher: 'Ravi Kumar', room: 'D-201', students: 26, capacity: 40, status: 'active' },
    ],
  },
};

export function GradeSections({ onMenuClick }) {
  const { gradeId } = useParams();
  const navigate = useNavigate();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  const grade = GRADE_DATA[gradeId] || GRADE_DATA[8];
  const gradeNum = gradeId || '8';

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative">
      <Header title="Class Dashboard" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-4 pb-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-4">
          <button onClick={() => navigate('/classes')} className="text-[10px] text-gray-400 hover:text-[#2980b9] transition-colors">
            Class Dashboard
          </button>
          <span className="text-[10px] text-gray-300">›</span>
          <span className="text-[10px] font-bold text-[#1a5276]">Grade {gradeNum}</span>
        </div>

        {/* Title */}
        <h2 className="text-[20px] font-bold text-gray-900 mb-1">Grade {gradeNum} — Sections</h2>
        <p className="text-[11px] text-gray-500 mb-5">Manage sections, teachers, and student capacity for Grade {gradeNum}.</p>

        {/* Add Section Button */}
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 text-[12px] font-bold text-white bg-[#0e3a56] hover:bg-[#1a5276] rounded-xl px-4 py-2.5 mb-6 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Section
        </button>

        {/* Section Cards */}
        <div className="flex flex-col gap-4">
          {grade.sections.map((section) => {
            const pct = Math.round((section.students / section.capacity) * 100);
            const isActive = section.status === 'active';
            
            return (
              <div key={section.letter} className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
                {/* Blue header */}
                <div className="bg-gradient-to-r from-[#1a5276] to-[#2980b9] px-4 py-4 relative overflow-hidden flex items-center justify-between">
                  {/* Decorative background shape */}
                  <div className="absolute top-0 right-10 w-40 h-40 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
                  
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="size-[42px] rounded-xl bg-white/20 grid place-items-center text-white text-[20px] font-bold shadow-sm border border-white/10">
                      {section.letter}
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-white leading-tight">Section {section.letter}</h3>
                      <p className="text-[10px] text-blue-200">Grade {gradeNum} · {grade.level}</p>
                    </div>
                  </div>
                  <span className={`relative z-10 text-[9px] font-bold px-3 py-1.5 rounded-full border border-white/10 ${
                    isActive 
                      ? 'bg-white/20 text-white' 
                      : 'bg-white/20 text-white'
                  }`}>
                    {isActive ? 'Active' : 'No Teacher'}
                  </span>
                </div>

                {/* Body */}
                <div className="p-4 bg-white">
                  {/* Teacher row box */}
                  <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-3 mb-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="size-[36px] rounded-full bg-gray-100 grid place-items-center overflow-hidden border border-gray-200">
                        {section.teacher ? (
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${section.teacher}&backgroundColor=e8f4fc`} className="w-full h-full object-cover" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="w-4 h-4 text-gray-400" fill="currentColor">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Class Teacher</p>
                        <p className="text-[12px] font-bold text-gray-900 leading-none mt-1">
                          {section.teacher || 'Not assigned'}
                        </p>
                      </div>
                    </div>
                    <button className="text-[10px] font-bold text-[#1a5276] bg-[#f0f4f8] hover:bg-[#e8ecf1] px-3 py-1.5 rounded-lg transition-colors border border-gray-200/50">
                      {section.teacher ? 'View' : 'Assign'}
                    </button>
                  </div>

                  {/* Stats boxes row */}
                  <div className="flex gap-3 mb-4">
                    <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                      <div>
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Room</p>
                        <p className="text-[14px] font-bold text-[#1a5276] leading-none">{section.room}</p>
                      </div>
                      <DoorOpen className="w-4 h-4 text-[#1a5276]" />
                    </div>
                    <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex items-start justify-between">
                      <div>
                        <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-2">Students</p>
                        <p className="text-[14px] font-bold text-[#1a5276] leading-none">{section.students}</p>
                      </div>
                      <Users className="w-4 h-4 text-[#1a5276]" />
                    </div>
                  </div>

                  {/* Capacity bar */}
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[10px] text-gray-500">Capacity</p>
                    <p className="text-[10px] font-bold text-[#1a5276]">{section.students} / {section.capacity}</p>
                  </div>
                  <div className="h-[5px] bg-gray-100 rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-gradient-to-r from-[#1a5276] to-[#2980b9] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* View students link */}
                  <button 
                    onClick={() => navigate(`/classes/${gradeNum}/${section.letter}`)}
                    className="w-full py-2.5 bg-[#f0f4f8] hover:bg-[#e8ecf1] rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-gray-200/50"
                  >
                    <span className="text-[12px] font-bold text-[#1a5276]">View students →</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal */}
      <AddSectionModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        gradeNum={gradeNum}
        gradeLevel={grade.level}
      />
    </div>
  );
}
