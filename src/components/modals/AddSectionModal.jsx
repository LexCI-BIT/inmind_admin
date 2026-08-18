import { X, Tag, DoorOpen, Users, UserSquare } from 'lucide-react';

export function AddSectionModal({ isOpen, onClose, gradeNum, gradeLevel }) {
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-[#0e3a56]/80 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      
      <div className="fixed inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full md:max-w-[400px] bg-white rounded-t-[24px] md:rounded-[24px] z-50 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-[#1a5276] grid place-items-center">
              <span className="text-white font-bold text-[20px]">+</span>
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900 leading-tight">Add New Section</h2>
              <p className="text-[11px] text-gray-500">Grade {gradeNum} · {gradeLevel}</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-5 py-5 overflow-y-auto">
          {/* Section Name */}
          <div className="mb-4">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Section Name</label>
            <div className="relative">
              <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <input
                type="text"
                defaultValue="C"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
              />
            </div>
          </div>

          {/* Room */}
          <div className="mb-4">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Room</label>
            <div className="relative">
              <DoorOpen className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <input
                type="text"
                defaultValue="B-203"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
              />
            </div>
          </div>

          {/* Capacity */}
          <div className="mb-4">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Capacity</label>
            <div className="relative">
              <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <input
                type="number"
                defaultValue={40}
                className="w-full pl-10 pr-12 py-3 border border-gray-200 rounded-xl text-[14px] font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[12px] text-gray-400">seats</span>
            </div>
          </div>

          {/* Class Teacher */}
          <div className="mb-2">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              Class Teacher <span className="text-gray-400 font-normal normal-case">(optional)</span>
            </label>
            <div className="relative">
              <UserSquare className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
              <select className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[14px] text-gray-700 bg-white appearance-none focus:outline-none focus:border-[#2980b9] transition-colors">
                <option value="">Select a teacher</option>
                <option value="1">Ravi Kumar</option>
                <option value="2">Priya Singh</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="text-gray-400">
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex gap-3 bg-white">
          <button 
            onClick={onClose}
            className="flex-1 py-3 border border-gray-200 rounded-xl text-[14px] font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
          <button 
            onClick={onClose}
            className="flex-1 py-3 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-xl text-[14px] font-bold transition-colors flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
            </svg>
            Add Section
          </button>
        </div>

        {/* Bottom watermark */}
        <div className="pb-6 pt-2 bg-white text-center">
          <p className="text-[10px] text-gray-300">© 2026 Oakridge International School</p>
        </div>
      </div>
    </>
  );
}
