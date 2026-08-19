import { Menu, Search, Bell } from 'lucide-react';
import { useMenu } from './AdminShell';

export function Header({ title, subtitle }) {
  // Pulled from context rather than a prop so pages don't have to thread a
  // callback down just to open the drawer.
  const { openMenu } = useMenu();

  return (
    <div className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button onClick={openMenu} aria-label="Open menu" className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center transition-colors">
          <Menu className="w-5 h-5 text-gray-700" />
        </button>
        <div>
          <h1 className="text-[13px] font-bold text-gray-900 leading-tight">{title}</h1>
          <p className="text-[10px] text-gray-500">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center transition-colors">
          <Search className="w-[18px] h-[18px] text-gray-500" />
        </button>
        <button className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center transition-colors relative">
          <Bell className="w-[18px] h-[18px] text-gray-500" />
          <div className="absolute top-[6px] right-[6px] size-[6px] bg-red-500 rounded-full" />
        </button>
      </div>
    </div>
  );
}
