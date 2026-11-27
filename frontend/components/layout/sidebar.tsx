'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  BookOpen,
  Video,
  X,
  CreditCard,
  ClipboardCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';

export interface SidebarProps {
  currentRole: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

interface SidebarLink {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export function Sidebar({ currentRole, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const roleNavItems: Record<UserRole, SidebarLink[]> = {
    ADMIN: [
      { label: 'Admin Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Courses Management', href: '/admin/courses', icon: BookOpen },
      { label: 'Tuition & Payments', href: '/admin/payments', icon: CreditCard },
      { label: 'Mark Attendance', href: '/admin/attendance', icon: ClipboardCheck, badge: 'All' },
      { label: 'Online Zoom Classes', href: '/admin/zoom', icon: Video, badge: 'Live' },
      { label: 'All Users Roster', href: '/admin/users', icon: Users },
      { label: 'Admin Profile', href: '/admin/profile', icon: UserCheck },
    ],
    TEACHER: [
      { label: 'Teacher Dashboard', href: '/teacher/dashboard', icon: LayoutDashboard },
      { label: 'My Assigned Courses', href: '/teacher/courses', icon: BookOpen },
      { label: 'Mark Attendance', href: '/teacher/attendance', icon: ClipboardCheck, badge: 'Live' },
      { label: 'Live Classes & Studio', href: '/teacher/classes', icon: Video, badge: 'Zoom' },
      { label: 'Teacher Profile', href: '/teacher/profile', icon: UserCheck },
    ],
    STUDENT: [
      { label: 'Student Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
      { label: 'My Enrolled Courses', href: '/student/courses', icon: BookOpen },
      { label: 'Tuition & Receipts', href: '/student/payments', icon: CreditCard },
      { label: 'My Attendance', href: '/student/attendance', icon: ClipboardCheck },
      { label: 'My Student Profile', href: '/student/profile', icon: UserCheck },
    ],
    CENTER_MANAGER: [
      { label: 'Manager Dashboard', href: '/center-manager/dashboard', icon: LayoutDashboard },
      { label: 'Courses Catalog', href: '/center-manager/courses', icon: BookOpen },
      { label: 'Tuition & Payments', href: '/center-manager/payments', icon: CreditCard },
      { label: 'Mark Attendance', href: '/center-manager/attendance', icon: ClipboardCheck, badge: 'Branch' },
      { label: 'Online Timetable', href: '/center-manager/classes', icon: Video },
      { label: 'Branch Students', href: '/center-manager/students', icon: GraduationCap },
      { label: 'Branch Profile', href: '/center-manager/profile', icon: UserCheck },
    ],
  };

  const navItems = roleNavItems[currentRole] || [];

  const getProfileHref = () => {
    switch (currentRole) {
      case 'ADMIN':
        return '/admin/profile';
      case 'TEACHER':
        return '/teacher/profile';
      case 'CENTER_MANAGER':
        return '/center-manager/profile';
      case 'STUDENT':
      default:
        return '/student/profile';
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-slate-200/90 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 shadow-xs font-sans',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-6 bg-slate-50/60">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-slate-200 shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">EnglishGate</h2>
              <p className="text-[10px] text-[#2563eb] font-bold tracking-wider uppercase">Sri Lanka LMS</p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 lg:hidden transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
          <div className="px-3 pb-2 flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
              {currentRole === 'STUDENT' ? 'STUDENT PORTAL' : `${currentRole.replace('_', ' ')} MENU`}
            </p>
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb] animate-pulse" />
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onClose()}
                className={cn(
                  'group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150',
                  isActive
                    ? 'bg-[#2563eb] text-white shadow-md shadow-blue-500/20 font-bold'
                    : 'text-slate-600 hover:bg-blue-50/80 hover:text-[#2563eb]'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110',
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#2563eb]'
                    )}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={cn(
                      'text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider',
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badge === 'Live'
                        ? 'bg-red-50 text-red-600 border border-red-200/80'
                        : item.badge === 'Zoom'
                        ? 'bg-sky-50 text-sky-800 border border-sky-200/80'
                        : 'bg-blue-50 text-[#2563eb] border border-blue-200/80'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* User Profile Mini Footer Card */}
        {user && (
          <div className="border-t border-slate-200/80 p-3 bg-slate-50/60">
            <Link
              href={getProfileHref()}
              onClick={() => onClose()}
              className="flex items-center gap-3 p-2 rounded-xl hover:bg-white hover:shadow-xs transition-all border border-transparent hover:border-slate-200 group"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#2563eb] to-[#3b82f6] text-white font-bold text-xs shadow-xs shrink-0 overflow-hidden">
                {user.profileImage ? (
                  <img src={user.profileImage} alt={user.firstName} className="h-full w-full object-cover" />
                ) : (
                  `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'EG'
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#2563eb] transition-colors">
                  {user.firstName} {user.lastName}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {user.userCode ? (
                    <span className="font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200/70 truncate">
                      {user.userCode}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 font-medium capitalize truncate">
                      {currentRole.replace('_', ' ')}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
