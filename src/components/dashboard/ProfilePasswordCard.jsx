import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import {
  changePasswordApi,
  sendPasswordResetOtpApi,
  resetPasswordWithOtpApi,
} from '../../api/auth';

export default function ProfilePasswordCard({ email = '', onNotify }) {
  const [mode, setMode] = useState('change'); // 'change' | 'otp'
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const timerRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'success' | 'error' | 'info', message: string }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startResendTimer = (seconds = 60) => {
    const start = Math.max(1, Number(seconds) || 60);
    setOtpTimer(start);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOtpTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword) {
      setAlert({ type: 'error', message: 'Please enter your current password.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setAlert({ type: 'error', message: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword === oldPassword) {
      setAlert({ type: 'error', message: 'New password must be different from your current password.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }

    setLoading(true);
    setAlert(null);
    try {
      await changePasswordApi({ oldPassword, newPassword });
      const msg = 'Password updated successfully!';
      setAlert({ type: 'success', message: msg });
      onNotify?.(msg);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to update password.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAlert({ type: 'error', message: 'Valid registered email address not found on your profile.' });
      return;
    }

    setLoading(true);
    setAlert(null);
    try {
      const res = await sendPasswordResetOtpApi(cleanEmail);
      const cooldown = res?.data?.cooldownSeconds || 60;
      const msg = `6-digit reset OTP sent to ${cleanEmail}.`;
      setOtpSent(true);
      setOtpCode('');
      startResendTimer(cooldown);
      setAlert({ type: 'success', message: msg });
      onNotify?.(msg);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to send reset OTP.' });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpResetSubmit = async (e) => {
    e.preventDefault();
    const cleanOtp = otpCode.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setAlert({ type: 'error', message: 'Please enter the 6-digit OTP sent to your email.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setAlert({ type: 'error', message: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    setAlert(null);
    try {
      await resetPasswordWithOtpApi({
        email: String(email || '').trim().toLowerCase(),
        otp: cleanOtp,
        password: newPassword,
      });
      const msg = 'Password reset via email OTP successfully!';
      setAlert({ type: 'success', message: msg });
      onNotify?.(msg);
      setOtpSent(false);
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Invalid OTP or password reset failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 sm:p-7 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] border border-orange-200 flex items-center justify-center flex-shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Password &amp; Account Security
            </h3>
            <p className="text-xs text-slate-500">
              Update your password anytime or reset it via a 6-digit email OTP.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setMode('change');
              setAlert(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'change'
                ? 'bg-white text-[#FF6B00] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Change Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('otp');
              setAlert(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mode === 'otp'
                ? 'bg-white text-[#FF6B00] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reset via Email OTP
          </button>
        </div>
      </div>

      {alert && (
        <div
          role="alert"
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-start gap-2.5 border ${
            alert.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          )}
          <span>{alert.message}</span>
        </div>
      )}

      {mode === 'change' ? (
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full h-10 pl-3.5 pr-9 rounded-xl text-xs bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full h-10 px-3.5 rounded-xl text-xs bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full h-10 px-3.5 rounded-xl text-xs bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('otp');
                setAlert(null);
              }}
              className="text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
            >
              Forgot your current password? Reset with Email OTP
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-60 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleOtpResetSubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Mail className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
              <span>
                Registered Email: <strong className="font-mono text-slate-900">{email || 'N/A'}</strong>
              </span>
            </div>
            <button
              type="button"
              disabled={loading || otpTimer > 0}
              onClick={handleSendOtp}
              className="px-3.5 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-55 text-white text-xs font-bold cursor-pointer"
            >
              {otpTimer > 0 ? `Resend in ${otpTimer}s` : otpSent ? 'Resend OTP' : 'Send Reset OTP'}
            </button>
          </div>

          {otpSent && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  6-Digit OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit code"
                  className="w-full h-10 px-3.5 rounded-xl text-xs font-mono font-bold tracking-widest bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full h-10 pl-3.5 pr-9 rounded-xl text-xs bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full h-10 px-3.5 rounded-xl text-xs bg-white border border-slate-200 focus:border-[#FF6B00] focus:outline-none text-slate-900"
                />
              </div>
            </div>
          )}

          {otpSent && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-60 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Resetting...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Reset Password</span>
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
