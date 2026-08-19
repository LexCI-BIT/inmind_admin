import { createContext, useContext, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

const MenuContext = createContext({ openMenu: () => {} });

/** Lets <Header> open the drawer without every page prop-drilling a callback. */
export function useMenu() {
  return useContext(MenuContext);
}

/**
 * Layout for every authenticated route: the drawer plus the routed screen.
 * Sits inside <RequireAdmin>, so the sidebar (which shows the signed-in admin
 * and their school) can never render without a resolved session.
 */
export function AdminShell() {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ openMenu: () => setOpen(true) }), []);

  return (
    <MenuContext.Provider value={value}>
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <Outlet />
    </MenuContext.Provider>
  );
}
