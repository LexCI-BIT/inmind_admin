import { X, DoorOpen, Users, UserSquare, Info, Check } from 'lucide-react';
import { useState } from 'react';

export function AddClassModal({ isOpen, onClose }) {
  const [grade, setGrade] = useState('Grade 9');

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-[#0e3a56]/80 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      
      <div className="fixed inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full md:max-w-[440px] bg-white rounded-t-[24px] md:rounded-[24px] z-50 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-[#1a5276] px-5 py-5 relative overflow-hidden flex items-center justify-between">
          <div className="absolute top-0 right-10 w-32 h-32 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="size-10 rounded-full bg-white/20 grid place-items-center border border-white/10">
              <span className="text-white font-bold text-[20px]">+</span>
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-white leading-tight">Add a New Class</h2>
              <p className="text-[11px] text-blue-200">Create a new section for academic year</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg bg-white/10 hover:bg-white/20 grid place-items-center transition-colors relative z-10">
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-5 py-5 overflow-y-auto">
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Grade */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Grade</label>
              <div className="relative">
                <select 
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-900 bg-white appearance-none focus:outline-none focus:border-[#2980b9] transition-colors"
                >
                  <option value="Grade 8">Grade 8</option>
                  <option value="Grade 9">Grade 9</option>
                  <option value="Grade 10">Grade 10</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="text-gray-400">
                    <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Section */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Section</label>
              <input
                type="text"
                defaultValue="C"
                className="w-full px-3 py-3 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Room */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Room</label>
              <div className="relative">
                <DoorOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  defaultValue="E-105"
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>

            {/* Capacity */}
            <div>
              <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">Capacity</label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  defaultValue={40}
                  className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Class Teacher */}
          <div className="mb-5">
            <label className="text-[10px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 block">
              Class Teacher
            </label>
            <div className="relative">
              <UserSquare className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 bg-white appearance-none focus:outline-none focus:border-[#2980b9] transition-colors">
                <option value="">— Leave vacant —</option>
                <option value="1">Ravi Kumar</option>
                <option value="2">Priya Singh</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="text-gray-400">
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Info banner */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex gap-2.5">
            <Info className="w-4 h-4 text-[#2980b9] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#1a5276] leading-relaxed">
              New class will be added to <span className="font-bold">{grade}</span>. You can assign students & teacher after creation.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-3 bg-white">
          <button 
            onClick={onClose}
            className="flex-1 py-3 border border-gray-200 rounded-xl text-[13px] font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-xl text-[13px] font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <Check className="w-4 h-4" />
            Create Class
          </button>
        </div>
      </div>
    </>
  );
}
