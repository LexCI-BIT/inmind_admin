import { Header } from '../components/Header';
import { Users, GraduationCap, School, UserPlus, PlusCircle } from 'lucide-react';

const today = new Date();
const dateStr = today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export function SchoolDashboard({ onMenuClick }) {
  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto">
      <Header title="School Dashboard" subtitle={dateStr} onMenuClick={onMenuClick} />
      
      <div className="px-4 pt-5 pb-10">
        {/* Greeting */}
        <div className="mb-6">
          <h2 className="text-[18px] font-bold text-gray-900">Good morning, Dr. Verma 👋</h2>
          <p className="text-[12px] text-gray-500 mt-0.5">Here's what's happening at your school today.</p>
        </div>

        {/* Stat Cards */}
        <div className="flex flex-col gap-3 mb-6">
          {/* Total Students */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Total Students</p>
                <h3 className="text-[32px] font-bold text-[#1a5276] leading-none mb-2">2,050</h3>
                <p className="text-[10px] text-gray-500">
                  <span className="text-[#27ae60] font-bold">+3.2%</span> vs last week
                </p>
              </div>
              <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center">
                <Users className="w-5 h-5 text-[#1a5276]" />
              </div>
            </div>
          </div>

          {/* Teachers */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Teachers</p>
                <h3 className="text-[32px] font-bold text-[#1a5276] leading-none mb-2">48</h3>
                <p className="text-[10px] text-gray-500">
                  2 on leave · <span className="text-[#27ae60] font-bold">+2.1%</span>
                </p>
              </div>
              <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center">
                <GraduationCap className="w-5 h-5 text-[#1a5276]" />
              </div>
            </div>
          </div>

          {/* Active Classes */}
          <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Active Classes</p>
                <h3 className="text-[32px] font-bold text-[#1a5276] leading-none mb-2">24</h3>
                <p className="text-[10px] text-gray-500">6 Grades • 24 Sections</p>
              </div>
              <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center">
                <School className="w-5 h-5 text-[#1a5276]" />
              </div>
            </div>
          </div>
        </div>

        {/* Enrollment Growth */}
        <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
          <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Enrollment Growth</h3>
          <p className="text-[10px] text-gray-400 mb-6">2019 – 2025</p>
          
          {/* Bar Chart */}
          <div className="relative">
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 h-[140px] flex flex-col justify-between text-[8px] text-gray-400 font-medium pr-2">
              <span>2,500</span>
              <span>2,000</span>
              <span>1,500</span>
              <span>1,000</span>
              <span>500</span>
              <span>0</span>
            </div>
            
            {/* Chart area */}
            <div className="ml-8">
              {/* Grid lines */}
              <div className="relative h-[140px] border-b border-gray-100">
                {[0, 1, 2, 3, 4].map(i => (
                  <div key={i} className="absolute w-full h-px bg-gray-100" style={{ top: `${i * 25}%` }} />
                ))}
                
                {/* Bars */}
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-2 px-2">
                  {[
                    { year: '2019', h: '40%', color: '#2980b9' },
                    { year: '2020', h: '52%', color: '#1a5276' },
                    { year: '2021', h: '48%', color: '#2980b9' },
                    { year: '2022', h: '58%', color: '#1a5276' },
                    { year: '2023', h: '72%', color: '#2980b9' },
                    { year: '2024', h: '85%', color: '#1a5276' },
                    { year: '2025', h: '92%', color: '#2980b9' },
                  ].map((bar, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center">
                      <div
                        className="w-full rounded-t-md transition-all"
                        style={{ height: bar.h, backgroundColor: bar.color, minHeight: '8px' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              
              {/* X-axis labels */}
              <div className="flex justify-between px-2 mt-2">
                {['2019', '2020', '2021', '2022', '2023', '2024', '2025'].map(y => (
                  <span key={y} className="text-[8px] text-gray-400 font-medium flex-1 text-center">{y}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Students by Grade */}
        <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
          <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Students by Grade</h3>
          <p className="text-[10px] text-gray-400 mb-6">Distribution across 6 grades</p>
          
          {/* Donut Chart */}
          <div className="flex justify-center mb-4">
            <div className="relative size-[150px]">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background circle */}
                <circle cx="50" cy="50" r="38" fill="none" stroke="#f3f4f6" strokeWidth="14" />
                {/* Segments */}
                <circle cx="50" cy="50" r="38" fill="none" stroke="#1a5276" strokeWidth="14" strokeDasharray="62 177" strokeDashoffset="0" strokeLinecap="round" />
                <circle cx="50" cy="50" r="38" fill="none" stroke="#2980b9" strokeWidth="14" strokeDasharray="50 189" strokeDashoffset="-62" />
                <circle cx="50" cy="50" r="38" fill="none" stroke="#5dade2" strokeWidth="14" strokeDasharray="42 197" strokeDashoffset="-112" />
                <circle cx="50" cy="50" r="38" fill="none" stroke="#85c1e9" strokeWidth="14" strokeDasharray="38 201" strokeDashoffset="-154" />
                <circle cx="50" cy="50" r="38" fill="none" stroke="#aed6f1" strokeWidth="14" strokeDasharray="28 211" strokeDashoffset="-192" />
                <circle cx="50" cy="50" r="38" fill="none" stroke="#d6eaf8" strokeWidth="14" strokeDasharray="19 220" strokeDashoffset="-220" />
              </svg>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {[
              { label: 'Grade 6', color: '#1a5276' },
              { label: 'Grade 7', color: '#2980b9' },
              { label: 'Grade 8', color: '#5dade2' },
              { label: 'Grade 9', color: '#85c1e9' },
              { label: 'Grade 10', color: '#aed6f1' },
              { label: 'Grade 11', color: '#d6eaf8' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <div className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-[9px] text-gray-500 font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-4">
          <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Quick Actions</h3>
          <p className="text-[10px] text-gray-400 mb-4">Frequently used administrative tasks</p>

          <div className="flex flex-col gap-3">
            <button className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 flex items-center gap-4 hover:border-[#2980b9]/30 transition-colors text-left">
              <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                <UserPlus className="w-5 h-5 text-[#1a5276]" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-gray-900">Add Teacher</p>
                <p className="text-[10px] text-gray-500">Register new staff</p>
              </div>
            </button>

            <button className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 flex items-center gap-4 hover:border-[#2980b9]/30 transition-colors text-left">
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
      </div>
    </div>
  );
}
