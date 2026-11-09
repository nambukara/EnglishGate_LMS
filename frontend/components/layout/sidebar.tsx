'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  Briefcase,
  Building,
  Video,
  CreditCard,
  FileText,
  Calendar,
  X,
  Layers,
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
}

export function Sidebar({ currentRole, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const roleNavItems: Record<UserRole, SidebarLink[]> = {
    admin: [
      { label: 'Overview', href: '/admin', icon: LayoutDashboard },
      { label: 'Courses & Programs', href: '/admin#courses', icon: BookOpen },
      { label: 'User Directory', href: '/admin#users', icon: Users },
      { label: 'Students (200+)', href: '/admin#students', icon: GraduationCap },
      { label: 'Teachers (30+)', href: '/admin#teachers', icon: Briefcase },
      { label: 'Center Managers', href: '/admin#managers', icon: Building },
      { label: 'Enrollments', href: '/admin#enrollments', icon: Layers },
      { label: 'LKR Payments', href: '/admin#payments', icon: CreditCard },
    ],
    teacher: [
      { label: 'Teacher Overview', href: '/teacher', icon: LayoutDashboard },
      { label: 'My Hybrid Classes', href: '/teacher#classes', icon: BookOpen },
      { label: 'Zoom Live Sessions', href: '/teacher#zoom', icon: Video },
      { label: 'Student Roster', href: '/teacher#students', icon: GraduationCap },
      { label: 'Study Materials', href: '/teacher#content', icon: FileText },
      { label: 'Schedule', href: '/teacher#schedule', icon: Calendar },
    ],
    student: [
      { label: 'Student Overview', href: '/student', icon: LayoutDashboard },
      { label: 'Enrolled Courses', href: '/student#courses', icon: BookOpen },
      { label: 'Live Zoom Lectures', href: '/student#zoom', icon: Video },
      { label: 'Learning Content', href: '/student#content', icon: FileText },
      { label: 'Payments & Fees (LKR)', href: '/student#payments', icon: CreditCard },
    ],
    center_manager: [
      { label: 'Center Overview', href: '/center-manager', icon: LayoutDashboard },
      { label: 'Physical Batches', href: '/center-manager#batches', icon: Building },
      { label: 'Classroom Schedule', href: '/center-manager#rooms', icon: Calendar },
      { label: 'In-Center Attendance', href: '/center-manager#attendance', icon: Users },
      { label: 'Counter Cash / Slips', href: '/center-manager#fees', icon: CreditCard },
    ],
  };

  const navItems = roleNavItems[currentRole] || [];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-900 text-white font-bold text-sm">
              EG
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">EnglishGate</h2>
              <p className="text-[11px] text-slate-500 font-medium">Sri Lanka LMS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onClose()}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-white' : 'text-slate-500')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Footer info in sidebar */}
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Hybrid Institute Model</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Physical Centers & Online Classes across Sri Lanka</p>
          </div>
        </div>
      </aside>
    </>
  );
}

