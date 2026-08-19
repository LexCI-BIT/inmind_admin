import { useState } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

const MIN_LENGTH = 8;

/**
 * Forced password change. Reached only via RequireAdmin when
 * users.must_change_password is true — every other route bounces here first,
 * so an admin still holding their provisioned password cannot browse data.
 */
export function ChangePassword() {
  const { profile, signOut, clearMustChangePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (password.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);

    const { error: authErr } = await supabase.auth.updateUser({ password });
    if (authErr) {
      setSubmitting(false);
      setError(authErr.message || 'Could not update your password.');
      return;
    }

    // Order matters: the auth password is changed first. If this flag update
    // fails, the admin is simply asked again next time — the reverse order
    // would clear the flag while leaving the old password in place.
    const { error: flagErr } = await supabase
      .from('users')
      .update({ must_change_password: false })
      .eq('id', profile.id);

    setSubmitting(false);

    if (flagErr) {
      setError('Password changed, but the account flag could not be cleared. Sign in again.');
      return;
    }

    clearMustChangePassword();
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#1a5276] via-[#2980b9] to-[#1a5276] flex flex-col items-center justify-center px-5 relative overflow-hidden">
      <div className="absolute top-[15%] -left-20 w-60 h-60 bg-white/5 rounded-full blur-2xl" />
      <div className="absolute bottom-[10%] -right-20 w-80 h-80 bg-white/5 rounded-full blur-2xl" />

      <div className="w-full max-w-[400px] relative z-10">
        <div className="bg-white rounded-[20px] shadow-xl p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="size-9 rounded-full bg-[#1a5276] grid place-items-center shrink-0">
              <ShieldCheck className="w-[18px] h-[18px] text-white" />
            </div>
            <h2 className="text-[18px] font-bold text-gray-900 leading-tight">Set a new password</h2>
          </div>
          <p className="text-[11.5px] text-gray-500 leading-relaxed mb-6">
            Your account still uses the password it was issued with. Choose a new
            one before continuing.
          </p>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
              <p className="text-[12px] font-medium text-red-700 leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="new-password" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              New Password
            </label>
            <div className="relative mb-5">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="new-password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`At least ${MIN_LENGTH} characters`}
                className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <label htmlFor="confirm-password" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              Confirm New Password
            </label>
            <div className="relative mb-6">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="confirm-password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gradient-to-r from-[#1a5276] to-[#2980b9] text-white font-bold text-[14px] rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {submitting ? 'Saving…' : 'Save and continue'}
            </button>
          </form>

          <button
            onClick={signOut}
            className="mt-4 w-full text-center text-[11px] font-semibold text-gray-400 hover:text-gray-600 transition-colors"
          >
            Sign out instead
          </button>
        </div>
      </div>
    </div>
  );
}
