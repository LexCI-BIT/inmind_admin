import { useNavigate } from 'react-router-dom';
import { X, UserPlus, Edit3, FileSpreadsheet, Download, ChevronRight, Info } from 'lucide-react';
import { downloadTemplate } from '../../lib/importXlsx';
import { MAX_IMPORT_ROWS } from '../../lib/importApi';

/**
 * Chooser for the three ways students get added. Nothing is created here —
 * each option hands off to a path that already exists.
 */
export function AddStudentsModal({ isOpen, onClose, schoolCode, grade, section, uploadTo, onAddManually }) {
  const navigate = useNavigate();
  if (!isOpen) return null;

  const options = [
    {
      Icon: Edit3,
      title: 'Add Manually',
      sub: 'Fill form for a single student',
      onClick: () => { onClose(); onAddManually(); },
    },
    {
      Icon: FileSpreadsheet,
      title: 'Upload Excel / CSV',
      sub: `Bulk import into ${grade}-${section}`,
      onClick: () => navigate(uploadTo),
    },
    {
      Icon: Download,
      title: 'Download Template',
      sub: 'Pre-filled with this section',
      onClick: () => downloadTemplate('students', { schoolCode, grade, section }),
    },
  ];

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-5 pointer-events-none">
        <div className="w-full max-w-[340px] rounded-[16px] bg-white shadow-2xl pointer-events-auto">

          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserPlus className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Add Students</h2>
                <p className="text-[10.5px] text-gray-500">Choose a method to add</p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <div className="px-5 py-4 flex flex-col gap-3">
            {options.map(({ Icon, title, sub, onClick }) => (
              <button
                key={title}
                onClick={onClick}
                className="w-full text-left bg-white border border-gray-200 rounded-[14px] p-3.5 flex items-center gap-3.5 hover:border-[#2980b9]/40 hover:bg-blue-50/30 transition-all group"
              >
                <div className="size-9 rounded-[10px] bg-[#e8f4fc] grid place-items-center shrink-0">
                  <Icon className="w-[18px] h-[18px] text-[#1a5276]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[12.5px] font-bold text-gray-900 leading-tight mb-0.5">{title}</h3>
                  <p className="text-[10px] text-gray-500">{sub}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#2980b9] transition-colors shrink-0" />
              </button>
            ))}
          </div>

          <div className="px-5 pb-5 pt-1">
            <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1.5">
              <Info className="w-3 h-3" />
              Max {MAX_IMPORT_ROWS} students per upload
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
