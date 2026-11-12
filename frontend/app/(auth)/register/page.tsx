'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { useAuth } from '@/hooks/use-auth';
import { CheckCircle2, Eye, EyeOff, Check, X } from 'lucide-react';

export default function StudentRegisterPage() {
  const router = useRouter();
  const { registerStudent } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    address: '',
    birthday: '',
    isidNumber: '',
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

  // Calculate birthday limits (min 5 years old, max 100 years old)
  const now = new Date();
  const maxBirthdayDate = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());
  const minBirthdayDate = new Date(now.getFullYear() - 100, now.getMonth(), now.getDate());
  const maxBirthday = maxBirthdayDate.toISOString().split('T')[0];
  const minBirthday = minBirthdayDate.toISOString().split('T')[0];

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

    // Live validation for birthday
    if (name === 'birthday' && value) {
      const selected = new Date(value);
      if (isNaN(selected.getTime())) {
        setFieldErrors((prev) => ({ ...prev, birthday: 'Please select a valid date' }));
      } else if (selected > now) {
        setFieldErrors((prev) => ({ ...prev, birthday: 'Date of birth cannot be a future date' }));
      } else if (selected > maxBirthdayDate) {
        setFieldErrors((prev) => ({
          ...prev,
          birthday: 'Student must be at least 5 years old to register',
        }));
      } else if (selected < minBirthdayDate) {
        setFieldErrors((prev) => ({
          ...prev,
          birthday: 'Please enter a realistic birth year (maximum age 100)',
        }));
      }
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
      errors.birthday = 'Date of birth is required';
    } else {
      const selected = new Date(formData.birthday);
      if (selected > now) {
        errors.birthday = 'Date of birth cannot be a future date';
      } else if (selected > maxBirthdayDate) {
        errors.birthday = 'Student must be at least 5 years old to register';
      } else if (selected < minBirthdayDate) {
        errors.birthday = 'Please enter a realistic birth year';
      }
    }

    if (!formData.isidNumber.trim()) {
      errors.isidNumber = 'ISID number is required (e.g. ISID-2026-001)';
    }

    if (!formData.address.trim() || formData.address.trim().length < 3) {
      errors.address = 'Permanent address is required (at least 3 characters)';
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
      const registeredUser = await registerStudent(formData);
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
            <Input
              label="Date of Birth"
              type="date"
              name="birthday"
              value={formData.birthday}
              onChange={handleChange}
              max={maxBirthday}
              min={minBirthday}
              helperText="Must be at least 5 years old"
              error={fieldErrors.birthday}
              required
            />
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
          </div>

          <Input
            label="ISID NO / School Reference"
            name="isidNumber"
            value={formData.isidNumber}
            onChange={handleChange}
            placeholder="e.g. EG-ISID-2026 or NIC / School ID"
            error={fieldErrors.isidNumber}
            required
          />
        </div>

        {/* Section 2 */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-900 text-[10px]">2</span>
            Contact & Location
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

          <Input
            label="Residential Address"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="No. 12, Galle Road, Colombo 03"
            error={fieldErrors.address}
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
