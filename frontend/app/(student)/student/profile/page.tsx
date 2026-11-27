'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ChangePasswordCard } from '@/components/common/change-password-card';
import { UpdateProfilePictureModal } from '@/components/common/update-profile-picture-modal';
import { useAuth } from '@/hooks/use-auth';
import { authApi } from '@/services/auth';
import { User as UserType } from '@/types';
import {
  Mail,
  Phone,
  FileBadge,
  User,
  ShieldAlert,
  GraduationCap,
  Camera,
  Calendar,
  MapPin,
  Clock,
  BookOpen,
  Users,
  Building,
  Sparkles,
} from 'lucide-react';
import { calculateAge, isUnder18 } from '@/lib/age';

function StudentProfileContent() {
  const { user } = useAuth();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [freshUser, setFreshUser] = useState<UserType | null>(null);

  useEffect(() => {
    async function loadFreshProfile() {
      try {
        const res = await authApi.getMe();
        if (res.data) {
          setFreshUser(res.data as unknown as UserType);
        }
      } catch {
        // Fallback to auth context
      }
    }
    loadFreshProfile();
  }, []);

  const activeUser = freshUser || user;

  const studentProfile = activeUser?.profile as {
    isidNumber?: string;
    studentIdNumber?: string;
    learningMode?: string;
    registrationType?: string;
    gradeLevel?: string;
    centerLocation?: string;
    parentName?: string;
    parentPhone?: string;
    guardianName?: string;
    guardianPhone?: string;
  } | undefined;

  const firstName = activeUser?.firstName || '';
  const lastName = activeUser?.lastName || '';
  const email = activeUser?.email || '—';
  const phoneNumber = activeUser?.phoneNumber || '—';
  const gender = activeUser?.gender || '—';
  const address = activeUser?.address || '—';
  const birthday = activeUser?.birthday;
  const isidNumber = studentProfile?.isidNumber || '—';
  const userCode = activeUser?.userCode || studentProfile?.studentIdNumber || '—';
  const learningMode = studentProfile?.learningMode || '—';
  const registrationType = studentProfile?.registrationType || '—';
  const gradeLevel = studentProfile?.gradeLevel || '—';
  const centerLocation = studentProfile?.centerLocation || '—';
  const parentName = studentProfile?.parentName || studentProfile?.guardianName || '—';
  const parentPhone = studentProfile?.parentPhone || studentProfile?.guardianPhone || '—';
  const createdAt = activeUser?.createdAt;
  const updatedAt = activeUser?.updatedAt;
  const lastLoginAt = activeUser?.lastLoginAt;
  const status = activeUser?.status || 'ACTIVE';
  const databaseId = activeUser?.id || (activeUser as any)?._id || '—';

  return (
    <DashboardLayout
      currentRole="STUDENT"
      breadcrumbs={[{ label: 'Student Hub', href: '/student/dashboard' }, { label: 'My Student Profile' }]}
      title="Student Academic Record & Profile"
      subtitle="View your verified personal credentials and manage your account password."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Student Identity Card */}
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-indigo-100/70 bg-white shadow-sm shadow-blue-500/5 p-6 text-center">
            <div className="relative mx-auto h-28 w-28 group">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#2563eb] to-[#3b82f6] text-3xl font-extrabold text-white shadow-lg shadow-blue-500/20 overflow-hidden ring-4 ring-indigo-50">
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={`${firstName} ${lastName}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    {firstName ? firstName[0].toUpperCase() : 'S'}
                    {lastName ? lastName[0].toUpperCase() : ''}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="absolute bottom-1 right-1 h-9 w-9 rounded-full bg-[#2563eb] text-white border-2 border-white flex items-center justify-center shadow-md hover:bg-[#1d4ed8] transition-all hover:scale-110 cursor-pointer"
                title="Update profile picture"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-4 text-xl font-extrabold text-slate-900">
              {firstName || 'Student'} {lastName || ''}
            </h3>
            <p className="text-xs text-[#2563eb] font-bold mt-0.5">
              {userCode !== '—' ? `Student ID: ${userCode}` : 'Enrolled Student'}
            </p>

            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <span
                className={`text-[11px] font-bold px-3 py-0.5 rounded-full ${
                  status === 'ACTIVE'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {status}
              </span>
              {userCode !== '—' && (
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-[#2563eb] border border-indigo-100">
                  {userCode}
                </span>
              )}
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="text-xs font-bold text-[#2563eb] border border-indigo-200/80 bg-indigo-50/50 hover:bg-indigo-100/60 rounded-full px-4 h-9.5 transition-all flex items-center justify-center gap-2 w-full cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Update Profile Picture</span>
              </button>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 text-left space-y-3 text-xs text-slate-600">
              <div className="flex items-center gap-2.5">
                <FileBadge className="h-4 w-4 text-[#2563eb] flex-shrink-0" />
                <span className="font-bold text-slate-800">
                  ISID NO: {isidNumber}
                </span>
              </div>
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
            <div className="mt-6 rounded-2xl bg-amber-50/70 border border-amber-200/60 p-3.5 text-left">
              <div className="flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-700 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-900 leading-relaxed font-medium">
                  Personal profile details are managed by Institute Administration. To update your name or phone number, please contact student affairs.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Read-Only Record & Password Change */}
        <div className="lg:col-span-2 space-y-6">
          {/* Official Academic Details (Read-Only) */}
          <div className="rounded-[2rem] border border-indigo-100/70 bg-white p-6 shadow-sm shadow-blue-500/5">
            <div className="pb-5 border-b border-slate-100 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-[#2563eb]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Institutional Student Record</h3>
                <p className="text-xs text-slate-500">
                  All registered personal identity, parent contacts, and learning mode attributes.
                </p>
              </div>
            </div>

            <div className="pt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">First Name</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{firstName || '—'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Name</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{lastName || '—'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Registered Email</span>
                  <p className="mt-1 text-sm font-bold text-slate-900 truncate">{email}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mobile Number</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{phoneNumber}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Gender</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{gender}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Date of Birth & Age</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {birthday ? `${new Date(birthday).toISOString().split('T')[0]} (${calculateAge(birthday)} yrs)` : '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60 sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Residential / Postal Address</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{address}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">ISID Number</span>
                  <p className="mt-1 text-sm font-bold text-[#2563eb] font-mono">{isidNumber}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unique Student ID</span>
                  <p className="mt-1 text-sm font-bold text-[#2563eb] font-mono">{userCode}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/40 border border-indigo-100">
                  <span className="text-[10px] font-bold text-[#2563eb] uppercase tracking-wider block">Learning Delivery Mode</span>
                  <p className="mt-1 text-sm font-black text-slate-900 capitalize">{learningMode}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/40 border border-indigo-100">
                  <span className="text-[10px] font-bold text-[#2563eb] uppercase tracking-wider block">Registration Type</span>
                  <p className="mt-1 text-sm font-black text-slate-900 capitalize">{registrationType}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grade Level</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{gradeLevel}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Center</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{centerLocation}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Parent / Guardian Name</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">{parentName}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Parent / Guardian Phone</span>
                  <p className="mt-1 text-sm font-bold text-slate-900 font-mono">{parentPhone}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Database Unique ID</span>
                  <p className="mt-1 text-xs font-mono font-bold text-slate-600 truncate" title={databaseId}>
                    {databaseId}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Account Status</span>
                  <p className="mt-1 text-sm font-bold text-emerald-700">{status}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Account Created At</span>
                  <p className="mt-1 text-xs font-bold text-slate-700 font-mono">
                    {createdAt ? new Date(createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Profile Last Updated</span>
                  <p className="mt-1 text-xs font-bold text-slate-700 font-mono">
                    {updatedAt ? new Date(updatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/20 border border-indigo-100/60 sm:col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Login Session</span>
                  <p className="mt-1 text-xs font-bold text-slate-700 font-mono">
                    {lastLoginAt ? new Date(lastLoginAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }) : 'Current Session'}
                  </p>
                </div>
              </div>
            </div>
          </div>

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

export default function StudentProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentProfileContent />
    </ProtectedRoute>
  );
}
