'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { authApi } from '@/services/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Phone,
  Lock,
  Eye,
  EyeOff,
  RotateCw,
  Clock,
  ShieldCheck,
  Check,
  X,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<'REQUEST' | 'VERIFY_AND_RESET' | 'SUCCESS'>('REQUEST');
  const [identifier, setIdentifier] = useState('');
  const [maskedPhone, setMaskedPhone] = useState<string | null>(null);

  // OTP & Form State
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Timers
  const [otpTimer, setOtpTimer] = useState(600); // 10 minutes
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Timer countdown effect for OTP expiry and resend cooldown
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (step === 'VERIFY_AND_RESET' && (otpTimer > 0 || resendCooldown > 0)) {
      interval = setInterval(() => {
        setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, otpTimer, resendCooldown]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Password requirements checks
  const passwordChecks = {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[@$!%*?&_\-#]/.test(password),
  };
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  /**
   * Step 1: Send OTP via SMS
   */
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const cleanId = identifier.trim();
    if (!cleanId) {
      setError('Please enter your Student ID, mobile number, or email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(cleanId);
      setMaskedPhone(res.data?.maskedPhone || null);
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setSuccessNotice(res.message || 'Verification code dispatched via SMS.');
      setStep('VERIFY_AND_RESET');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to request password reset code.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Resend OTP with cooldown
   */
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setError(null);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setSuccessNotice('A new verification code has been dispatched to your mobile number via SMS.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  /**
   * Step 2: Verify OTP and Reset Password
   */
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit numeric verification code received on your phone.');
      return;
    }

    if (!isPasswordValid) {
      setError('Please ensure your new password satisfies all security requirements.');
      return;
    }

    if (password !== confirmPassword) {
      setError('New passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPasswordWithOtp({
        identifier: identifier.trim(),
        otp: cleanOtp,
        password,
        confirmPassword,
      });

      setStep('SUCCESS');
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed. Please check the code or request a new one.');
    } finally {
      setLoading(false);
    }
  };

  // SUCCESS VIEW
  if (step === 'SUCCESS') {
    return (
      <div className="space-y-4 text-center py-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h3 className="text-2xl font-extrabold text-slate-900">Password Reset Complete!</h3>
        <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
          Your account password has been updated securely. You can now log in to the EnglishGate LMS using your new password.
        </p>
        <div className="pt-2">
          <Link href="/login">
            <Button className="w-full bg-[#0c2340] hover:bg-[#1e3a8a] text-white font-bold h-11 text-xs gap-1.5 shadow-md">
              <span>Proceed to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          {step === 'REQUEST' ? 'Recover Your Password' : 'Verify Code & Set Password'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 leading-relaxed">
          {step === 'REQUEST'
            ? 'Enter your registered Student ID, Mobile Number, or Email to receive a 6-digit recovery OTP via SMS.'
            : 'Enter the 6-digit verification code sent to your phone and create your new secure password.'}
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      {successNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs text-emerald-800 flex items-start gap-2.5 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span className="font-semibold">{successNotice}</span>
        </div>
      )}

      {/* STEP 1: REQUEST SMS OTP */}
      {step === 'REQUEST' && (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <Input
            label="User ID, Mobile Number or Email"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. STU-260001 or 0771234567"
            helperText="Enter your official Student ID (STU-XXXXXX) or Sri Lankan mobile"
            required
            rightElement={<Phone className="h-4 w-4 text-slate-400" />}
          />

          <Button
            type="submit"
            isLoading={loading}
            className="w-full h-11 text-sm font-bold bg-[#0c2340] hover:bg-[#1e3a8a] text-white shadow-md shadow-[#0c2340]/20"
          >
            <span>Send Reset Code via SMS</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </form>
      )}

      {/* STEP 2: VERIFY OTP & RESET PASSWORD */}
      {step === 'VERIFY_AND_RESET' && (
        <form onSubmit={handleResetPassword} className="space-y-5">
          {/* Target Number Banner */}
          <div className="rounded-xl border border-blue-200/90 bg-blue-50/70 p-3.5 flex items-center justify-between text-xs text-blue-950">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#0c2340] shrink-0" />
              <span>
                Code sent to: <strong>{maskedPhone || identifier}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('REQUEST');
                setOtp('');
                setError(null);
                setSuccessNotice(null);
              }}
              className="text-[11px] font-bold text-[#0c2340] hover:underline cursor-pointer"
            >
              Change
            </button>
          </div>

          {/* 6-Digit OTP Field */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block text-center">
              Enter 6-Digit SMS Verification Code
            </label>
            <div className="flex justify-center">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full max-w-[260px] text-center font-mono text-3xl font-extrabold tracking-[0.45em] h-14 rounded-2xl border-2 border-slate-300 bg-white text-slate-900 shadow-xs focus:border-[#0c2340] focus:ring-4 focus:ring-[#0c2340]/15 transition-all outline-none"
                autoFocus
                required
              />
            </div>
            <div className="flex items-center justify-between text-xs pt-1 px-1">
              <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Expires in: <strong className={otpTimer <= 60 ? 'text-rose-600' : 'text-slate-800'}>{formatTime(otpTimer)}</strong>
              </span>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || resendLoading}
                className={`flex items-center gap-1 font-semibold transition-colors ${
                  resendCooldown > 0 || resendLoading
                    ? 'text-slate-400 cursor-not-allowed'
                    : 'text-[#0c2340] hover:underline cursor-pointer'
                }`}
              >
                <RotateCw className={`h-3 w-3 ${resendLoading ? 'animate-spin' : ''}`} />
                <span>{resendCooldown > 0 ? `Resend SMS (${resendCooldown}s)` : 'Resend Code'}</span>
              </button>
            </div>
          </div>

          {/* New Password Inputs */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div>
              <Input
                label="New Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-700 transition-colors focus:outline-none p-1"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
            </div>

            {/* Password Security Rules */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 space-y-1.5 text-[11px] text-slate-600">
              <span className="font-bold text-slate-700 block">Password Requirements:</span>
              <div className="grid grid-cols-2 gap-1.5">
                <div className={`flex items-center gap-1.5 ${passwordChecks.length ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {passwordChecks.length ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5" />}
                  <span>8+ Characters</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordChecks.hasUpper ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {passwordChecks.hasUpper ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5" />}
                  <span>Uppercase (A-Z)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordChecks.hasLower ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {passwordChecks.hasLower ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5" />}
                  <span>Lowercase (a-z)</span>
                </div>
                <div className={`flex items-center gap-1.5 ${passwordChecks.hasNumber ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {passwordChecks.hasNumber ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5" />}
                  <span>Number (0-9)</span>
                </div>
                <div className={`col-span-2 flex items-center gap-1.5 ${passwordChecks.hasSpecial ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {passwordChecks.hasSpecial ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <X className="h-3.5 w-3.5" />}
                  <span>Special symbol (@$!%*?&_-#)</span>
                </div>
              </div>
            </div>

            <div>
              <Input
                label="Confirm New Password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="text-slate-400 hover:text-slate-700 transition-colors focus:outline-none p-1"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />
            </div>
          </div>

          <Button
            type="submit"
            isLoading={loading}
            className="w-full h-11 text-sm font-bold bg-[#0c2340] hover:bg-[#1e3a8a] text-white shadow-md shadow-[#0c2340]/20"
          >
            <span>Reset Password & Sign In</span>
            <ShieldCheck className="h-4 w-4 ml-1.5" />
          </Button>
        </form>
      )}

      {/* Footer link back to Login */}
      <div className="border-t border-slate-100 pt-4 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0c2340] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
