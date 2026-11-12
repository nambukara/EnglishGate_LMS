'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import { formatLKR } from '@/lib/currency';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  GraduationCap,
  Award,
  Save,
  CheckCircle2,
} from 'lucide-react';

function TeacherProfileContent() {
  const { user } = useAuth();
  const [isSaved, setIsSaved] = useState(false);

  const teacherProfile = user?.profile as {
    teacherIdNumber?: string;
    specialization?: string[];
    bio?: string;
    hourlyRateLKR?: number;
  } | undefined;

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    gender: user?.gender || 'MALE',
    birthday: user?.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
    address: user?.address || '',
    specialization: Array.isArray(teacherProfile?.specialization)
      ? teacherProfile.specialization.join(', ')
      : 'English Language Faculty',
    teacherIdNumber: teacherProfile?.teacherIdNumber || user?.userCode || '',
    hourlyRateLKR: teacherProfile?.hourlyRateLKR || 0,
    bio: teacherProfile?.bio || '',
  });

  React.useEffect(() => {
    if (user) {
      const tp = user.profile as any;
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        gender: user.gender || 'MALE',
        birthday: user.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
        address: user.address || '',
        specialization: Array.isArray(tp?.specialization) && tp.specialization.length > 0
          ? tp.specialization.join(', ')
          : 'English Language Faculty',
        teacherIdNumber: tp?.teacherIdNumber || user.userCode || '',
        hourlyRateLKR: tp?.hourlyRateLKR || 0,
        bio: tp?.bio || '',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    setIsSaved(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <DashboardLayout
      currentRole="TEACHER"
      breadcrumbs={[{ label: 'Teacher Portal', href: '/teacher/dashboard' }, { label: 'My Faculty Profile' }]}
      title="Faculty Instructor Profile"
      subtitle="View and manage your academic credentials, teaching specializations, and institute contact details."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Quick Profile Card */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-900 text-3xl font-bold text-white shadow-md">
                {formData.firstName ? formData.firstName[0].toUpperCase() : 'T'}
                {formData.lastName ? formData.lastName[0].toUpperCase() : ''}
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {formData.firstName || 'Teacher'} {formData.lastName || ''}
              </h3>
              <p className="text-xs text-blue-800 font-semibold mt-0.5">{formData.specialization}</p>

              <div className="mt-3 flex justify-center gap-2">
                <Badge variant="success">{user?.status || 'ACTIVE'}</Badge>
                {formData.teacherIdNumber && <Badge variant="outline">{formData.teacherIdNumber}</Badge>}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4 text-left space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="truncate">{formData.email || '—'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span>{formData.phoneNumber || '—'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span className="truncate">{formData.address || '—'}</span>
                </div>
                {formData.hourlyRateLKR > 0 && (
                  <div className="flex items-center gap-2.5">
                    <Award className="h-4 w-4 text-amber-500" />
                    <span>Hourly Rate: {formatLKR(formData.hourlyRateLKR)}/hr</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-blue-900" />
                Teaching Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2 text-slate-600">
              <div className="p-2.5 rounded-md bg-slate-50 border border-slate-100">
                <p className="font-semibold text-slate-900">Institute Academic Assignment</p>
                <p className="text-slate-500">Authorized for live Zoom lectures and course modules in institute database.</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Columns: Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal & Academic Information</CardTitle>
              <CardDescription>
                Updates will be reflected on your official EnglishGate faculty records and course handouts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSaved && (
                <div className="mb-5 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  Profile updated successfully.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">First Name</label>
                    <Input
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      className="mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Last Name</label>
                    <Input
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      className="mt-1"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Email Address (Institute)</label>
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Sri Lankan Mobile (+94)</label>
                    <Input
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      className="mt-1"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Gender</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="mt-1 flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Date of Birth</label>
                    <Input
                      name="birthday"
                      type="date"
                      value={formData.birthday}
                      onChange={handleChange}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Faculty ID</label>
                    <Input
                      name="teacherIdNumber"
                      value={formData.teacherIdNumber}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Permanent Address in Sri Lanka</label>
                  <Input
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Academic Specialization</label>
                  <Input
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Faculty Bio & Teaching Statement</label>
                  <textarea
                    name="bio"
                    rows={4}
                    value={formData.bio}
                    onChange={handleChange}
                    className="mt-1 flex w-full rounded-md border border-slate-300 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div className="flex justify-end pt-3">
                  <Button type="submit" className="gap-2">
                    <Save className="h-4 w-4" />
                    Save Profile Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function TeacherProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <TeacherProfileContent />
    </ProtectedRoute>
  );
}

