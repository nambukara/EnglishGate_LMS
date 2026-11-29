'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProtectedRoute } from '@/components/common/protected-route';
import { ChangePasswordCard } from '@/components/common/change-password-card';
import { UpdateProfilePictureModal } from '@/components/common/update-profile-picture-modal';
import { useAuth } from '@/hooks/use-auth';
import { authApi } from '@/services/auth';
import { enrollmentsApi } from '@/services/enrollments';
import { User as UserType, MyEnrolledCourseItem } from '@/types';
import {
  Mail,
  Phone,
  User,
  Users,
  GraduationCap,
  Camera,
  Calendar,
  MapPin,
  Clock,
  BookOpen,
  Building,
  Video,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { calculateAge } from '@/lib/age';

function StudentProfileContent() {
  const { user } = useAuth();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [freshUser, setFreshUser] = useState<UserType | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<MyEnrolledCourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [meRes, enrollRes] = await Promise.allSettled([
          authApi.getMe(),
          enrollmentsApi.getMyEnrolledCourses(),
        ]);

        if (meRes.status === 'fulfilled' && meRes.value?.data) {
          setFreshUser(meRes.value.data as unknown as UserType);
        }
        if (enrollRes.status === 'fulfilled' && enrollRes.value?.data) {
          setEnrolledCourses(enrollRes.value.data);
        }
      } catch {
        // Fallback to auth context
      } finally {
        setLoading(false);
      }
    }

    loadData();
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
  const email = activeUser?.email || '';
  const phoneNumber = activeUser?.phoneNumber || '';
  const gender = activeUser?.gender || '';
  const address = activeUser?.address || '';
  const birthday = activeUser?.birthday;
  const isidNumber = studentProfile?.isidNumber || (activeUser as any)?.isidNumber || '';
  const userCode = activeUser?.userCode || studentProfile?.studentIdNumber || '';
  const learningMode = studentProfile?.learningMode || '';
  const registrationType = studentProfile?.registrationType || '';
  const gradeLevel = studentProfile?.gradeLevel || '';
  const centerLocation = studentProfile?.centerLocation || '';
  const parentName = studentProfile?.parentName || studentProfile?.guardianName || '';
  const parentPhone = studentProfile?.parentPhone || studentProfile?.guardianPhone || '';
  const guardianName = studentProfile?.guardianName || '';
  const guardianPhone = studentProfile?.guardianPhone || '';
  const createdAt = activeUser?.createdAt;
  const lastLoginAt = activeUser?.lastLoginAt;
  const status = activeUser?.status || 'ACTIVE';

  const age = calculateAge(birthday);

  return (
    <DashboardLayout
      currentRole="STUDENT"
      breadcrumbs={[
        { label: 'Student Hub', href: '/student/dashboard' },
        { label: 'My Student Profile' },
      ]}
      title="My Student Profile"
      subtitle="View your verified personal credentials and manage your account password."
      isLoading={loading}
      loadingMessage="Loading your verified student profile..."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Student Identity Card */}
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
                Student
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

            {/* 1. STUDENT IDENTITY & PERSONAL DETAILS */}
            <div className="mt-6 border-t border-slate-100 pt-5 text-left space-y-3.5 text-xs">
              <div className="flex items-center justify-between pb-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Student Identity
                </span>
                <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70">
                  Verified
                </span>
              </div>

              {/* ISID No */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>ISID No</span>
                </span>
                <span className="font-bold text-[#2563eb] text-right font-mono bg-blue-50/80 px-2.5 py-0.5 rounded-md border border-blue-200/70">
                  {isidNumber || userCode || 'Not Assigned'}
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

            {/* 2. PARENT & GUARDIAN DETAILS */}
            <div className="mt-5 border-t border-slate-100 pt-4 text-left space-y-3.5 text-xs">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
                Parent / Guardian Details
              </span>

              {/* Parent Name */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <Users className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Parent Name</span>
                </span>
                <span className="font-semibold text-slate-900 text-right">
                  {parentName || guardianName || 'Not Provided'}
                </span>
              </div>

              {/* Parent Mobile */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                  <Phone className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>Parent Mobile</span>
                </span>
                <span className="font-semibold text-slate-900 text-right font-mono">
                  {parentPhone || guardianPhone ? (
                    <a
                      href={`tel:${parentPhone || guardianPhone}`}
                      className="text-[#2563eb] hover:underline"
                    >
                      {parentPhone || guardianPhone}
                    </a>
                  ) : (
                    'Not Provided'
                  )}
                </span>
              </div>

              {guardianName && guardianName !== parentName && (
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-50">
                  <span className="flex items-center gap-2 text-slate-500 font-medium shrink-0">
                    <Users className="h-3.5 w-3.5 text-[#2563eb]" />
                    <span>Guardian</span>
                  </span>
                  <span className="font-semibold text-slate-900 text-right">
                    {guardianName} {guardianPhone ? `(${guardianPhone})` : ''}
                  </span>
                </div>
              )}
            </div>

            {/* 3. ACADEMIC & ACCOUNT RECORD */}
            <div className="mt-5 border-t border-slate-100 pt-4 text-left space-y-2.5 text-xs text-slate-600">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block">
                Academic & Account
              </span>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Enrolled Courses</span>
                <span className="font-bold text-slate-900 font-mono">
                  {loading ? '...' : enrolledCourses.length}
                </span>
              </div>

              {createdAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Member Since</span>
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

        {/* Right Column: Database Records & Security */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Active Enrolled Courses from Database */}
          <div className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-[#2563eb]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Enrolled Courses</h3>
                  <p className="text-xs text-slate-500">
                    Courses currently attached to your account in the database.
                  </p>
                </div>
              </div>

              <Link href="/student/dashboard">
                <button className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] flex items-center gap-1 transition-colors cursor-pointer">
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>
            </div>

            <div className="pt-4">
              {loading ? (
                <p className="text-xs text-slate-400 py-4 text-center">Loading enrolled courses...</p>
              ) : enrolledCourses.length === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <BookOpen className="h-8 w-8 text-blue-200 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No active course enrollments</p>
                  <Link href="/student/dashboard">
                    <button className="text-xs font-bold text-[#2563eb] hover:underline cursor-pointer">
                      Explore available courses
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {enrolledCourses.map((item, idx) => (
                    <div
                      key={item.enrollment.id || item.course.id || idx}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/70 hover:border-blue-200 hover:bg-blue-50/30 transition-all"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70">
                            {item.course.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {item.course.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 block">
                          Delivery: {item.course.deliveryMode} &bull; Mode: {item.enrollment.learningMode}
                        </span>
                      </div>

                      <Link href={`/student/courses/${item.course.id}`}>
                        <button className="h-7 px-3 text-[11px] font-bold text-[#2563eb] border border-slate-200 bg-white rounded-full hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer">
                          Enter Classroom
                        </button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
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

export default function StudentProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <StudentProfileContent />
    </ProtectedRoute>
  );
}
