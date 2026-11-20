'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usersApi, UpdateUserPayload } from '@/services/users';
import { User, UserRole, AccountStatus, Gender } from '@/types';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Shield,
  BookOpen,
  Briefcase,
  Building,
  CheckCircle,
  AlertCircle,
  Save,
  Ban,
  PauseCircle,
  CheckCircle2,
  Edit,
  Eye,
  CreditCard,
} from 'lucide-react';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ProfilePictureUploader } from '@/components/common/profile-picture-uploader';
import { IDCard } from '@/components/common/id-card';
import { calculateAge, isUnder18 } from '@/lib/age';

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'view' | 'edit' | 'idcard'>('view');

  // Edit form state
  const [formData, setFormData] = useState<UpdateUserPayload>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await usersApi.getUserById(id);
        const userData = res.data;
        setUser(userData);

        const prof = (userData.profile as any) || {};
        setFormData({
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          email: userData.email || '',
          phoneNumber: userData.phoneNumber || '',
          role: userData.role || 'STUDENT',
          status: userData.status || 'ACTIVE',
          gender: userData.gender,
          birthday: userData.birthday ? new Date(userData.birthday).toISOString().split('T')[0] : '',
          profileImage: userData.profileImage || '',
          studentProfile: {
            isidNumber: prof.isidNumber || '',
            parentName: prof.parentName || prof.guardianName || '',
            parentPhone: prof.parentPhone || prof.guardianPhone || '',
          },
          teacherProfile: {
            specialization: prof.specialization || [],
            bio: prof.bio || '',
          },
        });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to retrieve user details.');
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, [id]);

  const handleStatusChange = async (newStatus: AccountStatus) => {
    if (!user) return;
    if (!window.confirm(`Are you sure you want to change this user's account to ${newStatus}?`)) return;

    try {
      await usersApi.updateUserStatus(user.id, newStatus);
      setUser({ ...user, status: newStatus });
      setFormData({ ...formData, status: newStatus });
      setSuccessMsg(`Account status changed to ${newStatus}`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleFieldChange = (field: keyof UpdateUserPayload, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleStudentProfileChange = (subField: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        [subField]: value,
      },
    }));
    if (fieldErrors[subField]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[subField];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.firstName?.trim()) {
      errors.firstName = 'First name is required.';
    } else if (formData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters.';
    }

    if (!formData.lastName?.trim()) {
      errors.lastName = 'Last name is required.';
    } else if (formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters.';
    }

    if (!formData.email?.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errors.email = 'Please provide a valid email address (e.g. name@example.com).';
    }

    const cleanPhone = (formData.phoneNumber || '').trim().replace(/[\s\-()]/g, '');
    const isSLPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanPhone);
    if (!cleanPhone) {
      errors.phoneNumber = 'Mobile phone number is required.';
    } else if (!isSLPhone && cleanPhone.length < 9) {
      errors.phoneNumber = 'Please enter a valid Sri Lankan mobile number (e.g. 077 123 4567).';
    }

    if (!formData.role) {
      errors.role = 'System role is required.';
    }

    if (!formData.status) {
      errors.status = 'Account status is required.';
    }

    if (formData.birthday) {
      const bDate = new Date(formData.birthday);
      if (isNaN(bDate.getTime()) || bDate >= new Date()) {
        errors.birthday = 'Please select a valid date of birth in the past.';
      }
    }

    if (formData.role === 'STUDENT' && formData.birthday && isUnder18(formData.birthday)) {
      if (!formData.studentProfile?.parentName?.trim()) {
        errors.parentName = 'Parent or guardian name is required for minor students under 18 years.';
      } else if (formData.studentProfile.parentName.trim().length < 2) {
        errors.parentName = 'Parent name must be at least 2 characters.';
      }

      const cleanParentPhone = (formData.studentProfile?.parentPhone || '').trim().replace(/[\s\-()]/g, '');
      const isSLParentPhone = /^(?:(?:\+94|0094|94)?7[0-9]{8}|07[0-9]{8}|(?:\+94|0094|94)?(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7}|0(?:11|21|23|24|25|26|27|31|32|33|34|35|36|37|38|41|45|47|51|52|54|55|57|63|65|66|67|81)[0-9]{7})$/.test(cleanParentPhone);
      if (!cleanParentPhone) {
        errors.parentPhone = 'Parent contact number is required for students under 18 years.';
      } else if (!isSLParentPhone && cleanParentPhone.length < 9) {
        errors.parentPhone = 'Please provide a valid Sri Lankan contact number for parent (e.g. 077 123 4567).';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setFormError(null);
    setSuccessMsg(null);

    // Validation
    if (!validateForm()) {
      setFormError('Please review and correct the highlighted fields before saving.');
      return;
    }

    setSubmitting(true);

    try {
      const payload: UpdateUserPayload = {
        firstName: formData.firstName?.trim(),
        lastName: formData.lastName?.trim(),
        email: formData.email?.trim(),
        phoneNumber: formData.phoneNumber?.trim(),
        role: formData.role,
        status: formData.status,
        gender: formData.gender,
        birthday: formData.birthday || undefined,
        profileImage: formData.profileImage,
      };

      if (formData.role === 'STUDENT') {
        payload.studentProfile = {
          isidNumber: formData.studentProfile?.isidNumber?.trim() || '',
          parentName: formData.studentProfile?.parentName?.trim() || undefined,
          parentPhone: formData.studentProfile?.parentPhone?.trim() || undefined,
        };
      } else if (formData.role === 'TEACHER') {
        payload.teacherProfile = {
          specialization: Array.isArray(formData.teacherProfile?.specialization)
            ? formData.teacherProfile?.specialization
            : [],
          bio: formData.teacherProfile?.bio?.trim() || '',
        };
      }

      const res = await usersApi.updateUser(user.id, payload);
      if (res.data) {
        setUser(res.data);
      }
      setSuccessMsg(`User profile for ${res.data?.firstName || ''} ${res.data?.lastName || ''} was successfully updated.`);
      setActiveTab('view');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to update user profile. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <DashboardLayout
          currentRole="ADMIN"
          title="User Account Details"
          subtitle="Loading user profile information..."
        >
          <LoadingIndicator label="Loading user data..." />
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (error || !user) {
    return (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <DashboardLayout
          currentRole="ADMIN"
          title="User Account Details"
          subtitle="User not found"
        >
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-red-600 mx-auto" />
            <p className="text-sm font-bold text-red-900">{error || 'User not found'}</p>
            <Link href="/admin/users">
              <Button size="sm" variant="outline" className="text-xs">
                Back to User Directory
              </Button>
            </Link>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        breadcrumbs={[
          { label: 'Admin Dashboard', href: '/admin/dashboard' },
          { label: 'User Directory', href: '/admin/users' },
          { label: user.userCode || `${user.firstName} ${user.lastName}` },
        ]}
        title={`${user.firstName} ${user.lastName}`}
        subtitle={`System User ID: ${user.userCode || 'Pending'} • Account: ${user.status}`}
        action={
          <div className="flex items-center gap-2">
            <Link href="/admin/users">
              <Button variant="outline" size="sm" className="text-xs gap-1">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>User Directory</span>
              </Button>
            </Link>
          </div>
        }
      >
        <div className="space-y-6">
          {successMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 font-medium flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* User Header Profile Card */}
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-900 via-blue-950 to-indigo-950 text-white font-black text-xl shadow-md overflow-hidden shrink-0 border border-slate-200">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt={`${user.firstName} ${user.lastName}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {user.firstName?.[0]}
                        {user.lastName?.[0]}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900">
                        {user.firstName} {user.lastName}
                      </h2>
                      <Badge
                        variant={
                          user.role === 'ADMIN'
                            ? 'default'
                            : user.role === 'TEACHER'
                              ? 'secondary'
                              : user.role === 'STUDENT'
                                ? 'success'
                                : 'warning'
                        }
                      >
                        {user.role}
                      </Badge>
                      <Badge
                        variant={
                          user.status === 'ACTIVE'
                            ? 'success'
                            : user.status === 'SUSPENDED'
                              ? 'destructive'
                              : 'secondary'
                        }
                      >
                        {user.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-mono">
                      <span>User Code: <strong className="text-blue-900">{user.userCode || '-'}</strong></span>
                      <span>•</span>
                      <span>Email: <strong className="text-slate-800">{user.email}</strong></span>
                      <span>•</span>
                      <span>Phone: <strong className="text-slate-800">{user.phoneNumber}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Quick Status Control Buttons */}
                <div className="flex items-center gap-2">
                  {user.status !== 'ACTIVE' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs text-emerald-700 hover:bg-emerald-50 border-emerald-200"
                      onClick={() => handleStatusChange('ACTIVE')}
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1" />
                      Activate
                    </Button>
                  )}
                  {user.status === 'ACTIVE' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs text-slate-600 hover:bg-slate-100"
                      onClick={() => handleStatusChange('INACTIVE')}
                    >
                      <PauseCircle className="h-3.5 w-3.5 mr-1" />
                      Deactivate
                    </Button>
                  )}
                  {user.status !== 'SUSPENDED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs text-red-600 hover:bg-red-50 border-red-200"
                      onClick={() => handleStatusChange('SUSPENDED')}
                    >
                      <Ban className="h-3.5 w-3.5 mr-1" />
                      Suspend
                    </Button>
                  )}
                </div>
              </div>

              {/* View / ID Card / Edit Tabs Bar */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('view')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'view'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View All User Data</span>
                </button>

                <button
                  onClick={() => setActiveTab('idcard')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'idcard'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Digital ID Card</span>
                </button>

                <button
                  onClick={() => setActiveTab('edit')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'edit'
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>Update User Data</span>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* TAB 1: VIEW ALL USER DATA */}
          {activeTab === 'view' && (
            <div className="space-y-6">
              {/* Personal Details & Demographics */}
              <Card className="border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">Personal & Contact Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" /> Email Address
                      </span>
                      <span className="font-semibold text-slate-900 font-mono block truncate">{user.email}</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> Mobile Phone
                      </span>
                      <span className="font-semibold text-slate-900 font-mono block">{user.phoneNumber}</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5" /> Gender
                      </span>
                      <span className="font-semibold text-slate-900 block capitalize">
                        {user.gender?.toLowerCase() || 'Not specified'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-slate-400 font-medium flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Birthday & Age
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900 block">
                          {user.birthday
                            ? `${new Date(user.birthday).toISOString().split('T')[0]} (${calculateAge(user.birthday)} yrs)`
                            : 'Not specified'}
                        </span>
                        {user.birthday && isUnder18(user.birthday) && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Minor (&lt; 18)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Role-Specific Linked Profile */}
              {user.role === 'STUDENT' && (
                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-base font-bold text-blue-900 flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      Student Profile
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1">
                        <span className="text-slate-500 font-medium">ISID Number</span>
                        <span className="font-bold text-slate-900 block font-mono">
                          {(user.profile as any)?.isidNumber || 'Not registered'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1">
                        <span className="text-slate-500 font-medium">Parent / Guardian Name</span>
                        <span className="font-bold text-slate-900 block">
                          {(user.profile as any)?.parentName || (user.profile as any)?.guardianName || 'None'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1">
                        <span className="text-slate-500 font-medium">Parent Contact Number</span>
                        <span className="font-bold text-slate-900 block font-mono">
                          {(user.profile as any)?.parentPhone || (user.profile as any)?.guardianPhone || 'None'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {user.role === 'TEACHER' && (
                <Card className="border-slate-200 bg-white">
                  <CardHeader>
                    <CardTitle className="text-base font-bold text-emerald-800 flex items-center gap-2">
                      <Briefcase className="h-4 w-4" />
                      Teacher Faculty Profile
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                        <span className="text-slate-500 font-medium">Specialization Areas</span>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {Array.isArray((user.profile as any)?.specialization) &&
                          (user.profile as any).specialization.length > 0 ? (
                            (user.profile as any).specialization.map(
                              (s: string, sIdx: number) => (
                                <span
                                  key={sIdx}
                                  className="bg-white text-emerald-800 px-2.5 py-0.5 rounded border border-emerald-200 text-xs font-bold"
                                >
                                  {s}
                                </span>
                              )
                            )
                          ) : (
                            <span className="text-slate-500 italic">None specified</span>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-1">
                        <span className="text-slate-500 font-medium">Academic Bio</span>
                        <p className="text-slate-700 italic">
                          {(user.profile as any)?.bio || 'No biography entered'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Account Audit Timestamps */}
              <Card className="border-slate-200 bg-white">
                <CardHeader>
                  <CardTitle className="text-base font-bold">System Activity & Timestamps</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono text-slate-500">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Created Date</span>
                      <span className="font-bold text-slate-800">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB') : 'Initial'}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Last Login</span>
                      <span className="font-bold text-slate-800">
                        {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('en-GB') : 'Never'}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Database ID</span>
                      <span className="font-bold text-slate-800 truncate block">{user.id}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB 2: DIGITAL ID CARD */}
          {activeTab === 'idcard' && (
            <Card className="border-slate-200 bg-white">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-base font-bold">Official Digital ID Card & QR Code</CardTitle>
                <CardDescription className="text-xs">
                  Institute credentials with verified scannable QR code. You can download or print this card.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 pb-8 flex justify-center">
                <IDCard user={user} showActions={true} />
              </CardContent>
            </Card>
          )}

          {/* TAB 3: UPDATE USER DATA FORM */}
          {activeTab === 'edit' && (
            <Card className="border-slate-200 bg-white">
              <CardHeader>
                <CardTitle className="text-base font-bold">Edit User Information</CardTitle>
                <CardDescription className="text-xs">
                  Modify personal information, authentication credentials, system roles, and linked profiles.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateSubmit} className="space-y-6">
                  {formError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 font-medium flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Profile Picture Upload (PNG) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">Profile Picture (PNG only)</label>
                    <ProfilePictureUploader
                      currentImage={formData.profileImage}
                      onImageChange={(img) => setFormData((prev) => ({ ...prev, profileImage: img }))}
                    />
                  </div>

                  {/* Section 1: Basic Information */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Identity & Contact Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          First Name <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <Input
                          value={formData.firstName || ''}
                          onChange={(e) => handleFieldChange('firstName', e.target.value)}
                          required
                          error={fieldErrors.firstName}
                          placeholder="e.g. Ruwan"
                          className="text-xs h-10"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Last Name <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <Input
                          value={formData.lastName || ''}
                          onChange={(e) => handleFieldChange('lastName', e.target.value)}
                          required
                          error={fieldErrors.lastName}
                          placeholder="e.g. Fernando"
                          className="text-xs h-10"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Email Address <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <Input
                          type="email"
                          value={formData.email || ''}
                          onChange={(e) => handleFieldChange('email', e.target.value)}
                          required
                          error={fieldErrors.email}
                          placeholder="ruwan.fernando@example.com"
                          className="text-xs h-10 font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Mobile Phone (Sri Lanka) <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <Input
                          value={formData.phoneNumber || ''}
                          onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                          required
                          error={fieldErrors.phoneNumber}
                          placeholder="0771234567"
                          className="text-xs h-10 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Role, Status, and Demographics */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Role, Status & Demographics
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          System Role <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <select
                          value={formData.role || 'STUDENT'}
                          onChange={(e) => handleFieldChange('role', e.target.value as UserRole)}
                          className={`flex h-10 w-full rounded-md border bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 ${
                            fieldErrors.role ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-slate-300'
                          }`}
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="TEACHER">TEACHER</option>
                          <option value="CENTER_MANAGER">CENTER_MANAGER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                        {fieldErrors.role && (
                          <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{fieldErrors.role}</span>
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Account Status <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <select
                          value={formData.status || 'ACTIVE'}
                          onChange={(e) => handleFieldChange('status', e.target.value as AccountStatus)}
                          className={`flex h-10 w-full rounded-md border bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 ${
                            fieldErrors.status ? 'border-rose-400 ring-2 ring-rose-500/20' : 'border-slate-300'
                          }`}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                          <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                        </select>
                        {fieldErrors.status && (
                          <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{fieldErrors.status}</span>
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Gender</label>
                        <select
                          value={formData.gender || ''}
                          onChange={(e) =>
                            handleFieldChange('gender', (e.target.value as Gender) || undefined)
                          }
                          className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900"
                        >
                          <option value="">-- Select --</option>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">Date of Birth</label>
                          {formData.birthday && (
                            <span className="text-[10px] font-bold text-slate-500">
                              Age: {calculateAge(formData.birthday)} yrs
                            </span>
                          )}
                        </div>
                        <Input
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          value={formData.birthday || ''}
                          onChange={(e) => handleFieldChange('birthday', e.target.value)}
                          error={fieldErrors.birthday}
                          className="text-xs h-10"
                        />
                        {formData.birthday && isUnder18(formData.birthday) && (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Minor (&lt; 18) - Parent info required
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Dynamic Profile Details based on Role */}
                  {formData.role === 'STUDENT' && (
                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">
                          Student Profile Details
                        </h4>
                        {formData.birthday && isUnder18(formData.birthday) && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Minor Student: Parent Details Mandatory
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">ISID Number</label>
                          <Input
                            value={formData.studentProfile?.isidNumber || ''}
                            onChange={(e) =>
                              handleStudentProfileChange('isidNumber', e.target.value)
                            }
                            placeholder="e.g. ISID-2026-001"
                            className="text-xs h-10 font-mono"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">
                            Parent / Guardian Name {formData.birthday && isUnder18(formData.birthday) && <span className="text-rose-500 font-bold ml-1">*</span>}
                          </label>
                          <Input
                            value={formData.studentProfile?.parentName || ''}
                            onChange={(e) =>
                              handleStudentProfileChange('parentName', e.target.value)
                            }
                            placeholder="e.g. Sunil Perera"
                            required={Boolean(formData.birthday && isUnder18(formData.birthday))}
                            error={fieldErrors.parentName}
                            className="text-xs h-10"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">
                            Parent Contact Number {formData.birthday && isUnder18(formData.birthday) && <span className="text-rose-500 font-bold ml-1">*</span>}
                          </label>
                          <Input
                            value={formData.studentProfile?.parentPhone || ''}
                            onChange={(e) =>
                              handleStudentProfileChange('parentPhone', e.target.value)
                            }
                            placeholder="0771234567"
                            required={Boolean(formData.birthday && isUnder18(formData.birthday))}
                            error={fieldErrors.parentPhone}
                            className="text-xs h-10 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.role === 'TEACHER' && (
                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Teacher Faculty Profile Details
                      </h4>
                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">Specializations (comma-separated)</label>
                          <Input
                            value={
                              Array.isArray(formData.teacherProfile?.specialization)
                                ? formData.teacherProfile?.specialization.join(', ')
                                : ''
                            }
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                teacherProfile: {
                                  ...formData.teacherProfile,
                                  specialization: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                },
                              })
                            }
                            placeholder="Spoken English, IELTS, Grammar"
                            className="text-xs h-10"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">Academic Bio</label>
                          <textarea
                            rows={3}
                            value={formData.teacherProfile?.bio || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                teacherProfile: {
                                  ...formData.teacherProfile,
                                  bio: e.target.value,
                                },
                              })
                            }
                            placeholder="Enter teacher qualifications and academic background..."
                            className="flex w-full rounded-md border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('view')}
                      className="text-xs"
                    >
                      Cancel
                    </Button>

                    <Button
                      type="submit"
                      disabled={submitting}
                      size="sm"
                      className="bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1.5 h-10 px-5"
                    >
                      <Save className="h-4 w-4" />
                      <span>{submitting ? 'Saving User...' : 'Save All Changes'}</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

