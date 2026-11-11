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

function CreateUserContent() {
  const router = useRouter();

  const [role, setRole] = useState<UserRole>('TEACHER');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: 'Password@EG2026!',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    address: '',
    birthday: '',
    // Teacher specific
    specialization: 'IELTS Academic, Spoken English',
    bio: '',
    hourlyRateLKR: '3500',
    // Center manager specific
    branchCode: 'EG-CMB-01',
    centerName: 'Colombo Main Center',
    // Student specific
    isidNumber: '',
    learningMode: 'hybrid' as 'physical' | 'online' | 'hybrid',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: Parameters<typeof usersApi.createUser>[0] = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        password: formData.password,
        role,
        gender: formData.gender,
        address: formData.address || undefined,
        birthday: formData.birthday || undefined,
      };

      if (role === 'TEACHER') {
        payload.teacherProfile = {
          specialization: formData.specialization.split(',').map((s) => s.trim()),
          bio: formData.bio || undefined,
          hourlyRateLKR: parseFloat(formData.hourlyRateLKR) || 0,
        };
      } else if (role === 'CENTER_MANAGER') {
        payload.centerManagerProfile = {
          branchCode: formData.branchCode,
          centerName: formData.centerName,
        };
      } else if (role === 'STUDENT') {
        payload.studentProfile = {
          isidNumber: formData.isidNumber || undefined,
          learningMode: formData.learningMode,
        };
      }

      const res = await usersApi.createUser(payload);
      setCreatedCode((res.data as any)?.userCode || null);
      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/users');
      }, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create user account');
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
                      placeholder="IELTS, Spoken English, Grammar"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Hourly Rate (LKR)"
                        name="hourlyRateLKR"
                        type="number"
                        value={formData.hourlyRateLKR}
                        onChange={handleChange}
                      />
                      <Input
                        label="Academic Bio"
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        placeholder="M.A. in English Linguistics"
                      />
                    </div>
                  </div>
                )}

                {role === 'CENTER_MANAGER' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Center Branch Info</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Branch Code"
                        name="branchCode"
                        value={formData.branchCode}
                        onChange={handleChange}
                        placeholder="EG-CMB-01"
                        required
                      />
                      <Input
                        label="Center Facility Name"
                        name="centerName"
                        value={formData.centerName}
                        onChange={handleChange}
                        placeholder="Colombo City Center"
                        required
                      />
                    </div>
                  </div>
                )}

                {role === 'STUDENT' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Student Enrollment Info</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="ISID Number"
                        name="isidNumber"
                        value={formData.isidNumber}
                        onChange={handleChange}
                        placeholder="EG-ISID-2026"
                      />
                      <Select
                        label="Learning Mode"
                        name="learningMode"
                        value={formData.learningMode}
                        onChange={handleChange}
                        options={[
                          { value: 'hybrid', label: 'Hybrid (Physical + Online)' },
                          { value: 'online', label: 'Online Only (Zoom)' },
                          { value: 'physical', label: 'Physical Center Only' },
                        ]}
                      />
                    </div>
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

