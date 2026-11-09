'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, Menu, User, LogOut, Settings, GraduationCap, ChevronDown } from 'lucide-react';
import { UserRole } from '@/types';

export interface HeaderProps {
  currentRole: UserRole;
  onToggleSidebar?: () => void;
  instituteName?: string;
}

export function Header({ currentRole, onToggleSidebar, instituteName = 'EnglishGate' }: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [hasNotifications] = useState(true);

  const roleTitles: Record<UserRole, string> = {
    admin: 'Administrator',
    teacher: 'Teacher',
    student: 'Student',
    center_manager: 'Center Manager',
  };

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
          <Link href="/admin" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Admin</Link>
          <span>•</span>
          <Link href="/teacher" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Teacher</Link>
          <span>•</span>
          <Link href="/student" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Student</Link>
          <span>•</span>
          <Link href="/center-manager" className="px-1.5 py-0.5 rounded hover:bg-white hover:text-blue-900 transition-colors">Manager</Link>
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
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-900 text-white font-semibold text-xs">
              EG
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-800 leading-tight">Institute User</p>
              <p className="text-[10px] text-slate-500 capitalize">{currentRole.replace('_', ' ')}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">Signed in as</p>
                <p className="text-xs text-slate-500 truncate">demo.user@englishgate.lk</p>
              </div>
              <Link
                href="/login"
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                onClick={() => setProfileOpen(false)}
              >
                <User className="h-4 w-4 text-slate-400" />
                Profile Details
              </Link>
              <Link
                href="/login"
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
                onClick={() => setProfileOpen(false)}
              >
                <Settings className="h-4 w-4 text-slate-400" />
                Settings & Preferences
              </Link>
              <div className="border-t border-slate-100 my-1"></div>
              <Link
                href="/login"
                className="flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50"
                onClick={() => setProfileOpen(false)}
              >
                <LogOut className="h-4 w-4 text-red-500" />
                Sign Out
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

