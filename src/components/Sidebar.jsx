import { X, LayoutDashboard, GraduationCap, Users, Bell } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export function Sidebar({ open, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const navTo = (path) => {
    navigate(path);
    onClose();
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div className={`fixed top-0 left-0 h-full w-[260px] bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Logo Area */}
        <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="size-[36px] rounded-lg bg-[#1a5276] grid place-items-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[14px] font-bold text-gray-900 leading-tight">Oakridge</h2>
              <p className="text-[10px] text-gray-500">Admin Console</p>
            </div>
          </div>
          <button onClick={onClose} className="size-8 rounded-lg hover:bg-gray-100 grid place-items-center">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 pt-5 overflow-y-auto">
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Overview</p>
          
          <button
            onClick={() => navTo('/dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium mb-1 transition-colors ${
              isActive('/dashboard') ? 'bg-[#1a5276] text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            School Dashboard
          </button>

          <button
            onClick={() => navTo('/classes')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium mb-1 transition-colors ${
              isActive('/classes') ? 'bg-[#1a5276] text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Class Dashboard
          </button>

          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-3 mt-5 mb-2">Operations</p>

          <button
            onClick={() => navTo('/teachers')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium mb-1 transition-colors ${
              isActive('/teachers') ? 'bg-[#1a5276] text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Users className="w-4 h-4" />
            Teachers & Classes
          </button>

          <button
            onClick={() => navTo('/notifications')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium mb-1 transition-colors ${
              isActive('/notifications') ? 'bg-[#1a5276] text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Bell className="w-4 h-4" />
            Notifications
          </button>
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="size-[36px] rounded-full bg-gray-300 grid place-items-center overflow-hidden">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-600" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <div>
              <p className="text-[12px] font-bold text-gray-900">Dr. Verma</p>
              <p className="text-[10px] text-gray-500">Principal</p>
            </div>
          </div>
          <p className="text-[8px] text-gray-400">© 2026 Oakridge School</p>
          <p className="text-[8px] text-gray-400">Version 2.41 · Build 2026.08</p>
        </div>
      </div>
    </>
  );
}
