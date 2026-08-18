import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { ChevronLeft, Calendar, Star, Activity, UserCircle, MessageSquare } from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Mock data (in a real app this would be fetched based on studentId)
const STUDENT_DATA = {
  1: { id: 1, name: 'Aarav Sharma', roll: '01', status: 'Active', attendance: 95, score: 85, avatar: 'Aarav', bio: "Consistent performer. Shows great interest in MindLab challenges.", riskReason: null },
  7: { id: 7, name: 'Reyansh Kumar', roll: '07', status: 'At Risk', attendance: 78, score: 65, avatar: 'Reyansh', bio: "Recent drop in attendance. Needs follow-up regarding missed WordJam sessions.", riskReason: "Low attendance (<80%)" },
};

export function StudentProfile({ onMenuClick }) {
  const { gradeId, sectionId, studentId } = useParams();
  const navigate = useNavigate();
  
  const student = STUDENT_DATA[studentId] || { 
    id: studentId, 
    name: 'Student Name', 
    roll: '00', 
    status: 'Active', 
    attendance: 90, 
    score: 80, 
    avatar: 'Student', 
    bio: "Standard profile.", 
    riskReason: null 
  };

  const isAtRisk = student.status === 'At Risk';

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-20">
      <Header title="Student Profile" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      {/* Top Navigation */}
      <div className="px-4 pt-4 pb-2">
        <button 
          onClick={() => navigate(`/classes/${gradeId}/${sectionId}`)} 
          className="flex items-center gap-1.5 text-[12px] font-bold text-[#2980b9] hover:text-[#1a5276] transition-colors bg-white px-3 py-1.5 rounded-lg w-fit shadow-sm border border-gray-100"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Section {sectionId}
        </button>
      </div>

      <div className="px-4 pt-3">
        {/* Profile Card */}
        <div className={`rounded-[16px] p-6 shadow-sm mb-4 relative overflow-hidden ${
          isAtRisk 
            ? 'bg-gradient-to-br from-[#e74c3c] to-[#c0392b]' 
            : 'bg-gradient-to-br from-[#1a5276] to-[#2980b9]'
        }`}>
          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex flex-col items-center relative z-10 text-center">
            <div className="size-[80px] rounded-full bg-white/20 p-1 mb-3">
              <div className="w-full h-full rounded-full overflow-hidden bg-gray-100">
                <img 
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${student.avatar}&backgroundColor=e8f4fc`} 
                  alt={student.name} 
                  className="w-full h-full object-cover" 
                />
              </div>
            </div>
            
            <h2 className="text-[22px] font-bold text-white leading-tight mb-1">{student.name}</h2>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[12px] text-white/80 font-medium">Roll No: {student.roll}</span>
              <span className="w-1 h-1 rounded-full bg-white/30" />
              <span className="text-[12px] text-white/80 font-medium">Grade {gradeId}{sectionId}</span>
            </div>

            <span className={`text-[10px] font-bold px-3 py-1.5 rounded-full border border-white/20 shadow-sm ${
              isAtRisk ? 'bg-white text-[#c0392b]' : 'bg-white/20 text-white'
            }`}>
              {student.status}
            </span>
          </div>
        </div>

        {isAtRisk && student.riskReason && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex gap-3">
            <div className="size-8 rounded-full bg-red-100 grid place-items-center shrink-0">
              <Activity className="w-4 h-4 text-red-500" />
            </div>
            <div>
              <h4 className="text-[12px] font-bold text-red-800 mb-0.5">At Risk Flag</h4>
              <p className="text-[11px] text-red-600 leading-relaxed">{student.riskReason}</p>
            </div>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Attendance</p>
              <div className="size-7 rounded-lg bg-[#f0f4f8] grid place-items-center">
                <Calendar className="w-3.5 h-3.5 text-[#1a5276]" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className={`text-[28px] font-bold leading-none ${student.attendance < 80 ? 'text-[#e74c3c]' : 'text-[#1a5276]'}`}>
                {student.attendance}
              </h3>
              <span className="text-[14px] font-bold text-gray-400 mb-1">%</span>
            </div>
          </div>

          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex justify-between items-start mb-3">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Avg Score</p>
              <div className="size-7 rounded-lg bg-[#f0f4f8] grid place-items-center">
                <Star className="w-3.5 h-3.5 text-[#1a5276]" />
              </div>
            </div>
            <div className="flex items-end gap-1 mb-1">
              <h3 className="text-[28px] font-bold text-[#1a5276] leading-none">{student.score}</h3>
              <span className="text-[14px] font-bold text-gray-400 mb-1">%</span>
            </div>
          </div>
        </div>

        {/* Teacher Notes */}
        <div className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <h3 className="text-[12px] font-bold text-gray-900 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-[#2980b9]" /> Teacher Remarks
            </h3>
            <button className="text-[10px] font-bold text-[#2980b9] hover:underline">Edit</button>
          </div>
          <div className="p-4">
            <p className="text-[12px] text-gray-600 leading-relaxed">
              {student.bio}
            </p>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-[16px] shadow-sm border border-gray-100/50 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
            <h3 className="text-[12px] font-bold text-gray-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#2980b9]" /> Recent Activity
            </h3>
          </div>
          <div className="p-4 flex flex-col gap-4">
            <div className="flex gap-3 relative">
              <div className="absolute left-3 top-6 bottom-0 w-px bg-gray-200" />
              <div className="size-6 rounded-full bg-[#27ae60]/20 text-[#27ae60] grid place-items-center shrink-0 relative z-10">
                <Check className="w-3 h-3" />
              </div>
              <div>
                <p className="text-[12px] font-bold text-gray-900">Completed Weekly Timeline</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Today, 9:30 AM</p>
              </div>
            </div>
            <div className="flex gap-3 relative">
              <div className="size-6 rounded-full bg-[#2980b9]/20 text-[#2980b9] grid place-items-center shrink-0 relative z-10">
                <Star className="w-3 h-3" />
              </div>
              <div>
                <p className="text-[12px] font-bold text-gray-900">Scored 90% in BrainJam</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Yesterday, 2:15 PM</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Check({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}
