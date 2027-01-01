import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { Splash } from '../components/RequireAdmin';

export function Login() {
  const { status, authError, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (status === 'loading') return <Splash label="Checking your access…" />;
  // AuthProvider decides where a signed-in admin belongs; RequireAdmin then
  // re-routes to the forced password change if one is pending.
  if (status === 'ready') return <Navigate to="/dashboard" replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    if (!email.trim() || !password) {
      setFormError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);
    if (!result.ok) setFormError(result.message);
    // On success AuthProvider flips status to 'ready' and the <Navigate> above
    // takes over — or signs the user back out if the role is not an admin one,
    // in which case authError renders below.
  };

  const error = formError || authError;

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#1a5276] via-[#2980b9] to-[#1a5276] flex flex-col items-center justify-start relative overflow-hidden">

      {/* Decorative circles */}
      <div className="absolute top-[20%] -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl" />
      <div className="absolute bottom-[10%] -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl" />

      {/* Logo Area */}
      <div className="flex flex-col items-center pt-10 pb-6 relative z-10">
        <div className="mb-2">
          <svg width="64" height="56" viewBox="0 0 64 56" fill="none">
            <ellipse cx="24" cy="28" rx="16" ry="18" fill="#e8a317" />
            <ellipse cx="40" cy="28" rx="16" ry="18" fill="#e8a317" />
            <ellipse cx="32" cy="28" rx="8" ry="18" fill="#d4940f" />
            <path d="M20 18 Q24 22 20 28 Q16 34 20 38" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M44 18 Q40 22 44 28 Q48 34 44 38" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M32 12 L32 44" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <circle cx="18" cy="8" r="2" fill="#e8a317" />
            <circle cx="46" cy="8" r="1.5" fill="#e8a317" />
            <circle cx="32" cy="4" r="1" fill="#e8a317" />
          </svg>
        </div>
        <h1 className="text-[28px] font-extrabold text-[#e8a317] italic tracking-tight">InMind</h1>
        <p className="text-[14px] font-semibold text-white mt-1">Admin Console</p>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-[400px] mx-auto px-5 pb-10 relative z-10">
        <div className="bg-white rounded-[20px] shadow-xl p-6">

          {/* Card Header */}
          <div className="flex items-center gap-2 mb-6">
            <div className="size-8 rounded-full bg-[#1a5276] grid place-items-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <h2 className="text-[18px] font-bold text-gray-900">Login</h2>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
              <p className="text-[12px] font-medium text-red-700 leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} noValidate>
            {/* Email */}
            <label htmlFor="admin-email" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              Email Address
            </label>
            <div className="relative mb-5">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourschool.edu"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
            </div>

            {/* Password */}
            <label htmlFor="admin-password" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              Password
            </label>
            <div className="relative mb-6">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-[#1a5276] to-[#2980b9] text-white font-bold text-[14px] rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {submitting ? 'Signing in…' : 'Login'}
            </button>
          </form>

          {/* There is no self-signup: a superadmin provisions school admins. */}
          <p className="mt-5 text-center text-[11px] text-gray-400 leading-relaxed">
            Accounts are issued by InMind.<br />
            Contact your InMind representative for access.
          </p>
        </div>
      </div>
    </div>
  );
}
