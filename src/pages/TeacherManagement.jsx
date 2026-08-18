import { useState } from 'react';
import { Header } from '../components/Header';
import { AddClassModal } from '../components/modals/AddClassModal';
import { AddTeacherModal } from '../components/modals/AddTeacherModal';
import { 
  Users, UserPlus, Building, ArrowRightLeft, Activity, 
  Lightbulb, Bell, FileText, Check, AlertTriangle, 
  ChevronLeft, ChevronRight, Edit2, Zap, Filter, Plus
} from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Mock Data
const MOCK_TEACHERS = [
  { id: 1, name: 'Anita Rao', email: 'anita.rao@oakridge.edu', subject: 'Math/Statistics', class: 'Grade 10 - A', exp: '12 years', status: 'Active', avatar: 'Anita' },
  { id: 2, name: 'Sneha Iyer', email: 'sneha.iyer@oakridge.edu', subject: 'English/Literature', class: 'Grade 9 - A', exp: '8 years', status: 'On Leave', avatar: 'Sneha' },
  { id: 3, name: 'Arjun Kapoor', email: 'arjun.kapoor@oakridge.edu', subject: 'Mathematics', class: 'Grade 8 - B', exp: '6 years', status: 'Active', avatar: 'Arjun' },
  { id: 4, name: 'Priya Mehta', email: 'priya.mehta@oakridge.edu', subject: 'Science/Biology', class: 'Grade 9 - A', exp: '10 years', status: 'Active', avatar: 'Priya' },
  { id: 5, name: 'Rahul Verma', email: 'rahul.verma@oakridge.edu', subject: 'English', class: 'Grade 10 - A', exp: '5 years', status: 'Active', avatar: 'Rahul' },
  { id: 6, name: 'Neha Sharma', email: 'neha.sharma@oakridge.edu', subject: 'Social Studies', class: 'Grade 11 - A', exp: '7 years', status: 'Active', avatar: 'Neha' },
  { id: 7, name: 'Vikram Rao', email: 'vikram.rao@oakridge.edu', subject: 'Physics', class: 'Grade 12 - A', exp: '15 years', status: 'Active', avatar: 'Vikram' },
  { id: 8, name: 'Kavita Raman', email: 'kavita.raman@oakridge.edu', subject: 'Chemistry', class: 'Unassigned', exp: '3 years', status: 'Active', avatar: 'Kavita' },
];

const MOCK_MAPPINGS = [
  { id: '8A', grade: 'Grade 8 - A', level: 'Secondary', teacher: null, teacherSub: '', avatar: '', students: '32 students', status: 'Vacant' },
  { id: '8B', grade: 'Grade 8 - B', level: 'Secondary', teacher: 'Arjun Kapoor', teacherSub: 'Mathematics', avatar: 'Arjun', students: '30', status: 'Active' },
  { id: '9A', grade: 'Grade 9 - A', level: 'Secondary', teacher: 'Priya Mehta', teacherSub: 'Science', avatar: 'Priya', students: '34', status: 'Active' },
  { id: '10A', grade: 'Grade 10 - A', level: 'Secondary', teacher: 'Rahul Verma', teacherSub: 'English', avatar: 'Rahul', students: '38', status: 'Active' },
  { id: '11A', grade: 'Grade 11 - A', level: 'Sr. Secondary', teacher: 'Neha Sharma', teacherSub: 'Social Studies', avatar: 'Neha', students: '28', status: 'Active' },
  { id: '12A', grade: 'Grade 12 - A', level: 'Sr. Secondary', teacher: 'Vikram Rao', teacherSub: 'Physics', avatar: 'Vikram', students: '26', status: 'Active' },
];

export function TeacherManagement({ onMenuClick }) {
  const [activeTab, setActiveTab] = useState('Section Mapping');
  const [isAddClassOpen, setIsAddClassOpen] = useState(false);
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Teacher & Class Management" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-3">
          <span className="text-[10px] text-gray-400">Operations</span>
          <span className="text-[10px] text-gray-300">›</span>
          <span className="text-[10px] font-bold text-[#1a5276]">Teachers & Classes</span>
        </div>

        {/* Title & Actions Row */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Faculty & Sections</h2>
            <p className="text-[11px] text-gray-500 mt-1 max-w-[180px] leading-relaxed">
              Overview of teaching staff and class-teacher assignments.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button 
              onClick={() => setIsAddClassOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Class
            </button>
            <button 
              onClick={() => setIsAddTeacherOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-lg text-[11px] font-bold transition-colors shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" /> Teacher
            </button>
          </div>
        </div>

        {/* Dynamic Stats Cards Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {/* TOTAL Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Total</p>
                <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">8</h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#1a5276] grid place-items-center shadow-sm">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#27ae60] bg-[#eafaf1] px-1.5 py-0.5 rounded">↑2.1%</span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Teachers</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#1a5276] rounded-full w-full" />
              </div>
            </div>
          </div>

          {/* ACTIVE Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#e8f4fc] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Active</p>
                <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">6</h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#2980b9] grid place-items-center shadow-sm">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] text-gray-500 font-medium">of 8</span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Teaching now</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden flex">
                <div className="h-full bg-[#2980b9] rounded-full w-[75%]" />
              </div>
            </div>
          </div>

          {/* VACANT Card */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-red-100 relative overflow-hidden flex flex-col justify-between min-h-[110px]">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#fdedec] rounded-full blur-[2px]" />
            <div className="relative z-10 flex justify-between items-start mb-2">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Vacant</p>
                <h3 className="text-[28px] font-bold text-[#e74c3c] leading-none">1</h3>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="size-8 rounded-xl bg-[#e74c3c] grid place-items-center shadow-sm">
                  <AlertTriangle className="w-4 h-4 text-white" />
                </div>
                <span className="text-[9px] font-bold text-[#e74c3c] flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-[#e74c3c]" /> 1
                </span>
              </div>
            </div>
            <div className="relative z-10">
              <p className="text-[9px] text-gray-400 mb-2">Needs teacher</p>
              <div className="h-1 bg-gray-100 rounded-full w-full overflow-hidden">
                <div className="h-full bg-[#e74c3c] rounded-full w-[15%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs - Pill Style */}
        <div className="flex items-center gap-1 mb-5">
          {['Teachers', 'Classes', 'Section Mapping'].map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2 text-[11px] font-bold rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isActive 
                    ? 'bg-white text-gray-900 shadow-sm border border-gray-200' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {tab === 'Teachers' && <UserPlus className="w-3.5 h-3.5" />}
                {tab === 'Classes' && <Building className="w-3.5 h-3.5" />}
                {tab === 'Section Mapping' && <ArrowRightLeft className="w-3.5 h-3.5" />}
                {tab}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT: Section Mapping */}
        {activeTab === 'Section Mapping' && (
          <div className="bg-white rounded-[16px] shadow-sm border border-gray-200 overflow-hidden mb-6">
            <div className="px-4 py-4 border-b border-gray-100">
              <h3 className="text-[14px] font-bold text-[#1a2b3c]">Class-Teacher Mapping</h3>
              <p className="text-[10px] text-gray-500 mt-0.5">6 classes across 5 grades</p>
            </div>

            <div className="flex flex-col">
              {MOCK_MAPPINGS.map((mapping, idx) => {
                const isVacant = mapping.status === 'Vacant';
                
                return (
                  <div 
                    key={mapping.id} 
                    className={`p-4 border-b border-gray-100 last:border-b-0 relative hover:bg-gray-50 transition-colors ${
                      isVacant ? 'bg-red-50/10' : ''
                    }`}
                  >
                    {isVacant && (
                      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#e74c3c]" />
                    )}
                    
                    <div className="flex justify-between items-start">
                      {/* Left Column: Building info & Avatar info */}
                      <div className="flex flex-col gap-4">
                        
                        {/* Building Row */}
                        <div className="flex items-center gap-3">
                          <div className={`size-10 rounded-lg grid place-items-center shrink-0 ${isVacant ? 'bg-red-100 text-[#e74c3c]' : 'bg-[#e8f4fc] text-[#1a5276]'}`}>
                            <Building className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-[13px] font-bold text-[#1a2b3c] leading-tight">{mapping.grade}</h4>
                            <p className="text-[10px] text-gray-500 mt-0.5">{mapping.level}</p>
                          </div>
                        </div>

                        {/* Avatar Row / Vacant Pill */}
                        <div className="flex items-center gap-3 pl-1">
                          {mapping.teacher ? (
                            <>
                              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${mapping.avatar}&backgroundColor=f0f4f8`} className="size-8 rounded-full bg-gray-100 object-cover border border-gray-200 shrink-0" />
                              <div>
                                <p className="text-[12px] font-bold text-[#1a2b3c] leading-tight">{mapping.teacher}</p>
                                <p className="text-[10px] text-gray-500 mt-0.5">{mapping.teacherSub}</p>
                              </div>
                            </>
                          ) : (
                            <span className="text-[10px] font-bold text-[#e74c3c] bg-red-100 px-2.5 py-1 rounded-full flex items-center gap-1.5 ml-[2px]">
                              <AlertTriangle className="w-3 h-3" /> Vacant
                            </span>
                          )}
                        </div>

                      </div>

                      {/* Right Column: Edit button & Students */}
                      <div className="flex flex-col items-end gap-5">
                        <button className="px-3 py-1.5 bg-[#f0f4f8] text-[#1a5276] rounded-lg text-[10px] font-bold flex items-center gap-1.5 hover:bg-[#e8ecf1] transition-colors border border-gray-200/50">
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>

                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1a5276]">
                          <Users className="w-3.5 h-3.5" />
                          {mapping.students}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-4 flex items-center justify-between">
              <p className="text-[10px] text-gray-500 font-medium">Showing 6 of 6 classes</p>
              <div className="flex items-center gap-1">
                <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors">
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <button className="size-6 rounded bg-[#0e3a56] text-white text-[10px] font-bold grid place-items-center">
                  1
                </button>
                <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors disabled:opacity-50" disabled>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: Teachers */}
        {activeTab === 'Teachers' && (
          <div className="bg-white rounded-[16px] shadow-sm border border-gray-200 overflow-hidden mb-6">
            <div className="px-4 py-4 border-b border-gray-100">
              <h3 className="text-[14px] font-bold text-gray-900">Teacher List</h3>
              <p className="text-[10px] text-gray-500 mt-0.5">8 faculty members</p>
            </div>

            <div className="flex flex-col">
              {MOCK_TEACHERS.map((teacher) => {
                const isUnassigned = teacher.class === 'Unassigned';
                const isLeave = teacher.status === 'On Leave';
                
                return (
                  <div 
                    key={teacher.id} 
                    className={`p-4 border-b border-gray-100 last:border-b-0 relative hover:bg-gray-50 transition-colors ${
                      isUnassigned ? 'bg-red-50/10' : ''
                    }`}
                  >
                    {isUnassigned && (
                      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#e74c3c]" />
                    )}
                    
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${teacher.avatar}&backgroundColor=f0f4f8`} className="size-10 rounded-full bg-gray-100 object-cover border border-gray-200 shrink-0" />
                        <div>
                          <h4 className="text-[13px] font-bold text-gray-900 leading-tight">{teacher.name}</h4>
                          <p className="text-[10px] text-gray-500 mt-0.5">{teacher.email}</p>
                        </div>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-1 rounded-full flex items-center gap-1 ${
                        isLeave ? 'text-[#f39c12] bg-[#f39c12]/10' : 'text-[#27ae60] bg-[#27ae60]/10'
                      }`}>
                        <span className={`size-[5px] rounded-full ${isLeave ? 'bg-[#f39c12]' : 'bg-[#27ae60]'}`} />
                        {teacher.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div>
                        <p className="text-[8px] font-bold text-[#1a5276] uppercase tracking-wider mb-1">Subject</p>
                        <p className="text-[12px] font-bold text-[#2980b9]">{teacher.subject}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-bold text-[#1a5276] uppercase tracking-wider mb-1">Class</p>
                        <p className={`text-[12px] font-bold ${isUnassigned ? 'text-[#e74c3c]' : 'text-[#2980b9]'}`}>
                          {teacher.class}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mb-1">Experience</p>
                        <p className="text-[11px] font-medium text-gray-700">{teacher.exp}</p>
                      </div>
                      <button className="px-3 py-1.5 bg-[#f0f4f8] text-[#1a5276] rounded-lg text-[10px] font-bold flex items-center gap-1.5 hover:bg-[#e8ecf1] transition-colors border border-gray-200/50">
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="px-4 py-4 flex items-center justify-between">
              <p className="text-[10px] text-gray-500 font-medium">Showing 8 of 8 teachers</p>
              <div className="flex items-center gap-1">
                <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors">
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <button className="size-6 rounded bg-[#0e3a56] text-white text-[10px] font-bold grid place-items-center">
                  1
                </button>
                <button className="size-6 rounded border border-gray-200 grid place-items-center text-gray-400 hover:bg-gray-100 transition-colors disabled:opacity-50" disabled>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: Classes (Placeholder/Simple view if not mapped) */}
        {activeTab === 'Classes' && (
          <div className="bg-white rounded-[16px] shadow-sm border border-gray-200 p-6 text-center mb-6">
            <div className="size-16 rounded-full bg-blue-50 grid place-items-center mx-auto mb-4">
              <Building className="w-8 h-8 text-[#2980b9]" />
            </div>
            <h3 className="text-[16px] font-bold text-gray-900 mb-2">Class Directory</h3>
            <p className="text-[12px] text-gray-500 mb-6">
              View all academic classes and capacities. Go to the Class Dashboard for a grade-level breakdown.
            </p>
            <button className="px-6 py-2.5 bg-[#1a5276] text-white rounded-xl text-[12px] font-bold">
              View Class Dashboard
            </button>
          </div>
        )}

      </div>

      <AddClassModal isOpen={isAddClassOpen} onClose={() => setIsAddClassOpen(false)} />
      <AddTeacherModal isOpen={isAddTeacherOpen} onClose={() => setIsAddTeacherOpen(false)} />
    </div>
  );
}
