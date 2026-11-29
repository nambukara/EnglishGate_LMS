'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ChangePasswordCard } from '@/components/common/change-password-card';
import { UpdateProfilePictureModal } from '@/components/common/update-profile-picture-modal';
import { useAuth } from '@/hooks/use-auth';
import {
  User,
  Mail,
  Phone,
  Building,
  GraduationCap,
  ShieldAlert,
  Camera,
  Calendar,
  MapPin,
  Clock,
  Briefcase,
} from 'lucide-react';
import { calculateAge } from '@/lib/age';

function CenterManagerProfileContent() {
  const { user, isLoading } = useAuth();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  const firstName = user?.firstName || '';
  const lastName = user?.lastName || '';
  const email = user?.email || '—';
  const phoneNumber = user?.phoneNumber || '—';
  const gender = user?.gender || '—';
  const address = user?.address || '—';
  const birthday = user?.birthday;
  const userCode = user?.userCode || '—';
  const status = user?.status || 'ACTIVE';
  const createdAt = user?.createdAt;
  const updatedAt = user?.updatedAt;
  const lastLoginAt = user?.lastLoginAt;
  const databaseId = user?.id || (user as any)?._id || '—';

  return (
    <DashboardLayout
      currentRole="CENTER_MANAGER"
      breadcrumbs={[
        { label: 'Branch Operations', href: '/center-manager/dashboard' },
        { label: 'Manager Profile' },
      ]}
      title="Branch Manager Profile"
      subtitle="View your branch administrator credentials and manage your account password."
      isLoading={!user || isLoading}
      loadingMessage="Loading branch manager profile..."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Manager Badge */}
        <div className="space-y-6">
          <Card className="border-t-4 border-t-amber-600 shadow-sm">
            <CardContent className="pt-6 text-center">
              <div className="relative mx-auto h-24 w-24 group">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-amber-700 text-3xl font-bold text-white shadow-md overflow-hidden border-2 border-slate-200">
                  {user?.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={`${firstName} ${lastName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {firstName ? firstName[0].toUpperCase() : 'M'}
                      {lastName ? lastName[0].toUpperCase() : ''}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(true)}
                  className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-amber-950 text-white border-2 border-white flex items-center justify-center shadow-md hover:bg-amber-800 transition-all hover:scale-105"
                  title="Update profile picture"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {firstName || 'Manager'} {lastName || ''}
              </h3>
              <p className="text-xs text-amber-800 font-semibold mt-0.5">
                {userCode !== '—' ? `Manager ID: ${userCode}` : 'Branch Administrator'}
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge variant={status === 'ACTIVE' ? 'success' : 'destructive'}>{status}</Badge>
                {userCode !== '—' && <Badge variant="outline">{userCode}</Badge>}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPhotoModalOpen(true)}
                  className="text-xs font-semibold gap-1.5 w-full border-slate-200 hover:bg-slate-50 text-slate-700"
                >
                  <Camera className="h-3.5 w-3.5 text-amber-700" />
                  <span>Update Profile Picture</span>
                </Button>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4 text-left space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span className="truncate">{email}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>{phoneNumber}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>Gender: {gender}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>
                    Birthday:{' '}
                    {birthday
                      ? `${new Date(birthday).toISOString().split('T')[0]} (${calculateAge(birthday)} yrs)`
                      : '—'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  <span className="leading-snug">{address}</span>
                </div>
              </div>

              {/* Read-Only Notice */}
              <div className="mt-6 rounded-xl bg-amber-50/70 border border-amber-200/60 p-3 text-left">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Branch administrator profiles are maintained by Institute Executive Administration. Contact head office to request credential modifications.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Read-Only Record & Password Change */}
        <div className="lg:col-span-2 space-y-6">
          {/* Official Staff Record (Read-Only) */}
          <Card className="border border-slate-200/90 shadow-sm">
            <CardHeader className="pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                  <User className="h-4 w-4 text-amber-800" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-slate-900">Branch Administrator Record</CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Official database attributes assigned to your manager account (Read-only).
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">First Name</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{firstName || '—'}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Name</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{lastName || '—'}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Official Email</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900 truncate">{email}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mobile Number</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{phoneNumber}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Gender</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{gender}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Date of Birth & Age</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {birthday ? `${new Date(birthday).toISOString().split('T')[0]} (${calculateAge(birthday)} yrs)` : '—'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Residential / Postal Address</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{address}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unique Manager ID</span>
                  <p className="mt-1 text-sm font-semibold text-amber-800 font-mono">{userCode}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned System Role</span>
                  <p className="mt-1 text-sm font-bold text-[#2563eb] font-mono">{user?.role || 'CENTER_MANAGER'}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Account Status</span>
                  <p className="mt-1 text-sm font-bold text-emerald-700">{status}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Database Unique ID</span>
                  <p className="mt-1 text-xs font-mono font-bold text-slate-600 truncate" title={databaseId}>
                    {databaseId}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Account Created At</span>
                  <p className="mt-1 text-xs font-semibold text-slate-700 font-mono">
                    {createdAt ? new Date(createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : '—'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Profile Last Updated</span>
                  <p className="mt-1 text-xs font-semibold text-slate-700 font-mono">
                    {updatedAt ? new Date(updatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : '—'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Login Session</span>
                  <p className="mt-1 text-xs font-semibold text-slate-700 font-mono">
                    {lastLoginAt ? new Date(lastLoginAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : 'Current Session'}
                  </p>
                </div>
              </div>

              {/* Branch Responsibilities */}
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-950 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block flex items-center gap-1.5">
                  <Building className="h-3.5 w-3.5" /> Operational Responsibilities
                </span>
                <p className="text-slate-600 leading-relaxed text-[11px]">
                  Authorized to register and enroll on-premise physical students, manage daily classroom roll-call attendance, verify tuition payments, and oversee branch facilities.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Password Change Form */}
          <ChangePasswordCard />
        </div>
      </div>

      <UpdateProfilePictureModal
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentImage={user?.profileImage || ''}
        userName={`${firstName} ${lastName}`}
      />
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
