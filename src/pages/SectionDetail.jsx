import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { AddStudentsModal } from '../components/modals/AddStudentsModal';
import { FilterStudentsModal } from '../components/modals/FilterStudentsModal';
import { Edit2, Users, DoorOpen, Star, Calendar, Zap, AlertTriangle, Filter, Plus, ChevronLeft, ChevronRight } from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const STUDENTS = [
  { id: 1, name: 'Aarav Sharma', roll: '01', status: 'Active', attendance: 95, score: 85, avatar: 'A' },
  { id: 2, name: 'Diya Patel', roll: '02', status: 'Active', attendance: 88, score: 78, avatar: 'D' },
  { id: 3, name: 'Ishaan Gupta', roll: '03', status: 'Active', attendance: 92, score: 82, avatar: 'I' },
  { id: 4, name: 'Ananya Singh', roll: '04', status: 'Active', attendance: 85, score: 76, avatar: 'A' },
  { id: 5, name: 'Vihaan Reddy', roll: '05', status: 'Active', attendance: 90, score: 80, avatar: 'V' },
  { id: 6, name: 'Saanvi Iyer', roll: '06', status: 'Active', attendance: 94, score: 88, avatar: 'S' },
  { id: 7, name: 'Reyansh Kumar', roll: '07', status: 'At Risk', attendance: 78, score: 65, avatar: 'R' },
  { id: 8, name: 'Aadhya Nair', roll: '08', status: 'Active', attendance: 91, score: 84, avatar: 'A' },
];

export function SectionDetail({ onMenuClick }) {
  const { gradeId, sectionId } = useParams();
  const navigate = useNavigate();
  const [isAddStudentsModalOpen, setIsAddStudentsModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filterConfig, setFilterConfig] = useState({ status: 'All', sortBy: 'name' });

  // Apply filters and sorting
  const filteredStudents = STUDENTS.filter(s => {
    if (filterConfig.status !== 'All' && s.status !== filterConfig.status) return false;
    return true;
  }).sort((a, b) => {
    if (filterConfig.sortBy === 'name') return a.name.localeCompare(b.name);
    if (filterConfig.sortBy === 'roll') return a.roll.localeCompare(b.roll);
    if (filterConfig.sortBy === 'score_desc') return b.score - a.score;
    if (filterConfig.sortBy === 'attendance_desc') return b.attendance - a.attendance;
    return 0;
  });

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Class Dashboard" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-4">
          <button onClick={() => navigate('/classes')} className="text-[10px] text-gray-400 hover:text-[#2980b9] transition-colors">
            Class Dashboard
          </button>
          <span className="text-[10px] text-gray-300">›</span>
          <button onClick={() => navigate(`/classes/${gradeId}`)} className="text-[10px] text-gray-400 hover:text-[#2980b9] transition-colors">
            Grade {gradeId}
          </button>
          <span className="text-[10px] text-gray-300">›</span>
          <span className="text-[10px] font-bold text-[#1a5276]">Section {sectionId}</span>
        </div>

        {/* Hero Card */}
        <div className="bg-gradient-to-br from-[#1a5276] via-[#2980b9] to-[#1a5276] rounded-[16px] p-5 shadow-lg mb-4 relative overflow-hidden">
          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex justify-between items-start mb-6 relative z-10">
            <div className="flex items-center gap-3">
              <div className="size-[42px] rounded-xl bg-white/20 grid place-items-center text-white text-[18px] font-bold shadow-sm">
                {gradeId}{sectionId}
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-white leading-tight">Grade {gradeId} — Section {sectionId}</h2>
                <p className="text-[10px] text-blue-100 mt-0.5">Secondary Level · AY 2026–27</p>
              </div>
            </div>
            <button className="size-8 rounded-lg bg-white/20 hover:bg-white/30 grid place-items-center transition-colors">
              <Edit2 className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5 relative z-10">
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
              <div>
                <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Class Teacher</p>
                <p className="text-[12px] font-bold text-white">Not assigned</p>
              </div>
              <Users className="w-4 h-4 text-blue-200" />
            </div>
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
              <div>
                <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Room</p>
                <p className="text-[12px] font-bold text-white">B-201</p>
              </div>
              <DoorOpen className="w-4 h-4 text-blue-200" />
            </div>
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
              <div>
                <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Students</p>
                <p className="text-[12px] font-bold text-white">32</p>
              </div>
              <Users className="w-4 h-4 text-blue-200" />
            </div>
            <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
              <div>
                <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Empty Seats</p>
                <p className="text-[12px] font-bold text-white">8</p>
              </div>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-blue-200 fill-current">
                <path d="M4 18v3h3v-3h10v3h3v-6H4v3zm15-8h3v3h-3v-3zM2 10h3v3H2v-3zm15 3H7V5c0-1.1.9-2 2-2h6c1.1 0 2 .9 2 2v8z"/>
              </svg>
            </div>
          </div>

          <div className="relative z-10">
            <div className="flex justify-between items-end mb-1.5">
              <p className="text-[9px] font-medium text-blue-100 flex items-center gap-1.5">
                <Calendar className="w-3 h-3" /> Overall Attendance
              </p>
              <p className="text-[12px] font-bold text-white">90%</p>
            </div>
            <div className="h-[4px] bg-black/20 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full" style={{ width: '90%' }} />
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Avg Score</p>
              <div className="size-7 rounded-lg bg-[#1a5276] grid place-items-center">
                <Star className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">80</h3>
              <span className="text-[14px] font-bold text-[#1a5276] mb-1">%</span>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-[9px] text-gray-400">Class average</p>
              <span className="text-[9px] font-bold text-[#27ae60]">↑4.2%</span>
            </div>
            <div className="h-[3px] bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#1a5276] rounded-full" style={{ width: '80%' }} />
            </div>
          </div>

          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Attendance</p>
              <div className="size-7 rounded-lg bg-[#1a5276] grid place-items-center">
                <Calendar className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">90</h3>
              <span className="text-[14px] font-bold text-[#1a5276] mb-1">%</span>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-[9px] text-gray-400">This month</p>
              <span className="text-[9px] font-bold text-[#27ae60]">↑1.8%</span>
            </div>
            <div className="h-[3px] bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#1a5276] rounded-full" style={{ width: '90%' }} />
            </div>
          </div>

          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Active</p>
              <div className="size-7 rounded-lg bg-[#2980b9] grid place-items-center">
                <Zap className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">6</h3>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-[9px] text-gray-400">Engaged students</p>
              <span className="text-[9px] font-bold text-gray-500">of 8</span>
            </div>
            <div className="h-[3px] bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#2980b9] rounded-full" style={{ width: '75%' }} />
            </div>
          </div>

          <div className="bg-[#fef0f0] rounded-[16px] p-4 shadow-sm border border-red-100">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-red-400 uppercase tracking-wider">At Risk</p>
              <div className="size-7 rounded-lg bg-[#e74c3c] grid place-items-center shadow-sm">
                <AlertTriangle className="w-3.5 h-3.5 text-white" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className="text-[28px] font-bold text-[#e74c3c] leading-none">1</h3>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-[9px] text-red-400 font-medium">Needs attention</p>
              <span className="text-[9px] font-bold text-[#e74c3c] flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-[#e74c3c]" /> Action
              </span>
            </div>
            <div className="h-[3px] bg-red-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#e74c3c] rounded-full" style={{ width: '15%' }} />
            </div>
          </div>
        </div>

        {/* Student List Section */}
        <div className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
          <div className="px-4 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-bold text-gray-900">Student List</h3>
              <p className="text-[10px] text-gray-500">{filteredStudents.length} students enrolled in this section</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsFilterModalOpen(true)}
                className={`size-8 rounded-lg border grid place-items-center transition-colors ${
                  filterConfig.status !== 'All' || filterConfig.sortBy !== 'name'
                    ? 'border-[#2980b9] bg-blue-50/50'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Filter className={`w-3.5 h-3.5 ${
                  filterConfig.status !== 'All' || filterConfig.sortBy !== 'name'
                    ? 'text-[#2980b9]'
                    : 'text-gray-600'
                }`} />
              </button>
              <button 
                onClick={() => setIsAddStudentsModalOpen(true)}
                className="size-8 rounded-lg bg-[#1a5276] hover:bg-[#0e3a56] grid place-items-center transition-colors"
              >
                <Plus className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>

          <div className="flex flex-col">
            {filteredStudents.map((student) => {
              const isAtRisk = student.status === 'At Risk';
              
              return (
                <div 
                  key={student.id} 
                  onClick={() => navigate(`/classes/${gradeId}/${sectionId}/student/${student.id}`)}
                  className={`px-4 py-4 border-b border-gray-100 last:border-b-0 relative hover:bg-gray-50 transition-colors cursor-pointer ${
                    isAtRisk ? 'bg-red-50/20' : ''
                  }`}
                >
                  {isAtRisk && (
                    <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#e74c3c]" />
                  )}
                  
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="size-[36px] rounded-full bg-gray-200 overflow-hidden grid place-items-center">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${student.avatar}&backgroundColor=e8f4fc`} alt={student.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <h4 className="text-[13px] font-bold text-gray-900 leading-tight">{student.name}</h4>
                        <p className="text-[10px] text-gray-500 mt-0.5">Roll No: {student.roll}</p>
                      </div>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-1 rounded-full flex items-center gap-1 ${
                      isAtRisk ? 'text-[#e74c3c] bg-red-100' : 'text-[#27ae60] bg-[#27ae60]/10'
                    }`}>
                      <span className={`size-[5px] rounded-full ${isAtRisk ? 'bg-[#e74c3c]' : 'bg-[#27ae60]'}`} />
                      {student.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className={`rounded-xl p-2.5 ${isAtRisk ? 'bg-red-50' : 'bg-gray-50'}`}>
                      <p className={`text-[8px] font-bold uppercase tracking-wider mb-0.5 ${isAtRisk ? 'text-red-400' : 'text-gray-400'}`}>
                        Attendance
                      </p>
                      <p className={`text-[14px] font-bold ${isAtRisk ? 'text-[#e74c3c]' : 'text-[#1a5276]'}`}>
                        {student.attendance}%
                      </p>
                    </div>
                    <div className={`rounded-xl p-2.5 ${isAtRisk ? 'bg-red-50' : 'bg-gray-50'}`}>
                      <p className={`text-[8px] font-bold uppercase tracking-wider mb-0.5 ${isAtRisk ? 'text-red-400' : 'text-gray-400'}`}>
                        Avg Score
                      </p>
                      <p className={`text-[14px] font-bold ${isAtRisk ? 'text-[#e74c3c]' : 'text-[#1a5276]'}`}>
                        {student.score}%
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredStudents.length === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-[13px] text-gray-500 font-medium mb-1">No students found</p>
                <p className="text-[10px] text-gray-400">Try adjusting your filters</p>
              </div>
            )}
          </div>

          {/* Footer Pagination */}
          <div className="px-4 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
            <p className="text-[10px] text-gray-500 font-medium">Showing {filteredStudents.length} of {STUDENTS.length} students</p>
            <div className="flex items-center gap-1">
              <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors">
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button className="size-6 rounded bg-[#1a5276] text-white text-[10px] font-bold grid place-items-center">
                1
              </button>
              <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors disabled:opacity-50" disabled>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <AddStudentsModal 
        isOpen={isAddStudentsModalOpen} 
        onClose={() => setIsAddStudentsModalOpen(false)} 
      />

      <FilterStudentsModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(config) => setFilterConfig(config)}
      />
    </div>
  );
}
