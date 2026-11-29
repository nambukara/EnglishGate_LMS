'use client';

import React, { useState, Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { authApi } from '@/services/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
  X,
  KeyRound,
  MessageSquare,
  ArrowRight,
  ArrowLeft,
  Smartphone,
} from 'lucide-react';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryToken = searchParams.get('token') || '';
  const queryPhone = searchParams.get('phone') || searchParams.get('phoneNumber') || searchParams.get('identifier') || '';

  // Mode: 'OTP' (primary mobile SMS flow) or 'TOKEN' (legacy / token link fallback)
  const [mode, setMode] = useState<'OTP' | 'TOKEN'>(queryToken ? 'TOKEN' : 'OTP');

  // Fields
  const [phoneNumber, setPhoneNumber] = useState(queryPhone);
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState(queryToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync token from searchParams if updated
  useEffect(() => {
    if (queryToken) {
      setToken(queryToken);
      setMode('TOKEN');
    }
  }, [queryToken]);

  useEffect(() => {
    if (queryPhone && !phoneNumber) {
      setPhoneNumber(queryPhone);
    }
  }, [queryPhone, phoneNumber]);

  // Password requirements checklist
  const passwordChecks = {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[@$!%*?&_\-#]/.test(password),
  };
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'TOKEN') {
      if (!token.trim()) {
        setError('Missing security reset token. Please request a new password reset OTP via SMS.');
        return;
      }
    } else {
      const cleanPhone = phoneNumber.trim().replace(/[\s\-()]/g, '');
      if (!cleanPhone) {
        setError('Please enter your registered mobile number.');
        return;
      }
      const cleanOtp = otp.trim();
      if (!cleanOtp || cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
        setError('Please enter the 6-digit numeric verification code received on your phone via SMS.');
        return;
      }
    }

    if (!isPasswordValid) {
      setError('Password must satisfy all security requirements listed below.');
      return;
    }

    if (password !== confirmPassword) {
      setError('New passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'TOKEN') {
        await authApi.resetPassword(token.trim(), password, confirmPassword);
      } else {
        const cleanPhone = phoneNumber.trim().replace(/[\s\-()]/g, '');
        await authApi.resetPasswordWithOtp({
          phoneNumber: cleanPhone,
          identifier: cleanPhone,
          otp: otp.trim(),
          password,
          confirmPassword,
        });
      }
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : mode === 'TOKEN'
          ? 'Failed to reset password. The security token may have expired.'
          : 'Failed to reset password. The OTP verification code may be invalid or expired.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-6 text-center py-6 font-['Poppins',sans-serif]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-sm border border-emerald-200">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Password Reset Complete!</h3>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Your English Gate account password has been updated securely. All active sessions have been renewed.
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500">
          Redirecting to sign in page in a moment...
        </div>
        <Button
          onClick={() => router.push('/login')}
          className="w-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 font-medium py-2.5 rounded-xl shadow-sm"
        >
          Sign In Now
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Set New Password</h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'OTP'
            ? 'Enter your mobile number, 6-digit SMS OTP, and new secure password.'
            : 'Enter your security reset token and new password.'}
        </p>
      </div>

      {/* Mode Switcher Tabs (Only if token is provided) */}
      {queryToken && (
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('OTP');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
              mode === 'OTP'
                ? 'bg-white text-[#2563eb] shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            SMS OTP Code
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('TOKEN');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
              mode === 'TOKEN'
                ? 'bg-white text-[#2563eb] shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Security Token
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} />}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'OTP' ? (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registered Mobile Number
              </label>
              <Input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 077 123 4567 or +94771234567"
                required
                rightElement={<Smartphone className="h-4 w-4 text-slate-400" />}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  6-Digit SMS Verification Code
                </label>
                <Link
                  href={`/forgot-password${phoneNumber ? `?phone=${encodeURIComponent(phoneNumber)}` : ''}`}
                  className="text-xs font-semibold text-[#2563eb] hover:text-[#4b54dc] font-bold hover:underline"
                >
                  Send OTP via SMS
                </Link>
              </div>
              <div className="relative">
                <Input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="• • • • • •"
                  required
                  className="tracking-[0.25em] sm:tracking-[0.4em] text-center font-mono text-base sm:text-lg font-bold"
                />
              </div>
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reset Security Token
            </label>
            <Input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste the reset token"
              required
            />
          </div>
        )}

        <Input
          label="New Secure Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min 8 characters (A-Z, 0-9, symbol)"
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-600 focus:outline-none"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        {/* Real-time Password Security Checklist */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
            <span>Password Security Requirements:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
            <div className={`flex items-center gap-1.5 ${passwordChecks.length ? 'text-emerald-700' : 'text-slate-500'}`}>
              {passwordChecks.length ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              <span>At least 8 characters</span>
            </div>
            <div className={`flex items-center gap-1.5 ${passwordChecks.hasUpper ? 'text-emerald-700' : 'text-slate-500'}`}>
              {passwordChecks.hasUpper ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              <span>Uppercase letter (A-Z)</span>
            </div>
            <div className={`flex items-center gap-1.5 ${passwordChecks.hasLower ? 'text-emerald-700' : 'text-slate-500'}`}>
              {passwordChecks.hasLower ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              <span>Lowercase letter (a-z)</span>
            </div>
            <div className={`flex items-center gap-1.5 ${passwordChecks.hasNumber ? 'text-emerald-700' : 'text-slate-500'}`}>
              {passwordChecks.hasNumber ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              <span>Number (0-9)</span>
            </div>
            <div className={`flex items-center gap-1.5 sm:col-span-2 ${passwordChecks.hasSpecial ? 'text-emerald-700' : 'text-slate-500'}`}>
              {passwordChecks.hasSpecial ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              <span>Special symbol (@$!%*?&_-#)</span>
            </div>
          </div>
        </div>

        <Input
          label="Confirm New Password"
          type={showConfirmPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-type new password"
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="text-slate-400 hover:text-slate-600 focus:outline-none"
              tabIndex={-1}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        {confirmPassword && password !== confirmPassword && (
          <p className="text-[11px] text-[#c9182b] flex items-center gap-1">
            <X className="h-3 w-3" /> Passwords do not match
          </p>
        )}

        <Button
          type="submit"
          isLoading={loading}
          disabled={!password || !confirmPassword || !isPasswordValid || password !== confirmPassword}
          className="w-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-medium py-2.5 rounded-xl shadow-sm transition-all"
        >
          Reset Password
        </Button>
      </form>

      {/* Helpful links */}
      <div className="space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        <div>
          Didn&apos;t receive the SMS OTP code?{' '}
          <Link href="/forgot-password" className="font-semibold text-[#c9182b] hover:underline">
            Request OTP SMS
          </Link>
        </div>
        <div>
          Remember your credentials?{' '}
          <Link href="/login" className="font-semibold text-[#2563eb] hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500 font-['Poppins',sans-serif]">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#0c2340] border-r-transparent mb-2"></div>
          <div>Loading reset password form...</div>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
