import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#1a5276] via-[#2980b9] to-[#1a5276] flex flex-col items-center justify-start relative overflow-hidden">
      
      {/* Decorative circles */}
      <div className="absolute top-[20%] -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl" />
      <div className="absolute bottom-[10%] -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl" />

      {/* Logo Area */}
      <div className="flex flex-col items-center pt-10 pb-6 relative z-10">
        {/* Brain Icon */}
        <div className="mb-2">
          <svg width="64" height="56" viewBox="0 0 64 56" fill="none">
            {/* Stylized brain */}
            <ellipse cx="24" cy="28" rx="16" ry="18" fill="#e8a317" />
            <ellipse cx="40" cy="28" rx="16" ry="18" fill="#e8a317" />
            <ellipse cx="32" cy="28" rx="8" ry="18" fill="#d4940f" />
            {/* Brain lines */}
            <path d="M20 18 Q24 22 20 28 Q16 34 20 38" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M44 18 Q40 22 44 28 Q48 34 44 38" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            <path d="M32 12 L32 44" stroke="#1a5276" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            {/* Sparkles */}
            <circle cx="18" cy="8" r="2" fill="#e8a317" />
            <circle cx="46" cy="8" r="1.5" fill="#e8a317" />
            <circle cx="32" cy="4" r="1" fill="#e8a317" />
          </svg>
        </div>
        <h1 className="text-[28px] font-extrabold text-[#e8a317] italic tracking-tight">InMind</h1>
        <p className="text-[14px] font-semibold text-white mt-1">Welcome!</p>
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

          <form onSubmit={handleLogin}>
            {/* Email */}
            <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Email Address</label>
            <div className="relative mb-5">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@oakridge.edu"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
            </div>

            {/* Password */}
            <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Password</label>
            <div className="relative mb-5">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password strength dots */}
            <div className="flex gap-1 mb-5 -mt-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`h-[3px] flex-1 rounded-full ${password.length > i * 2 ? 'bg-[#2980b9]' : 'bg-gray-200'}`} />
              ))}
            </div>

            {/* Confirm Password */}
            <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Confirm Password</label>
            <div className="relative mb-5">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Terms */}
            <label className="flex items-start gap-2 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#2980b9] focus:ring-[#2980b9] accent-[#2980b9]"
              />
              <span className="text-[11px] text-gray-600">
                I agree to the <a href="#" className="text-[#2980b9] font-semibold hover:underline">Terms of Service</a> and <a href="#" className="text-[#2980b9] font-semibold hover:underline">Privacy Policy</a>
              </span>
            </label>

            {/* Login Button */}
            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-to-r from-[#1a5276] to-[#2980b9] text-white font-bold text-[14px] rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-[0.98]"
            >
              Login
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-[11px] text-gray-400 font-medium">OR</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Google Button */}
          <button className="w-full py-3 border border-gray-200 rounded-xl flex items-center justify-center gap-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Sign up with Google
          </button>
        </div>
      </div>

      {/* Status dot */}
      <div className="fixed bottom-4 left-4 size-[8px] bg-[#27ae60] rounded-full" />
    </div>
  );
}
