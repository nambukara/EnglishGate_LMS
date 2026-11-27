'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { authApi } from '@/services/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Check,
  X,
  ShieldCheck,
  Calendar,
  Mail,
  Phone,
  RotateCw,
  ArrowLeft,
  Clock,
  Sparkles,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import { calculateAge, isUnder18 } from '@/lib/age';
import { instituteConfig } from '@/config/institute.config';

export default function StudentRegisterPage() {
  const router = useRouter();
  const { registerStudent } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    birthday: '',
    address: '',
    isidNumber: '',
    learningMode: 'online' as 'online' | 'physical' | 'hybrid',
    parentName: '',
    parentPhone: '',
    password: '',
    confirmPassword: '',
  });

  const [step, setStep] = useState<'FORM' | 'OTP'>('FORM');
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(600); // 10 minutes
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [assignedUserCode, setAssignedUserCode] = useState<string | null>(null);

  // Timer countdown effect for OTP expiry and resend cooldown
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (step === 'OTP' && (otpTimer > 0 || resendCooldown > 0)) {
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
    length: formData.password.length >= 8,
    hasUpper: /[A-Z]/.test(formData.password),
    hasLower: /[a-z]/.test(formData.password),
    hasNumber: /[0-9]/.test(formData.password),
    hasSpecial: /[@$!%*?&_\-#]/.test(formData.password),
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear field-level error when user modifies the field
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.firstName.trim() || formData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters';
    }

    if (!formData.lastName.trim() || formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters';
    }

    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      errors.email = 'Please provide a valid email address (e.g. name@example.com)';
    }

    const cleanPhone = formData.phoneNumber.replace(/[\s\-]/g, '');
    const isSLPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanPhone);
    if (!formData.phoneNumber.trim() || !isSLPhone) {
      errors.phoneNumber = 'Enter a valid Sri Lankan mobile number (e.g. 077 123 4567 or +94771234567)';
    }

    if (!formData.birthday) {
      errors.birthday = 'Please select your date of birth';
    } else {
      const bDate = new Date(formData.birthday);
      if (isNaN(bDate.getTime()) || bDate >= new Date()) {
        errors.birthday = 'Please select a valid date of birth in the past';
      } else {
        const studentAge = calculateAge(formData.birthday);
        if (studentAge !== null && studentAge < 18) {
          if (!formData.parentName.trim() || formData.parentName.trim().length < 2) {
            errors.parentName = 'Parent or Guardian full name is required for students under 18';
          }
          const cleanParentPhone = formData.parentPhone.replace(/[\s\-]/g, '');
          const isSLParentPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanParentPhone);
          if (!formData.parentPhone.trim() || !isSLParentPhone) {
            errors.parentPhone = 'Valid Sri Lankan contact number for parent/guardian is required (e.g. 077 123 4567)';
          }
        }
      }
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (
      formData.password.length < 8 ||
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password) ||
      !/[@$!%*?&_\-#]/.test(formData.password)
    ) {
      errors.password = 'Password must meet all 5 security requirements below';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please re-enter your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match. Please verify both passwords match exactly.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Step 1: Validate registration form and send 6-digit OTP
   */
  const handleInitiateVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      setGeneralError('Please resolve the errors highlighted below before proceeding.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.sendRegistrationOtp({
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        firstName: formData.firstName.trim(),
      });

      setStep('OTP');
      setOtp('');
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setOtpSentMessage(res.message || 'A 6-digit verification code has been dispatched to your mobile and email.');
    } catch (err: unknown) {
      const errorObj = err as { message?: string; errors?: Array<{ field?: string; message?: string }> };
      const message = errorObj?.message || 'Failed to send verification code. Please check your details and try again.';
      setGeneralError(message);

      const serverFieldErrors: Record<string, string> = {};
      if (Array.isArray(errorObj?.errors)) {
        errorObj.errors.forEach((e) => {
          if (e.field) serverFieldErrors[e.field] = e.message || 'Invalid value';
        });
      }

      if (message.toLowerCase().includes('email')) {
        serverFieldErrors.email = message;
      }
      if (message.toLowerCase().includes('phone') || message.toLowerCase().includes('mobile')) {
        serverFieldErrors.phoneNumber = message;
      }

      setFieldErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    } finally {
      setLoading(false);
    }
  };

  /**
   * Resend OTP code with cooldown
   */
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading) return;

    setResendLoading(true);
    setGeneralError(null);
    try {
      const res = await authApi.sendRegistrationOtp({
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        firstName: formData.firstName.trim(),
      });
      setOtpTimer(res.data?.expiresInSeconds || 600);
      setResendCooldown(60);
      setOtpSentMessage('A new verification code has been sent to your email and phone.');
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      setGeneralError(errorObj?.message || 'Failed to resend verification code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  /**
   * Step 2: Verify OTP and finalize registration
   */
  const handleVerifyOtpAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setGeneralError('Please enter a valid 6-digit numeric verification code.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        gender: formData.gender,
        address: formData.address.trim() || undefined,
        birthday: formData.birthday,
        isidNumber: formData.isidNumber.trim() || undefined,
        learningMode: formData.learningMode,
        parentName: formData.parentName.trim() || undefined,
        parentPhone: formData.parentPhone.trim() || undefined,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        otp: cleanOtp,
      };

      const registeredUser = await registerStudent(payload);
      setAssignedUserCode(registeredUser.userCode || 'STU-260001');
      setSuccess(true);
      setTimeout(() => {
        router.push('/student/dashboard');
      }, 3000);
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      setGeneralError(errorObj?.message || 'Verification failed. Please check your code or request a new one.');
    } finally {
      setLoading(false);
    }
  };

  const studentAge = calculateAge(formData.birthday);
  const isMinor = studentAge !== null && studentAge < 18;

  // --------------------------------------------------------------------------
  // SUCCESS STATE (Aesthetic Celebration Screen)
  // --------------------------------------------------------------------------
  if (success) {
    return (
      <div className="space-y-6 text-center py-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-100 to-teal-100 text-emerald-600 shadow-lg shadow-emerald-500/15">
          <CheckCircle2 className="h-10 w-10 stroke-[2.2]" />
        </div>

        <div className="space-y-1">
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Registration Successful!
          </h3>
          <p className="text-xs text-slate-500">
            Welcome to {instituteConfig.brand.name}. Your student account has been activated.
          </p>
        </div>

        {assignedUserCode && (
          <div className="mx-auto max-w-sm rounded-3xl bg-gradient-to-br from-indigo-50/90 via-purple-50/50 to-white border-2 border-indigo-200 p-6 text-center shadow-xl shadow-indigo-500/10 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#5c65e8] text-[10px] font-extrabold uppercase tracking-wider border border-indigo-100 shadow-2xs">
              <Sparkles className="h-3 w-3" />
              Official Student ID
            </span>
            <p className="font-mono text-3xl sm:text-4xl font-black text-[#5c65e8] tracking-tight">
              {assignedUserCode}
            </p>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Please note down this ID. Use it together with your password to sign in.
            </p>
          </div>
        )}

        <div className="pt-2">
          <Link href="/student/dashboard">
            <button className="rounded-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white font-bold px-8 py-3 text-xs shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer">
              Go to Student Dashboard Now
            </button>
          </Link>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 2: OTP VERIFICATION
  // --------------------------------------------------------------------------
  if (step === 'OTP') {
    return (
      <div className="space-y-6">
        {/* Stepper Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Step 2: SMS Verification</span>
            <span className="text-[#5c65e8]">100%</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-[#5c65e8]" />
            <div className="flex-1 h-1.5 rounded-full bg-[#5c65e8]" />
          </div>
        </div>

        <div className="border-b border-indigo-50 pb-3 space-y-1">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            Verify Your Identity
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Enter the 6-digit numeric verification code sent to your mobile phone.
          </p>
        </div>

        {generalError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200/90 p-4 text-xs font-medium text-rose-800 flex items-start gap-3 shadow-xs">
            <X className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold">Verification Notice</span>
              <p className="leading-snug text-[11px] text-rose-700">{generalError}</p>
            </div>
          </div>
        )}

        {otpSentMessage && !generalError && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 flex items-center gap-2.5 shadow-2xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{otpSentMessage}</span>
          </div>
        )}

        {/* Dispatch Targets Summary */}
        <div className="rounded-2xl border border-indigo-100 bg-[#f9faff] p-4 space-y-2 text-xs shadow-2xs">
          <p className="font-bold text-slate-700">Code dispatched to:</p>
          <div className="flex flex-col gap-1.5 text-slate-600">
            <div className="flex items-center gap-2 font-mono">
              <Mail className="h-3.5 w-3.5 text-[#5c65e8] shrink-0" />
              <span>{formData.email}</span>
            </div>
            <div className="flex items-center gap-2 font-mono">
              <Phone className="h-3.5 w-3.5 text-[#5c65e8] shrink-0" />
              <span>{formData.phoneNumber}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerifyOtpAndRegister} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block text-center">
              Enter 6-Digit Verification Code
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
                className="w-full max-w-[240px] sm:max-w-[260px] text-center font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.3em] sm:tracking-[0.45em] h-13 sm:h-14 rounded-2xl border-2 border-indigo-200/90 bg-[#f9faff] text-slate-900 shadow-xs focus:border-[#5c65e8] focus:bg-white focus:ring-4 focus:ring-indigo-500/15 transition-all outline-none"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Expires in: <strong className={otpTimer <= 60 ? 'text-rose-600' : 'text-slate-800'}>{formatTime(otpTimer)}</strong>
            </span>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendCooldown > 0 || resendLoading}
              className={`flex items-center gap-1 font-bold transition-colors ${
                resendCooldown > 0 || resendLoading
                  ? 'text-slate-400 cursor-not-allowed'
                  : 'text-[#5c65e8] hover:text-[#4b54dc] hover:underline cursor-pointer'
              }`}
            >
              <RotateCw className={`h-3 w-3 ${resendLoading ? 'animate-spin' : ''}`} />
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
            </button>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              disabled={loading || otp.length !== 6 || otpTimer === 0}
              className="w-full h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{loading ? 'Verifying Code...' : 'Verify & Complete Registration'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('FORM');
                setGeneralError(null);
              }}
              className="w-full h-10 text-xs font-semibold rounded-full border border-indigo-200/80 bg-white hover:bg-indigo-50/50 text-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Edit Registration Details</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 1: REGISTRATION FORM
  // --------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Stepper Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-600">
          <span>Step 1: Student Information</span>
          <span className="text-[#5c65e8]">50%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-[#5c65e8]" />
          <div className="flex-1 h-1.5 rounded-full bg-slate-200" />
        </div>
      </div>

      {/* Header & Step Badge */}
      <div className="border-b border-indigo-50 pb-3.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#5c65e8] text-[11px] font-bold shadow-2xs">
              <Sparkles className="h-3 w-3" />
              <span>New Student Enrollment</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 block">
              Student Registration
            </h2>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-indigo-50 text-[#5c65e8] border border-indigo-200/80 shadow-2xs">
            Step 1 of 2
          </span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Complete the form below to receive your one-time verification code and official Student ID.
        </p>
      </div>

      {generalError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200/90 p-4 text-xs font-medium text-rose-800 flex items-start gap-3 shadow-xs">
          <X className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Registration Alert</span>
            <p className="leading-snug text-[11px] text-rose-700">{generalError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleInitiateVerification} className="space-y-5" noValidate>
        {/* Section 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[#5c65e8] text-[10px] font-black">
              1
            </span>
            Personal & Academic Information
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First Name"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="e.g. Kasun"
              error={fieldErrors.firstName}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
            />
            <Input
              label="Last Name"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="e.g. Perera"
              error={fieldErrors.lastName}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              options={[
                { value: 'MALE', label: 'Male' },
                { value: 'FEMALE', label: 'Female' },
                { value: 'OTHER', label: 'Other' },
              ]}
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] text-xs font-medium"
            />
            <Input
              label="ISID Number (Optional)"
              name="isidNumber"
              value={formData.isidNumber}
              onChange={handleChange}
              placeholder="e.g. ISID-2026-001 (Optional)"
              error={fieldErrors.isidNumber}
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
            />
          </div>

          <Select
            label="Learning Mode"
            name="learningMode"
            value={formData.learningMode}
            onChange={handleChange}
            options={[
              { value: 'online', label: 'Online (Zoom Virtual Classrooms)' },
              { value: 'physical', label: 'Physical (On-Premise Institute Center)' },
              { value: 'hybrid', label: 'Hybrid (Both Online & On-Premise)' },
            ]}
            className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] text-xs font-medium"
          />

          {/* Birthday Field with Live Age Indicator */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Date of Birth (Birthday) <span className="text-red-500">*</span>
              </label>
              {studentAge !== null && (
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isMinor
                      ? 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  }`}
                >
                  {isMinor
                    ? `Age: ${studentAge} yrs • Minor (Under 18)`
                    : `Age: ${studentAge} yrs • Adult (18+)`}
                </span>
              )}
            </div>
            <Input
              type="date"
              name="birthday"
              value={formData.birthday}
              onChange={handleChange}
              error={fieldErrors.birthday}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs font-mono"
            />
          </div>

          {/* Under 18: Mandatory Parent / Guardian Contact Details */}
          {isMinor && (
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/70 to-orange-50/30 p-4 space-y-3 shadow-xs animate-in fade-in duration-200">
              <div className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Parent / Guardian Details (Mandatory for Minor Students)
                  </h4>
                  <p className="text-[11px] text-amber-800/90 mt-0.5">
                    As an applicant under 18 years of age ({studentAge} years old), you must register a parent or legal guardian for institute communications.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Parent / Guardian Full Name"
                  name="parentName"
                  value={formData.parentName}
                  onChange={handleChange}
                  placeholder="e.g. Sunil Silva"
                  error={fieldErrors.parentName}
                  required
                  className="h-10 rounded-xl bg-white border-amber-200 focus:border-amber-500 text-xs"
                />
                <Input
                  label="Parent / Guardian Contact Number"
                  name="parentPhone"
                  value={formData.parentPhone}
                  onChange={handleChange}
                  placeholder="0771234567"
                  helperText="Sri Lankan mobile (e.g. 077 123 4567)"
                  error={fieldErrors.parentPhone}
                  required
                  className="h-10 rounded-xl bg-white border-amber-200 focus:border-amber-500 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 2 */}
        <div className="space-y-3 pt-3 border-t border-indigo-50">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[#5c65e8] text-[10px] font-black">
              2
            </span>
            Contact & Residential Address
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="kasun.perera@example.lk"
              error={fieldErrors.email}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
            />

            <Input
              label="Mobile Number (SL)"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              placeholder="0771234567"
              helperText="Sri Lankan mobile (e.g. 077 123 4567 or +94771234567)"
              error={fieldErrors.phoneNumber}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs font-mono"
            />
          </div>

          <Input
            label="Residential Address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="e.g. No. 124/B, Galle Road, Colombo 03"
            helperText="Permanent or residential address"
            error={fieldErrors.address}
            className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
          />
        </div>

        {/* Section 3 */}
        <div className="space-y-3 pt-3 border-t border-indigo-50">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[#5c65e8] text-[10px] font-black">
              3
            </span>
            Security & Account Password
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a strong password"
              error={fieldErrors.password}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-[#5c65e8] focus:outline-none"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <Input
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter password"
              error={fieldErrors.confirmPassword}
              required
              className="h-10.5 rounded-xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-2 focus:ring-indigo-500/15 focus:bg-white text-xs"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-slate-400 hover:text-[#5c65e8] focus:outline-none"
                  tabIndex={-1}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </div>
        </div>

        {/* Live Password Requirements Checklist */}
        <div className="rounded-2xl bg-[#f9faff] border border-indigo-100/90 p-3.5 text-[11px] space-y-1.5 shadow-2xs">
          <p className="font-bold text-slate-700">Password Security Requirements:</p>
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-x-3 gap-y-1 text-slate-500">
            <span className={`flex items-center gap-1.5 ${passwordChecks.length ? 'text-[#5c65e8] font-bold' : ''}`}>
              {passwordChecks.length ? <Check className="h-3.5 w-3.5 text-[#5c65e8]" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              At least 8 characters
            </span>
            <span className={`flex items-center gap-1.5 ${passwordChecks.hasUpper ? 'text-[#5c65e8] font-bold' : ''}`}>
              {passwordChecks.hasUpper ? <Check className="h-3.5 w-3.5 text-[#5c65e8]" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              1 uppercase letter (A-Z)
            </span>
            <span className={`flex items-center gap-1.5 ${passwordChecks.hasLower ? 'text-[#5c65e8] font-bold' : ''}`}>
              {passwordChecks.hasLower ? <Check className="h-3.5 w-3.5 text-[#5c65e8]" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              1 lowercase letter (a-z)
            </span>
            <span className={`flex items-center gap-1.5 ${passwordChecks.hasNumber ? 'text-[#5c65e8] font-bold' : ''}`}>
              {passwordChecks.hasNumber ? <Check className="h-3.5 w-3.5 text-[#5c65e8]" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              1 numeric digit (0-9)
            </span>
            <span className={`flex items-center gap-1.5 xs:col-span-2 ${passwordChecks.hasSpecial ? 'text-[#5c65e8] font-bold' : ''}`}>
              {passwordChecks.hasSpecial ? <Check className="h-3.5 w-3.5 text-[#5c65e8]" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              1 special character (@, $, !, %, *, ?, &, _, -, #)
            </span>
          </div>
        </div>

        {/* Submit Pill Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Verifying & Sending OTP...</span>
            </div>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              <span>Verify Details & Send SMS OTP</span>
            </>
          )}
        </button>
      </form>

      {/* Footer Navigation */}
      <div className="border-t border-indigo-50 pt-3.5 text-center text-xs text-slate-500">
        Already registered at {instituteConfig.brand.name}?{' '}
        <Link
          href="/login"
          className="font-bold text-[#5c65e8] hover:text-[#4b54dc] hover:underline transition-colors"
        >
          Sign In to Your Account →
        </Link>
      </div>
    </div>
  );
}
