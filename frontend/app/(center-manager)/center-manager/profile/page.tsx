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
  Building,
  Calendar,
  Save,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';

function CenterManagerProfileContent() {
  const { user } = useAuth();
  const [isSaved, setIsSaved] = useState(false);

  const centerProfile = user?.profile as {
    centerName?: string;
    branchCode?: string;
    contactNumber?: string;
    address?: string;
  } | undefined;

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    gender: user?.gender || 'MALE',
    birthday: user?.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
    address: user?.address || '',
    centerName: centerProfile?.centerName || 'Branch Campus',
    branchCode: centerProfile?.branchCode || 'EG-BRANCH',
    centerPhone: centerProfile?.contactNumber || user?.phoneNumber || '',
    centerAddress: centerProfile?.address || user?.address || '',
    operatingHours: 'Monday - Saturday: 8:00 AM - 6:00 PM',
  });

  React.useEffect(() => {
    if (user) {
      const cp = user.profile as any;
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        gender: user.gender || 'MALE',
        birthday: user.birthday ? new Date(user.birthday).toISOString().split('T')[0] : '',
        address: user.address || '',
        centerName: cp?.centerName || 'Branch Campus',
        branchCode: cp?.branchCode || 'EG-BRANCH',
        centerPhone: cp?.contactNumber || user.phoneNumber || '',
        centerAddress: cp?.address || user.address || '',
        operatingHours: cp?.operatingHours || 'Monday - Saturday: 8:00 AM - 6:00 PM',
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
      currentRole="CENTER_MANAGER"
      breadcrumbs={[
        { label: 'Branch Operations', href: '/center-manager/dashboard' },
        { label: 'Manager Profile & Facilities' },
      ]}
      title="Center Manager & Facility Profile"
      subtitle="Manage your branch administrator credentials, center facility information, and counter dispatch records."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Branch & Manager Badge */}
        <div className="space-y-6">
          <Card className="border-t-4 border-t-blue-900 shadow-sm">
            <CardContent className="pt-6 text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-900 text-3xl font-bold text-white shadow-md">
                {formData.firstName ? formData.firstName[0].toUpperCase() : 'M'}
                {formData.lastName ? formData.lastName[0].toUpperCase() : ''}
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {formData.firstName || 'Center'} {formData.lastName || 'Manager'}
              </h3>
              <p className="text-xs text-blue-800 font-semibold mt-0.5">Branch Operations Director</p>

              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge variant="success">{user?.status || 'AUTHORIZED'}</Badge>
                <Badge variant="outline">{user?.userCode || formData.branchCode}</Badge>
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
                  <Building className="h-4 w-4 text-slate-400" />
                  <span>{formData.centerName}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building className="h-4 w-4 text-blue-900" />
                Branch Physical Details
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3 text-slate-600">
              <div className="p-3 rounded-md bg-slate-50 border border-slate-100 space-y-1">
                <p className="font-semibold text-slate-900">{formData.centerName}</p>
                <p className="text-slate-500">{formData.centerAddress || 'Address on file'}</p>
                <p className="text-slate-500 pt-1 font-mono">Contact: {formData.centerPhone || formData.phoneNumber || '—'}</p>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Clock className="h-4 w-4 text-blue-900 flex-shrink-0" />
                <span>Standard Academic Operating Hours</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Manager Contact & Facility Records</CardTitle>
              <CardDescription>
                Updates will be published across EnglishGate student registration desks and invoice headers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSaved && (
                <div className="mb-5 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  Center Manager details updated successfully.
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
                    <label className="text-xs font-semibold text-slate-700">Official Institute Email</label>
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Personal Mobile (+94)</label>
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
                    <label className="text-xs font-semibold text-slate-700">Branch Code</label>
                    <Input
                      name="branchCode"
                      value={formData.branchCode}
                      disabled
                      className="mt-1 bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Center Name</label>
                  <Input
                    name="centerName"
                    value={formData.centerName}
                    onChange={handleChange}
                    className="mt-1"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Physical Branch Address</label>
                    <Input
                      name="centerAddress"
                      value={formData.centerAddress}
                      onChange={handleChange}
                      className="mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Center Landline Phone</label>
                    <Input
                      name="centerPhone"
                      value={formData.centerPhone}
                      onChange={handleChange}
                      className="mt-1"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Operating Schedule</label>
                  <Input
                    name="operatingHours"
                    value={formData.operatingHours}
                    onChange={handleChange}
                    className="mt-1"
                    required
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

export default function CenterManagerProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <CenterManagerProfileContent />
    </ProtectedRoute>
  );
}

