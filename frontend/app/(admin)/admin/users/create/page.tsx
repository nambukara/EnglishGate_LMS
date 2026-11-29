'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { usersApi } from '@/services/users';
import { UserRole } from '@/types';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ProfilePictureUploader } from '@/components/common/profile-picture-uploader';
import { calculateAge, isUnder18 } from '@/lib/age';
import { useAuth } from '@/hooks/use-auth';

function CreateUserContent() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const isCenterManager = currentUser?.role === 'CENTER_MANAGER';

  const [role, setRole] = useState<UserRole>('STUDENT');

  useEffect(() => {
    if (isCenterManager) {
      setRole('STUDENT');
    }
  }, [isCenterManager]);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    address: '',
    birthday: '',
    profileImage: '',
    // Teacher specific
    specialization: '',
    bio: '',
    // Student specific
    isidNumber: '',
    learningMode: isCenterManager ? 'physical' : 'hybrid',
    parentName: '',
    parentPhone: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required.';
    } else if (formData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters.';
    }

    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required.';
    } else if (formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errors.email = 'Please provide a valid email address (e.g. name@example.com).';
    }

    const cleanPhone = formData.phoneNumber.trim().replace(/[\s\-()]/g, '');
    const isSLPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanPhone);
    if (!cleanPhone) {
      errors.phoneNumber = 'Mobile phone number is required.';
    } else if (!isSLPhone && cleanPhone.length < 9) {
      errors.phoneNumber = 'Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567).';
    }

    if (formData.password.trim()) {
      if (formData.password.length < 8) {
        errors.password = 'Password must be at least 8 characters long.';
      } else if (
        !/[A-Z]/.test(formData.password) ||
        !/[a-z]/.test(formData.password) ||
        !/\d/.test(formData.password) ||
        !/[!@#$%^&*(),.?":{}|<>]/.test(formData.password)
      ) {
        errors.password =
          'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character (!@#$%^&*).';
      }
    }

    if (formData.birthday) {
      const bDate = new Date(formData.birthday);
      if (isNaN(bDate.getTime()) || bDate >= new Date()) {
        errors.birthday = 'Please select a valid date of birth in the past.';
      }
    }

    if (role === 'STUDENT') {
      const calculatedAge = calculateAge(formData.birthday);
      if (calculatedAge !== null && calculatedAge < 18) {
        if (!formData.parentName.trim()) {
          errors.parentName = 'Parent or guardian full name is required for minor students under 18.';
        } else if (formData.parentName.trim().length < 2) {
          errors.parentName = 'Parent name must be at least 2 characters.';
        }

        const cleanParentPhone = formData.parentPhone.trim().replace(/[\s\-()]/g, '');
        const isSLParentPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanParentPhone);
        if (!cleanParentPhone) {
          errors.parentPhone = 'Parent contact number is required for students under 18.';
        } else if (!isSLParentPhone && cleanParentPhone.length < 9) {
          errors.parentPhone = 'Please provide a valid Sri Lankan contact number for parent (e.g. 077 123 4567).';
        }
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      setError('Please review and correct the highlighted fields before submitting.');
      return;
    }

    setLoading(true);

    try {
      const plainPassword = formData.password.trim() || formData.phoneNumber.trim();
      const payload: Parameters<typeof usersApi.createUser>[0] = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        password: plainPassword,
        role,
        gender: formData.gender,
        address: formData.address.trim() || undefined,
        birthday: formData.birthday || undefined,
        profileImage: formData.profileImage || undefined,
      };

      if (role === 'TEACHER') {
        payload.teacherProfile = {
          specialization: formData.specialization
            ? formData.specialization.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
          bio: formData.bio.trim() || undefined,
        };
      } else if (role === 'STUDENT') {
        payload.studentProfile = {
          isidNumber: formData.isidNumber.trim() || undefined,
          learningMode: formData.learningMode as any,
          registrationType: isCenterManager ? 'PHYSICAL' : 'ONLINE',
          parentName: formData.parentName.trim() || undefined,
          parentPhone: formData.parentPhone.trim() || undefined,
        };
      }

      const res = await usersApi.createUser(payload);
      setCreatedCode((res.data as any)?.userCode || null);
      setSuccess(true);
      setTimeout(() => {
        router.push(isCenterManager ? '/center-manager/students' : '/admin/users');
      }, 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create user account. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  const backUrl = isCenterManager ? '/center-manager/students' : '/admin/users';

  return (
    <DashboardLayout
      currentRole={isCenterManager ? 'CENTER_MANAGER' : 'ADMIN'}
      breadcrumbs={
        isCenterManager
          ? [
              { label: 'Branch Operations', href: '/center-manager/dashboard' },
              { label: 'Branch Student Learners', href: '/center-manager/students' },
              { label: 'Register Student' },
            ]
          : [
              { label: 'Admin Dashboard', href: '/admin/dashboard' },
              { label: 'User Directory', href: '/admin/users' },
              { label: 'Create Account' },
            ]
      }
      title={isCenterManager ? 'Register New Student' : 'Create New User Account'}
      subtitle={
        isCenterManager
          ? 'Register and enroll on-premise physical or hybrid students for your branch.'
          : 'Provision verified staff or student accounts with assigned roles and credentials.'
      }
      action={
        <Link href={backUrl}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {isCenterManager ? 'Back to Students' : 'Back to Directory'}
          </Button>
        </Link>
      }
    >
      <div className="mx-auto max-w-3xl">
        {success ? (
          <Card>
            <CardContent className="p-8 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {role === 'STUDENT' ? 'Student Registered Successfully!' : 'User Account Created Successfully!'}
              </h3>
              {createdCode && (
                <div className="mx-auto max-w-xs rounded-lg bg-blue-50 border border-blue-200 p-2.5 text-center">
                  <p className="text-[11px] text-blue-800 font-semibold uppercase tracking-wider">
                    Assigned {role === 'STUDENT' ? 'Student ID' : 'User ID'}
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-blue-950">{createdCode}</p>
                </div>
              )}
              <p className="text-sm text-slate-600">
                Redirecting to {isCenterManager ? 'branch students...' : 'the user directory...'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                {isCenterManager
                  ? 'Specify physical student learner attributes and contact information.'
                  : 'Assign institute role and specify personal and operational attributes.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && <ErrorMessage message={error} className="mb-4" />}

              <form onSubmit={handleSubmit} className="space-y-4">
                {isCenterManager ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Account Role</label>
                    <input
                      disabled
                      value="Student Learner (Physical Branch Registration)"
                      className="flex h-10 w-full rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-blue-950 cursor-not-allowed"
                    />
                  </div>
                ) : (
                  <Select
                    label="Institute Account Role *"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value as UserRole);
                      if (fieldErrors.role) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.role;
                          return next;
                        });
                      }
                    }}
                    error={fieldErrors.role}
                    required
                    options={[
                      { value: 'STUDENT', label: 'Student Learner' },
                      { value: 'TEACHER', label: 'Faculty Teacher' },
                      { value: 'CENTER_MANAGER', label: 'Center Branch Manager' },
                      { value: 'ADMIN', label: 'System Administrator' },
                    ]}
                  />
                )}

                <ProfilePictureUploader
                  currentImage={formData.profileImage}
                  onImageChange={(img) => setFormData((prev) => ({ ...prev, profileImage: img }))}
                />

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="First Name *"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="e.g. Ruwan"
                    error={fieldErrors.firstName}
                    required
                  />
                  <Input
                    label="Last Name *"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="e.g. Fernando"
                    error={fieldErrors.lastName}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Email Address *"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="ruwan.fernando@englishgate.lk"
                    error={fieldErrors.email}
                    required
                  />
                  <Input
                    label="Mobile Number (SL) *"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="0771234567"
                    helperText="Sri Lankan format (e.g. 077 123 4567)"
                    error={fieldErrors.phoneNumber}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Gender *"
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    error={fieldErrors.gender}
                    required
                    options={[
                      { value: 'MALE', label: 'Male' },
                      { value: 'FEMALE', label: 'Female' },
                      { value: 'OTHER', label: 'Other' },
                    ]}
                  />
                  <Input
                    label="Initial Password (Optional)"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Leave blank to use phone number"
                    helperText="Default is mobile phone number. Or set custom password (min. 8 chars, uppercase, lowercase, number, symbol)."
                    error={fieldErrors.password}
                  />
                </div>

                {/* Residential Address */}
                <Input
                  label="Residential Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="e.g. No. 124/B, Galle Road, Colombo 03"
                  helperText="Permanent or home address"
                  error={fieldErrors.address}
                />

                {/* Birthday Field with Live Age Indicator */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700 tracking-tight">
                      Date of Birth (Birthday)
                    </label>
                    {calculateAge(formData.birthday) !== null && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isUnder18(formData.birthday)
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {isUnder18(formData.birthday)
                          ? `Age: ${calculateAge(formData.birthday)} yrs (Minor < 18)`
                          : `Age: ${calculateAge(formData.birthday)} yrs (Adult 18+)`}
                      </span>
                    )}
                  </div>
                  <Input
                    type="date"
                    name="birthday"
                    value={formData.birthday}
                    onChange={handleChange}
                    error={fieldErrors.birthday}
                  />
                </div>

                {/* Role Specific Fields */}
                {role === 'TEACHER' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Teacher Profile Info</h4>
                    <Input
                      label="Specializations (Comma separated)"
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleChange}
                      placeholder="e.g. IELTS, Spoken English, Grammar"
                    />
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Academic Bio</label>
                      <textarea
                        rows={3}
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        placeholder="Enter teacher qualifications and academic background..."
                        className="flex w-full rounded-md border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                      />
                    </div>
                  </div>
                )}

                {role === 'STUDENT' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Student Profile Info</h4>
                      {isUnder18(formData.birthday) && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          Minor Student (Parent Required)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="ISID Number (Optional)"
                        name="isidNumber"
                        value={formData.isidNumber}
                        onChange={handleChange}
                        placeholder="e.g. ISID-2026-001 (Optional)"
                        error={fieldErrors.isidNumber}
                      />

                      <Select
                        label="Learning Mode"
                        name="learningMode"
                        value={formData.learningMode}
                        onChange={handleChange}
                        options={[
                          { value: 'physical', label: 'Physical (On-Premise Branch Attendance)' },
                          { value: 'online', label: 'Online (Zoom Virtual Classrooms)' },
                          { value: 'hybrid', label: 'Hybrid (Both Physical & Online)' },
                        ]}
                      />
                    </div>

                    {/* Parent details: Required if under 18, optional if adult */}
                    <div className={`pt-2 border-t border-slate-200 space-y-3 ${
                      isUnder18(formData.birthday) ? 'bg-amber-50/60 p-3 rounded-lg border border-amber-200' : ''
                    }`}>
                      <div className="space-y-0.5">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          <span>Parent / Guardian Information</span>
                          {isUnder18(formData.birthday) && <span className="text-rose-500 font-bold">* (Mandatory for &lt; 18)</span>}
                        </label>
                        <p className="text-[11px] text-slate-500">
                          {isUnder18(formData.birthday)
                            ? 'Student is under 18 years of age. Emergency and academic contact must be registered.'
                            : 'Optional parent or guardian contact details.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          label={isUnder18(formData.birthday) ? 'Parent Full Name *' : 'Parent Full Name'}
                          name="parentName"
                          value={formData.parentName}
                          onChange={handleChange}
                          placeholder="e.g. Nimal Perera"
                          error={fieldErrors.parentName}
                          required={isUnder18(formData.birthday)}
                        />
                        <Input
                          label={isUnder18(formData.birthday) ? 'Parent Contact Number *' : 'Parent Contact Number'}
                          name="parentPhone"
                          value={formData.parentPhone}
                          onChange={handleChange}
                          placeholder="0771234567"
                          helperText="Sri Lankan mobile format (e.g. 077 123 4567)"
                          error={fieldErrors.parentPhone}
                          required={isUnder18(formData.birthday)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-3">
                  <Link href={backUrl}>
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" isLoading={loading}>
                    {role === 'STUDENT' ? 'Register Student' : 'Create Account'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function CreateUserPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'CENTER_MANAGER']}>
      <CreateUserContent />
    </ProtectedRoute>
  );
}