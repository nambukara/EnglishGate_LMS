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
  Smartphone,
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<'REQUEST' | 'VERIFY_AND_RESET' | 'SUCCESS'>('REQUEST');
  const [phoneNumber, setPhoneNumber] = useState('');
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
   * Step 1: Send OTP via SMS to Mobile Number ONLY
   */
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const cleanPhone = phoneNumber.trim().replace(/[\s\-()]/g, '');
    if (!cleanPhone) {
      setError('Please enter your registered mobile number.');
      return;
    }

    // Sri Lankan mobile number validation (e.g. 0771234567 or +94771234567)
    const phoneRegex = /^(\+94|0)?7[0124-8]\d{7}$/;
    if (!phoneRegex.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Sri Lankan mobile number (e.g. 077 123 4567 or +94771234567).');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(cleanPhone);
      setMaskedPhone(res.data?.maskedPhone || null);
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setSuccessNotice(res.message || 'A 6-digit verification code has been dispatched via SMS to your mobile.');
      setStep('VERIFY_AND_RESET');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Resend OTP via SMS with cooldown
   */
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setError(null);
    try {
      const cleanPhone = phoneNumber.trim().replace(/[\s\-()]/g, '');
      const res = await authApi.forgotPassword(cleanPhone);
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setSuccessNotice('A new 6-digit verification code has been dispatched to your mobile number via SMS.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to resend code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  /**
   * Step 2: Verify SMS OTP and Reset Password
   */
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit numeric verification code received on your phone via SMS.');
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
      const cleanPhone = phoneNumber.trim().replace(/[\s\-()]/g, '');
      await authApi.resetPasswordWithOtp({
        phoneNumber: cleanPhone,
        identifier: cleanPhone,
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
      <div className="space-y-4 text-center py-6 animate-in fade-in zoom-in-95 duration-200 font-['Poppins',sans-serif]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h3 className="text-2xl font-extrabold text-slate-900">Password Reset Complete!</h3>
        <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
          Your account password has been updated securely. You can now log in to the EnglishGate LMS using your new password.
        </p>
        <div className="pt-2">
          <Link href="/login">
            <Button className="w-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] hover:from-[#1d4ed8] hover:to-[#2563eb] text-white font-bold h-11 text-xs gap-1.5 shadow-md">
              <span>Proceed to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          {step === 'REQUEST' ? 'Reset Password via SMS' : 'Verify Mobile OTP'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 leading-relaxed">
          {step === 'REQUEST'
            ? 'Enter your registered mobile number to receive a 6-digit password reset OTP code via SMS.'
            : 'Enter the 6-digit verification code sent to your mobile phone and create your new secure password.'}
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      {successNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs text-emerald-800 flex items-start gap-2.5 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span className="font-semibold">{successNotice}</span>
        </div>
      )}

      {/* STEP 1: REQUEST SMS OTP (MOBILE NUMBER ONLY) */}
      {step === 'REQUEST' && (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <Input
            label="Registered Mobile Number"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="e.g. 077 123 4567 or +94771234567"
            helperText="We will send a 6-digit OTP code directly to this mobile number via SMS"
            required
            rightElement={<Smartphone className="h-4 w-4 text-slate-400" />}
          />

          <Button
            type="submit"
            isLoading={loading}
            className="w-full h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 transition-all"
          >
            <span>Send OTP via SMS</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </form>
      )}

      {/* STEP 2: VERIFY OTP & RESET PASSWORD */}
      {step === 'VERIFY_AND_RESET' && (
        <form onSubmit={handleResetPassword} className="space-y-5">
          {/* Target Number Banner */}
          <div className="rounded-xl border border-indigo-100 bg-[#f9faff] p-3.5 flex items-center justify-between text-xs text-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#2563eb] shrink-0" />
              <span>
                OTP sent to: <strong>{maskedPhone || phoneNumber}</strong>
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
              className="text-[11px] font-bold text-[#c9182b] hover:underline cursor-pointer"
            >
              Change Mobile
            </button>
          </div>

          {/* 6-Digit SMS OTP Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-700">6-Digit Verification Code</label>
              <div className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>Expires in: {formatTime(otpTimer)}</span>
              </div>
            </div>
            <Input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="• • • • • •"
              className="tracking-[0.25em] sm:tracking-[0.4em] text-center font-mono text-base sm:text-lg font-bold h-12"
              required
            />
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={resendCooldown > 0 || resendLoading}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] hover:text-[#4b54dc] disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <RotateCw className={`h-3 w-3 ${resendLoading ? 'animate-spin' : ''}`} />
                {resendCooldown > 0 ? `Resend SMS OTP in ${resendCooldown}s` : 'Resend SMS Code'}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <Input
              label="New Secure Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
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

            {/* Password Security Checklist */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
                <span>Password Requirements:</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
                <div className={`flex items-center gap-1 ${passwordChecks.length ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {passwordChecks.length ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
                  <span>8+ characters</span>
                </div>
                <div className={`flex items-center gap-1 ${passwordChecks.hasUpper ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {passwordChecks.hasUpper ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
                  <span>Uppercase (A-Z)</span>
                </div>
                <div className={`flex items-center gap-1 ${passwordChecks.hasLower ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {passwordChecks.hasLower ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
                  <span>Lowercase (a-z)</span>
                </div>
                <div className={`flex items-center gap-1 ${passwordChecks.hasNumber ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {passwordChecks.hasNumber ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
                  <span>Number (0-9)</span>
                </div>
                <div className={`col-span-2 flex items-center gap-1 ${passwordChecks.hasSpecial ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {passwordChecks.hasSpecial ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
                  <span>Special character (@$!%*?&_-#)</span>
                </div>
              </div>
            </div>

            <Input
              label="Confirm New Password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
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
              <p className="text-[11px] text-[#c9182b] flex items-center gap-1 font-medium">
                <X className="h-3 w-3" /> Passwords do not match
              </p>
            )}
          </div>

          <Button
            type="submit"
            isLoading={loading}
            disabled={!password || !confirmPassword || !isPasswordValid || password !== confirmPassword || otp.length !== 6}
            className="w-full h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 transition-all"
          >
            <span>Reset Password</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </form>
      )}

      {/* Back to Login */}
      <div className="border-t border-slate-100 pt-4 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:text-[#4b54dc] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}
