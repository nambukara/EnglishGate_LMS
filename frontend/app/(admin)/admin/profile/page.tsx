'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ChangePasswordCard } from '@/components/common/change-password-card';
import { UpdateProfilePictureModal } from '@/components/common/update-profile-picture-modal';
import { useAuth } from '@/hooks/use-auth';
import { authApi } from '@/services/auth';
import { User as UserType } from '@/types';
import {
  User,
  Mail,
  Phone,
  Camera,
  Calendar,
  MapPin,
  ShieldCheck,
  Shield,
} from 'lucide-react';
import { calculateAge } from '@/lib/age';

function AdminProfileContent() {
  const { user } = useAuth();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [freshUser, setFreshUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFreshProfile() {
      setLoading(true);
      try {
        const res = await authApi.getMe();
        if (res?.data) {
          setFreshUser(res.data as unknown as UserType);
        }
      } catch {
        // Fallback to auth context
      } finally {
        setLoading(false);
      }
    }
    loadFreshProfile();
  }, []);

  const activeUser = freshUser
    ? { ...freshUser, profileImage: user?.profileImage ?? freshUser.profileImage }
    : user;

  const firstName = activeUser?.firstName || '';
  const lastName = activeUser?.lastName || '';
  const email = activeUser?.email || '';
  const phoneNumber = activeUser?.phoneNumber || '';
  const gender = activeUser?.gender || '';
  const address = activeUser?.address || '';
  const birthday = activeUser?.birthday;
  const userCode = activeUser?.userCode || '';
  const status = activeUser?.status || 'ACTIVE';
  const createdAt = activeUser?.createdAt;
  const lastLoginAt = activeUser?.lastLoginAt;

  const age = calculateAge(birthday);

  return (
    <DashboardLayout
      currentRole="ADMIN"
      breadcrumbs={[
        { label: 'Admin Hub', href: '/admin/dashboard' },
        { label: 'My Administrator Profile' },
      ]}
      title="Administrator Profile & Security"
      subtitle="View your verified administrator credentials and manage your account password."
      isLoading={loading}
      loadingMessage="Loading your administrator profile..."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Admin Identity Card (Matching Student Style) */}
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200/80 bg-white shadow-xs p-6 text-center">
            {/* Avatar with Camera Overlay */}
            <div className="relative mx-auto h-28 w-28 group">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#2563eb] text-3xl font-extrabold text-white shadow-lg shadow-blue-500/20 overflow-hidden ring-4 ring-blue-50">
                {activeUser?.profileImage ? (
                  <img
                    src={activeUser.profileImage}
                    alt={`${firstName} ${lastName}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    {firstName ? firstName[0].toUpperCase() : 'A'}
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
              {firstName} {lastName}
            </h3>
            {userCode && (
              <p className="text-xs text-[#2563eb] font-bold font-mono mt-0.5">
                {userCode}
              </p>
            )}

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
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] border border-blue-200/70">
                System Administrator
              </span>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="text-xs font-bold text-[#2563eb] border border-slate-200/90 bg-blue-50/50 hover:bg-blue-100/70 hover:border-blue-200 rounded-full px-4 h-9.5 transition-all flex items-center justify-center gap-2 w-full cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Update Profile Picture</span>
              </button>
            </div>

            {/* 1. ADMIN IDENTITY & PERSONAL DETAILS */}
            <div className="mt-6 border-t border-slate-100 pt-5 text-left space-y-3.5 text-xs">
              <div className="flex items-center justify-between pb-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Administrator Identity
                </span>
                <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70">
                  Verified
                </span>
              </div>

              {/* Admin ID */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Admin ID</span>
                </span>
                <span className="font-bold text-[#2563eb] text-right font-mono bg-blue-50/80 px-2.5 py-0.5 rounded-md border border-blue-200/70">
                  {userCode || 'System Admin'}
                </span>
              </div>

              {/* Email */}
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0 pt-0.5">
                  <Mail className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Email</span>
                </span>
                <span className="font-semibold text-slate-900 text-right break-all">
                  {email || 'Not Provided'}
                </span>
              </div>

              {/* Mobile No */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <Phone className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Mobile No</span>
                </span>
                <span className="font-semibold text-slate-900 text-right font-mono">
                  {phoneNumber ? (
                    <a href={`tel:${phoneNumber}`} className="hover:text-[#2563eb] hover:underline">
                      {phoneNumber}
                    </a>
                  ) : (
                    'Not Provided'
                  )}
                </span>
              </div>

              {/* Gender */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <User className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Gender</span>
                </span>
                <span className="font-semibold text-slate-900 text-right capitalize">
                  {gender ? gender.toLowerCase() : 'Not Specified'}
                </span>
              </div>

              {/* Birthday */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <Calendar className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Birthday</span>
                </span>
                <span className="font-semibold text-slate-900 text-right">
                  {birthday
                    ? `${new Date(birthday).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}${age !== null ? ` (${age} yrs)` : ''}`
                    : 'Not Provided'}
                </span>
              </div>

              {/* Address */}
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0 pt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Address</span>
                </span>
                <span className="font-medium text-slate-800 text-right text-[11.5px] max-w-[190px] leading-snug">
                  {address || 'Not Provided'}
                </span>
              </div>
            </div>

            {/* 2. SYSTEM & ACCOUNT RECORD */}
            <div className="mt-5 border-t border-slate-100 pt-4 text-left space-y-2.5 text-xs text-slate-600">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
                System &amp; Account
              </span>

              {createdAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Administrator Since</span>
                  <span className="font-medium text-slate-800">
                    {new Date(createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              )}

              {lastLoginAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Last Login</span>
                  <span className="font-medium text-slate-800">
                    {new Date(lastLoginAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Account Security & Password Management */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Verified Account & Credentials Status */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Administrator Security &amp; Access</h3>
                  <p className="text-xs text-slate-500">
                    Root system authorization and platform security control.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Protected</span>
              </span>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block">Access Role</span>
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Platform System Administrator</span>
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block">Administrator Code</span>
                <p className="font-mono font-bold text-[#2563eb]">
                  {userCode || '—'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block">Registered Email</span>
                <p className="font-medium text-slate-800 truncate" title={email}>
                  {email || 'Not Provided'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block">System Scope</span>
                <p className="font-semibold text-slate-900">
                  Full Institutional Access
                </p>
              </div>
            </div>
          </div>

          {/* Card: Change Password Form */}
          <ChangePasswordCard />
        </div>
      </div>

      <UpdateProfilePictureModal
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentImage={activeUser?.profileImage || ''}
        userName={`${firstName} ${lastName}`}
      />
    </DashboardLayout>
  );
}

export default function AdminProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <AdminProfileContent />
    </ProtectedRoute>
  );
}
