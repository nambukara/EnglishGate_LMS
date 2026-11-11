'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, Menu, User as UserIcon, LogOut, Settings, GraduationCap, ChevronDown } from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';

export interface HeaderProps {
  currentRole: UserRole;
  onToggleSidebar?: () => void;
  instituteName?: string;
}

export function Header({ currentRole, onToggleSidebar, instituteName = 'EnglishGate' }: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [hasNotifications] = useState(true);
  const { user, logout } = useAuth();

  const roleTitles: Record<UserRole, string> = {
    ADMIN: 'Administrator',
    TEACHER: 'Teacher',
    STUDENT: 'Student',
    CENTER_MANAGER: 'Center Manager',
  };

  const getProfileLink = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'TEACHER':
        return '/teacher/profile';
      case 'STUDENT':
        return '/student/profile';
      case 'CENTER_MANAGER':
        return '/center-manager/profile';
      default:
        return '/login';
    }
  };

  const displayName = user ? `${user.firstName} ${user.lastName}` : 'Institute User';
  const displayEmail = user ? user.email : 'demo.user@englishgate.lk';
  const initials = user ? `${user.firstName[0] || ''}${user.lastName[0] || ''}` : 'EG';

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-blue-900" />
          <span className="font-bold text-lg tracking-tight text-blue-950">{instituteName}</span>
          <span className="hidden sm:inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
            {roleTitles[currentRole]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Role Switcher for previewing foundation */}
        <div className="hidden md:flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
          <span className="font-medium">Switch View:</span>
          <Link href="/admin/dashboard" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Admin</Link>
          <span>•</span>
          <Link href="/teacher/dashboard" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Teacher</Link>
          <span>•</span>
          <Link href="/student/dashboard" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Student</Link>
          <span>•</span>
          <Link href="/center-manager/dashboard" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Manager</Link>
        </div>

        {/* Notifications */}
        <button
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 transition-colors"
          aria-label="View notifications"
        >
          <Bell className="h-5 w-5" />
          {hasNotifications && (
            <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
            </span>
          )}
        </button>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 rounded-lg p-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-900 text-white font-semibold text-xs uppercase">
              {initials}
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-800 leading-tight">{displayName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {user?.userCode && (
                  <span className="font-mono text-[10px] font-bold text-blue-900 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                    {user.userCode}
                  </span>
                )}
                <span className="text-[10px] text-slate-500 capitalize">{currentRole.replace('_', ' ')}</span>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-slate-200 bg-white py-1 shadow-lg z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900 truncate">{displayName}</p>
                {user?.userCode && (
                  <p className="text-[11px] font-mono font-bold text-blue-900 mt-0.5">ID: {user.userCode}</p>
                )}
                <p className="text-xs text-slate-500 truncate">{displayEmail}</p>
              </div>
              <Link
                href={getProfileLink(currentRole)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                onClick={() => setProfileOpen(false)}
              >
                <UserIcon className="h-4 w-4 text-slate-400" />
                Profile Details
              </Link>
              <div className="border-t border-slate-100 my-1"></div>
              <button
                type="button"
                className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50"
                onClick={async () => {
                  setProfileOpen(false);
                  await logout();
                }}
              >
                <LogOut className="h-4 w-4 text-red-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

