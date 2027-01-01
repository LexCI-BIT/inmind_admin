import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export function Splash({ label = 'Loading…' }) {
  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] grid place-items-center">
      <div className="flex flex-col items-center gap-3">
        <div className="size-8 rounded-full border-[3px] border-[#1a5276]/20 border-t-[#1a5276] animate-spin" />
        <p className="text-[11px] font-medium text-gray-500">{label}</p>
      </div>
    </div>
  );
}

/**
 * Gate for every authenticated route. Before this existed, typing /teachers
 * loaded the screen with no session at all.
 *
 * `allowPasswordChange` is set only on the change-password route itself —
 * everywhere else a pending forced password change short-circuits to it, so
 * an admin with must_change_password cannot reach any data screen.
 */
export function RequireAdmin({ children, allowPasswordChange = false }) {
  const { status, mustChangePassword } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Splash label="Checking your access…" />;

  if (status !== 'ready') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (mustChangePassword && !allowPasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  if (!mustChangePassword && allowPasswordChange) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
