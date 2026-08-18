import { X, Filter, SortAsc, Check } from 'lucide-react';
import { useState } from 'react';

export function FilterStudentsModal({ isOpen, onClose, onApply }) {
  const [status, setStatus] = useState('All');
  const [sortBy, setSortBy] = useState('name'); // name, roll, score_desc, attendance_desc

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-[#0e3a56]/80 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />
      
      <div className="fixed inset-x-0 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 w-full md:max-w-[400px] bg-white rounded-t-[24px] md:rounded-[24px] z-50 overflow-hidden shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-[#1a5276] grid place-items-center">
              <Filter className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900 leading-tight">Filter & Sort</h2>
              <p className="text-[11px] text-gray-500">Customize student view</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5 flex flex-col gap-6">
          
          {/* Status Filter */}
          <div>
            <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Filter by Status</h3>
            <div className="flex flex-wrap gap-2">
              {['All', 'Active', 'At Risk'].map((opt) => (
                <button
                  key={opt}
                  onClick={() => setStatus(opt)}
                  className={`px-4 py-2 rounded-xl text-[12px] font-bold transition-all border ${
                    status === opt 
                      ? 'bg-[#1a5276] text-white border-[#1a5276] shadow-sm' 
                      : 'bg-white text-gray-600 border-gray-200 hover:border-[#2980b9]/30 hover:bg-blue-50/30'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Sort By */}
          <div>
            <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <SortAsc className="w-3.5 h-3.5" /> Sort By
            </h3>
            <div className="flex flex-col gap-2">
              {[
                { id: 'name', label: 'Name (A-Z)' },
                { id: 'roll', label: 'Roll Number' },
                { id: 'score_desc', label: 'Highest Average Score' },
                { id: 'attendance_desc', label: 'Highest Attendance' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSortBy(opt.id)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                    sortBy === opt.id 
                      ? 'bg-blue-50/50 border-[#2980b9] text-[#1a5276]' 
                      : 'bg-white border-gray-200 text-gray-700 hover:border-[#2980b9]/30 hover:bg-blue-50/30'
                  }`}
                >
                  <span className="text-[13px] font-bold">{opt.label}</span>
                  {sortBy === opt.id && (
                    <div className="size-5 rounded-full bg-[#1a5276] grid place-items-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 bg-white">
          <button 
            onClick={() => {
              onApply({ status, sortBy });
              onClose();
            }}
            className="w-full py-3.5 bg-[#0e3a56] hover:bg-[#1a5276] text-white rounded-xl text-[14px] font-bold transition-colors shadow-sm"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </>
  );
}
