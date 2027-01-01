import { X, LayoutDashboard, GraduationCap, Users, Bell, LogOut, ChevronDown, Upload, ScrollText, LifeBuoy } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { confirmNavigation } from '../lib/navGuard';

const NAV = [
  { group: 'Overview',   items: [
    { path: '/dashboard',     label: 'School Dashboard', Icon: LayoutDashboard },
    { path: '/classes',       label: 'Class Dashboard',  Icon: GraduationCap },
  ]},
  { group: 'Operations', items: [
    { path: '/teachers',      label: 'Teachers & Classes', Icon: Users },
    { path: '/notifications', label: 'Notifications',      Icon: Bell },
  ]},
  { group: 'Records', items: [
    { path: '/import',        label: 'Recent Imports',     Icon: Upload },
    { path: '/audit',         label: 'Audit Log',          Icon: ScrollText },
  ]},
  { group: 'Help', items: [
    { path: '/support',       label: 'Support',            Icon: LifeBuoy },
  ]},
];

export function Sidebar({ open, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, schools, activeSchool, activeSchoolId, isSuperadmin, setActiveSchool, signOut } = useAuth();

  const navTo = (path) => {
    // Blocked only while a screen has armed the guard — today that is the
    // import screen holding unprinted credential codes.
    if (!confirmNavigation()) return;
    navigate(path);
    onClose();
  };

  const isActive = (path) => location.pathname === path;

  // Superadmins are not attached to a school, so their header shows the
  // platform rather than a school name they don't belong to.
  const orgName = isSuperadmin
    ? (activeSchool?.name ?? 'InMind')
    : (activeSchool?.name ?? '—');

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/40 z-40 transition-opacity" onClick={onClose} />
      )}

      <div className={`fixed top-0 left-0 h-full w-[260px] bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>

        {/* Logo / school */}
        <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-gray-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-[36px] rounded-lg bg-[#1a5276] grid place-items-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-bold text-gray-900 leading-tight truncate" title={orgName}>
                {orgName}
              </h2>
              <p className="text-[10px] text-gray-500">
                {isSuperadmin ? 'Platform Console' : 'Admin Console'}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close menu" className="size-8 rounded-lg hover:bg-gray-100 grid place-items-center shrink-0">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* School switcher — superadmin only. An admin is pinned to the single
            school my_school_id() resolves, and RLS returns nothing else. */}
        {isSuperadmin && (
          <div className="px-3 pt-4">
            <label htmlFor="school-switcher" className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-2 mb-1.5 block">
              Viewing school
            </label>
            <div className="relative">
              <select
                id="school-switcher"
                value={activeSchoolId ?? ''}
                onChange={(e) => setActiveSchool(Number(e.target.value))}
                className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50/60 pl-3 pr-8 py-2.5 text-[12px] font-semibold text-gray-800 focus:outline-none focus:border-[#2980b9] transition-colors"
              >
                {schools.length === 0 && <option value="">No schools</option>}
                {schools.map((s) => (
                  <option key={s.school_id} value={s.school_id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 pt-5 overflow-y-auto">
          {NAV.map(({ group, items }) => (
            <div key={group} className="mb-1">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2 mt-1">{group}</p>
              {items.map(({ path, label, Icon }) => (
                <button
                  key={path}
                  onClick={() => navTo(path)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium mb-1 transition-colors ${
                    isActive(path) ? 'bg-[#1a5276] text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Signed-in admin */}
        <div className="border-t border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="size-[36px] rounded-full bg-gray-200 grid place-items-center overflow-hidden shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-gray-600" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-gray-900 truncate">
                {profile?.full_name || profile?.email || 'Administrator'}
              </p>
              <p className="text-[10px] text-gray-500 capitalize">
                {profile?.role === 'superadmin' ? 'Superadmin' : 'School Admin'}
              </p>
            </div>
          </div>
          <button
            onClick={() => { if (confirmNavigation()) signOut(); }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-gray-200 py-2 text-[12px] font-bold text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}
