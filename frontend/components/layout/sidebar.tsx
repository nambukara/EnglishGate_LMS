'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Briefcase,
  Building,
  UserPlus,
  UserCheck,
  BookOpen,
  Video,
  X,
  Compass,
  Headphones,
  CheckCircle,
  CreditCard,
  ClipboardCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/types';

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

  const roleNavItems: Record<UserRole, SidebarLink[]> = {
    ADMIN: [
      { label: 'Admin Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Courses Management', href: '/admin/courses', icon: BookOpen },
      { label: 'Online Zoom Classes', href: '/admin/zoom', icon: Video, badge: 'Live' },
      { label: 'All Users Roster', href: '/admin/users', icon: Users },
      { label: 'Students Roster', href: '/admin/users/students', icon: GraduationCap },
      { label: 'Teachers Faculty', href: '/admin/users/teachers', icon: Briefcase },
      { label: 'Center Managers', href: '/admin/users/center-managers', icon: Building },
      { label: 'Create New User', href: '/admin/users/create', icon: UserPlus },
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
      { label: 'Student Hub', href: '/student/dashboard', icon: LayoutDashboard },
      { label: 'My Enrolled Courses', href: '/student/courses', icon: BookOpen },
      { label: 'My Attendance', href: '/student/attendance', icon: ClipboardCheck },
      { label: 'Online Zoom Classes', href: '/student/classes', icon: Video, badge: 'Live' },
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

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-slate-200/90 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 shadow-sm',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-6 bg-slate-50/50">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-slate-200 shadow-sm shadow-blue-900/10 overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">EnglishGate</h2>
              <p className="text-[10px] text-blue-900 font-semibold tracking-wider uppercase">Sri Lanka LMS</p>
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
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {currentRole.replace('_', ' ')} MENU
            </p>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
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
                  'group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-150',
                  isActive
                    ? 'bg-gradient-to-r from-blue-900 via-blue-900 to-indigo-900 text-white shadow-sm shadow-blue-900/25'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110',
                      isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-900'
                    )}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={cn(
                      'text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider',
                      isActive ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-900'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Footer info in sidebar */}
        <div className="border-t border-slate-200/80 p-3.5 bg-slate-50/50 space-y-2">
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                <Compass className="h-3 w-3 text-blue-900" />
                Hybrid Campus
              </span>
              <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                Term 1 • 2026
              </span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Colombo, Kandy & Gampaha Centers + Live Zoom Virtual Classroom.
            </p>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span className="text-[10px]">EnglishGate v2.4</span>
            <Link href="/" className="text-[10px] text-blue-900 font-semibold hover:underline">
              Public Portal →
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
