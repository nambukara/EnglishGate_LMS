'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { useAuth } from '@/hooks/use-auth';
import { CheckCircle2, Eye, EyeOff, Check, X, ShieldCheck, Calendar } from 'lucide-react';
import { calculateAge, isUnder18 } from '@/lib/age';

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
    isidNumber: '',
    parentName: '',
    parentPhone: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [assignedUserCode, setAssignedUserCode] = useState<string | null>(null);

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

    if (!formData.isidNumber.trim()) {
      errors.isidNumber = 'ISID number is required (e.g. ISID-2026-001)';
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      setGeneralError('Please resolve the errors highlighted below before proceeding.');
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
        birthday: formData.birthday,
        isidNumber: formData.isidNumber.trim(),
        parentName: formData.parentName.trim() || undefined,
        parentPhone: formData.parentPhone.trim() || undefined,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      };
      const registeredUser = await registerStudent(payload);
      setAssignedUserCode(registeredUser.userCode || 'STU-260001');
      setSuccess(true);
      setTimeout(() => {
        router.push('/student/dashboard');
      }, 3000);
    } catch (err: unknown) {
      const errorObj = err as { message?: string; errors?: Array<{ field?: string; message?: string }> };
      const message = errorObj?.message || 'Registration failed. Please review your details and try again.';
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

  const studentAge = calculateAge(formData.birthday);
  const isMinor = studentAge !== null && studentAge < 18;

  if (success) {
    return (
      <div className="space-y-4 text-center py-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900">Registration Successful!</h3>
        {assignedUserCode && (
          <div className="mx-auto max-w-sm rounded-xl bg-blue-50 border-2 border-blue-200 p-4 text-center shadow-sm">
            <p className="text-xs text-blue-800 font-semibold uppercase tracking-wider">Your Official Student ID</p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-blue-950">{assignedUserCode}</p>
            <p className="mt-1.5 text-xs text-blue-700 font-medium">
              Please write down this ID. Use it with your password to sign in.
            </p>
          </div>
        )}
        <p className="text-xs text-slate-500">
          Welcome to EnglishGate Institute. Redirecting you to your student dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Student Registration</h2>
        <p className="mt-1 text-xs text-slate-500">
          Enroll with EnglishGate Hybrid Learning Institute (Sri Lanka). You will receive an official student ID (<span className="font-mono font-semibold text-blue-900">STU-26xxxx</span>) upon registration.
        </p>
      </div>

      {generalError && <ErrorMessage message={generalError} />}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Section 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-900 text-[10px]">1</span>
            Personal & Academic Information
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="First Name"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="e.g. Kasun"
              error={fieldErrors.firstName}
              required
            />
            <Input
              label="Last Name"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="e.g. Perera"
              error={fieldErrors.lastName}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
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
            />
            <Input
              label="ISID Number"
              name="isidNumber"
              value={formData.isidNumber}
              onChange={handleChange}
              placeholder="e.g. ISID-2026-001"
              error={fieldErrors.isidNumber}
              required
            />
          </div>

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
            />
          </div>

          {/* Under 18: Mandatory Parent / Guardian Contact Details */}
          {isMinor && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3 shadow-xs animate-in fade-in duration-200">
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
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 2 */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-900 text-[10px]">2</span>
            Contact & Communication
          </div>
          <Input
            label="Email Address"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="kasun.perera@example.lk"
            error={fieldErrors.email}
            required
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
          />
        </div>

        {/* Section 3 */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-900 text-[10px]">3</span>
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
          <Input
            label="Confirm Password"
            type={showConfirmPassword ? 'text' : 'password'}
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            error={fieldErrors.confirmPassword}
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
          </div>
        </div>

        {/* Live Password Requirements Checklist */}
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] space-y-1">
          <p className="font-semibold text-slate-700">Password Requirements:</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-500">
            <span className={`flex items-center gap-1 ${passwordChecks.length ? 'text-emerald-700 font-medium' : ''}`}>
              {passwordChecks.length ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              At least 8 characters
            </span>
            <span className={`flex items-center gap-1 ${passwordChecks.hasUpper ? 'text-emerald-700 font-medium' : ''}`}>
              {passwordChecks.hasUpper ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              1 uppercase letter (A-Z)
            </span>
            <span className={`flex items-center gap-1 ${passwordChecks.hasLower ? 'text-emerald-700 font-medium' : ''}`}>
              {passwordChecks.hasLower ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              1 lowercase letter (a-z)
            </span>
            <span className={`flex items-center gap-1 ${passwordChecks.hasNumber ? 'text-emerald-700 font-medium' : ''}`}>
              {passwordChecks.hasNumber ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              1 numeric digit (0-9)
            </span>
            <span className={`flex items-center gap-1 col-span-2 ${passwordChecks.hasSpecial ? 'text-emerald-700 font-medium' : ''}`}>
              {passwordChecks.hasSpecial ? <Check className="h-3 w-3 text-emerald-600" /> : <X className="h-3 w-3 text-slate-400" />}
              1 special character (@, $, !, %, *, ?, &, _, -, #)
            </span>
          </div>
        </div>

        <Button type="submit" isLoading={loading} className="w-full mt-2">
          Complete Registration
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-3 text-center text-xs text-slate-500">
        Already registered?{' '}
        <Link href="/login" className="font-semibold text-blue-900 hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
}
