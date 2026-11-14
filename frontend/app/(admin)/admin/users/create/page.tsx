'use client';

import React, { useState } from 'react';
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
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ProfilePictureUploader } from '@/components/common/profile-picture-uploader';

function CreateUserContent() {
  const router = useRouter();

  const [role, setRole] = useState<UserRole>('TEACHER');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    profileImage: '',
    // Teacher specific
    specialization: '',
    bio: '',
    // Student specific
    isidNumber: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validations with meaningful error messages
    if (!formData.firstName.trim() || formData.firstName.trim().length < 2) {
      setError('First name must be at least 2 characters.');
      return;
    }
    if (!formData.lastName.trim() || formData.lastName.trim().length < 2) {
      setError('Last name must be at least 2 characters.');
      return;
    }
    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      setError('Please provide a valid email address (e.g., name@example.com).');
      return;
    }
    const cleanPhone = formData.phoneNumber.trim().replace(/[\s\-()]/g, '');
    if (!cleanPhone || cleanPhone.length < 9) {
      setError('Please provide a valid Sri Lankan mobile number (e.g. 0771234567 or +94771234567).');
      return;
    }
    if (!formData.password || formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/\d/.test(formData.password) ||
      !/[!@#$%^&*(),.?":{}|<>]/.test(formData.password)
    ) {
      setError(
        'Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character (!@#$%^&*).'
      );
      return;
    }
    if (role === 'STUDENT' && !formData.isidNumber.trim()) {
      setError('ISID Number is required for student registration.');
      return;
    }

    setLoading(true);

    try {
      const payload: Parameters<typeof usersApi.createUser>[0] = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        password: formData.password,
        role,
        gender: formData.gender,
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
        };
      }

      const res = await usersApi.createUser(payload);
      setCreatedCode((res.data as any)?.userCode || null);
      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/users');
      }, 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create user account. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[
        { label: 'Admin Dashboard', href: '/admin/dashboard' },
        { label: 'User Directory', href: '/admin/users' },
        { label: 'Create Account' },
      ]}
      title="Create New User Account"
      subtitle="Provision verified staff or student accounts with assigned roles."
      action={
        <Link href="/admin/users">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Directory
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
              <h3 className="text-xl font-bold text-slate-900">User Account Created Successfully!</h3>
              {createdCode && (
                <div className="mx-auto max-w-xs rounded-lg bg-blue-50 border border-blue-200 p-2.5 text-center">
                  <p className="text-[11px] text-blue-800 font-semibold uppercase tracking-wider">Assigned User ID</p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-blue-950">{createdCode}</p>
                </div>
              )}
              <p className="text-sm text-slate-600">Redirecting to the user directory...</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Assign institute role and specify personal and operational attributes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && <ErrorMessage message={error} className="mb-4" />}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Select
                  label="Institute Account Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  options={[
                    { value: 'TEACHER', label: 'Faculty Teacher' },
                    { value: 'CENTER_MANAGER', label: 'Center Branch Manager' },
                    { value: 'STUDENT', label: 'Student Learner' },
                    { value: 'ADMIN', label: 'System Administrator' },
                  ]}
                />

                <ProfilePictureUploader
                  currentImage={formData.profileImage}
                  onImageChange={(img) => setFormData((prev) => ({ ...prev, profileImage: img }))}
                />

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="First Name"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="e.g. Ruwan"
                    required
                  />
                  <Input
                    label="Last Name"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="e.g. Fernando"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Email Address"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="ruwan.fernando@englishgate.lk"
                    required
                  />
                  <Input
                    label="Mobile Number (SL)"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="0771234567"
                    helperText="e.g. 077 123 4567"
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
                    label="Initial Password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    helperText="Min. 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol"
                    required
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
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Student Profile Info</h4>
                    <Input
                      label="ISID Number"
                      name="isidNumber"
                      value={formData.isidNumber}
                      onChange={handleChange}
                      placeholder="e.g. ISID-2026-001"
                      required
                    />
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-3">
                  <Link href="/admin/users">
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" isLoading={loading}>
                    Create Account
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
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <CreateUserContent />
    </ProtectedRoute>
  );
}

