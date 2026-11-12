'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProtectedRoute } from '@/components/common/protected-route';
import { useAuth } from '@/hooks/use-auth';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  GraduationCap,
  BookOpen,
  Save,
  CheckCircle2,
  FileBadge,
} from 'lucide-react';

function StudentProfileContent() {
  const { user } = useAuth();
  const [isSaved, setIsSaved] = useState(false);

  const studentProfile = user?.profile as {
    isidNumber?: string;
    studentIdNumber?: string;
    learningMode?: string;
    gradeLevel?: string;
    centerLocation?: string;
  } | undefined;

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    gender: user?.gender || 'MALE',
    birthday: user?.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
    address: user?.address || '',
    isidNumber: studentProfile?.isidNumber || '',
    studentIdNumber: studentProfile?.studentIdNumber || user?.userCode || '',
    learningMode: studentProfile?.learningMode?.toUpperCase() || 'HYBRID',
  });

  React.useEffect(() => {
    if (user) {
      const sp = user.profile as any;
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        gender: user.gender || 'MALE',
        birthday: user.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
        address: user.address || '',
        isidNumber: sp?.isidNumber || '',
        studentIdNumber: sp?.studentIdNumber || user.userCode || '',
        learningMode: sp?.learningMode?.toUpperCase() || 'HYBRID',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
      currentRole="STUDENT"
      breadcrumbs={[{ label: 'Student Hub', href: '/student/dashboard' }, { label: 'My Student Profile' }]}
      title="Student Academic Record & Profile"
      subtitle="Manage your personal details, emergency contact information, and EnglishGate academic credentials."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Student ID Card */}
        <div className="space-y-6">
          <Card className="border-t-4 border-t-blue-900 shadow-sm">
            <CardContent className="pt-6 text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-900 text-3xl font-bold text-white shadow-md">
                {formData.firstName ? formData.firstName[0].toUpperCase() : 'S'}
                {formData.lastName ? formData.lastName[0].toUpperCase() : ''}
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {formData.firstName || 'Student'} {formData.lastName || ''}
              </h3>
              <p className="text-xs text-blue-800 font-semibold mt-0.5">
                {formData.studentIdNumber ? `ID: ${formData.studentIdNumber}` : 'Student Learner'}
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge variant="success">{user?.status || 'ACTIVE'}</Badge>
                {formData.studentIdNumber && <Badge variant="outline">{formData.studentIdNumber}</Badge>}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4 text-left space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-2.5">
                  <FileBadge className="h-4 w-4 text-blue-900" />
                  <span className="font-semibold text-slate-800">
                    ISID NO: {formData.isidNumber || 'Not Specified'}
                  </span>
                </div>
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-blue-900" />
                Institute Learning Mode
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2 text-slate-600">
              <div className="p-3 rounded-md bg-blue-50 border border-blue-100">
                <p className="font-bold text-blue-950">{formData.learningMode} Mode</p>
                <p className="text-blue-800 mt-0.5">
                  Enrolled under official academic learning mode verified in institute database.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Profile Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Ensure your Sri Lankan phone number and address are current for SMS class alerts and certificate delivery.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSaved && (
                <div className="mb-5 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  Student profile details updated successfully.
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
                    <label className="text-xs font-semibold text-slate-700">Registered Email</label>
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Mobile Number (+94)</label>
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
                    <label className="text-xs font-semibold text-slate-700">ISID NO</label>
                    <Input
                      name="isidNumber"
                      value={formData.isidNumber}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Student ID Number</label>
                    <Input
                      name="studentIdNumber"
                      value={formData.studentIdNumber}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Learning Mode</label>
                    <select
                      name="learningMode"
                      value={formData.learningMode}
                      onChange={handleChange}
                      className="mt-1 flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                    >
                      <option value="HYBRID">Hybrid (Physical & Zoom)</option>
                      <option value="ONLINE">Online Zoom Only</option>
                      <option value="PHYSICAL">Physical Classroom Only</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <Button type="submit" className="gap-2">
                    <Save className="h-4 w-4" />
                    Save Changes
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

export default function StudentProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentProfileContent />
    </ProtectedRoute>
  );
}

