import { X, UserPlus, FileSpreadsheet, Download, Edit3 } from 'lucide-react';

export function AddStudentsModal({ isOpen, onClose }) {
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
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-gray-900 leading-tight">Add Students</h2>
              <p className="text-[11px] text-gray-500">Choose a method to add</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-6 flex flex-col gap-3">
          
          {/* Option 1: Add Manually */}
          <button className="w-full text-left bg-white border border-gray-200 rounded-[16px] p-4 flex items-center gap-4 hover:border-[#2980b9]/30 hover:bg-blue-50/30 transition-all group">
            <div className="size-10 rounded-xl bg-[#e8f4fc] group-hover:bg-[#d6eaf8] grid place-items-center shrink-0 transition-colors">
              <Edit3 className="w-5 h-5 text-[#1a5276]" />
            </div>
            <div className="flex-1">
              <h3 className="text-[13px] font-bold text-gray-900 leading-tight mb-0.5">Add Manually</h3>
              <p className="text-[10px] text-gray-500">Fill form for a single student</p>
            </div>
            <div className="text-gray-300 group-hover:text-[#2980b9] transition-colors">
              <svg width="6" height="10" viewBox="0 0 6 10" fill="none">
                <path d="M1 9L5 5L1 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </button>

          {/* Option 2: Upload Excel / CSV */}
          <button className="w-full text-left bg-white border border-gray-200 rounded-[16px] p-4 flex items-center gap-4 hover:border-[#2980b9]/30 hover:bg-blue-50/30 transition-all group">
            <div className="size-10 rounded-xl bg-[#e8f4fc] group-hover:bg-[#d6eaf8] grid place-items-center shrink-0 transition-colors">
              <FileSpreadsheet className="w-5 h-5 text-[#1a5276]" />
            </div>
            <div className="flex-1">
              <h3 className="text-[13px] font-bold text-gray-900 leading-tight mb-0.5">Upload Excel / CSV</h3>
              <p className="text-[10px] text-gray-500">Bulk import from spreadsheet</p>
            </div>
            <div className="text-gray-300 group-hover:text-[#2980b9] transition-colors">
              <svg width="6" height="10" viewBox="0 0 6 10" fill="none">
                <path d="M1 9L5 5L1 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </button>

          {/* Option 3: Download Template */}
          <button className="w-full text-left bg-white border border-gray-200 rounded-[16px] p-4 flex items-center gap-4 hover:border-[#2980b9]/30 hover:bg-blue-50/30 transition-all group">
            <div className="size-10 rounded-xl bg-[#e8f4fc] group-hover:bg-[#d6eaf8] grid place-items-center shrink-0 transition-colors">
              <Download className="w-5 h-5 text-[#1a5276]" />
            </div>
            <div className="flex-1">
              <h3 className="text-[13px] font-bold text-gray-900 leading-tight mb-0.5">Download Template</h3>
              <p className="text-[10px] text-gray-500">Get CSV format first</p>
            </div>
            <div className="text-gray-300 group-hover:text-[#2980b9] transition-colors">
              <svg width="6" height="10" viewBox="0 0 6 10" fill="none">
                <path d="M1 9L5 5L1 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="pb-6 pt-2 bg-white text-center">
          <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1">
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
              <path d="M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/>
            </svg>
            Max 500 students per upload
          </p>
        </div>
      </div>
    </>
  );
}
