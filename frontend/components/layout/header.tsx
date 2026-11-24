'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Menu,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Video,
  FileText,
  CreditCard,
  CheckCircle,
} from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';

export interface HeaderProps {
  currentRole: UserRole;
  onToggleSidebar?: () => void;
  instituteName?: string;
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'zoom' | 'material' | 'payment';
}

export function Header({ currentRole, onToggleSidebar, instituteName = 'EnglishGate' }: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Sample realistic notifications for Sri Lankan hybrid LMS
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      title: 'Live Zoom Class in 15 Minutes',
      description: 'IELTS Academic - Interactive Speaking Drill begins at 6:00 PM.',
      time: '10m ago',
      read: false,
      type: 'zoom',
    },
    {
      id: 'n-2',
      title: 'New Study Material Uploaded',
      description: 'Module 3: Advanced Phrasal Verbs PDF is now accessible.',
      time: '1h ago',
      read: false,
      type: 'material',
    },
    {
      id: 'n-3',
      title: 'Monthly Subscription Active',
      description: 'Billing cycle tuition status is verified active.',
      time: '1d ago',
      read: true,
      type: 'payment',
    },
  ]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const roleConfigs: Record<UserRole, { title: string; badgeClass: string }> = {
    ADMIN: {
      title: 'Administrator',
      badgeClass: 'bg-blue-50 text-[#0c2340] border-blue-200/90 font-bold',
    },
    TEACHER: {
      title: 'Faculty Teacher',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 font-bold',
    },
    STUDENT: {
      title: 'Enrolled Student',
      badgeClass: 'bg-sky-50 text-sky-900 border-sky-200/90 font-bold',
    },
    CENTER_MANAGER: {
      title: 'Branch Manager',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-200/90 font-bold',
    },
  };

  const getProfileLink = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return '/admin/profile';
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
  const initials = user
    ? `${user.firstName[0] || ''}${user.lastName[0] || ''}`.toUpperCase()
    : 'EG';

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 backdrop-blur-xl shadow-2xs font-sans">
      {/* Left side: Mobile Toggle & Institute Logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors lg:hidden"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-slate-200 shadow-xs shadow-[#0c2340]/10 group-hover:scale-105 transition-transform overflow-hidden">
            <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-[#0c2340]">{instituteName}</span>
              <span className="text-[10px] font-bold tracking-wider uppercase text-[#c9182b] bg-red-50 px-1.5 py-0.2 rounded border border-red-200/70 hidden xs:inline-block">
                LMS
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium leading-none">Sri Lanka Hybrid Institute</p>
          </div>
        </Link>

        <span
          className={`hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] ${roleConfigs[currentRole].badgeClass}`}
        >
          {roleConfigs[currentRole].title}
        </span>
      </div>

      {/* Right side: Role Switcher & User Profile */}
      <div className="flex items-center gap-3">
        {/* Modern Segmented Role Switcher */}
        <div className="hidden lg:flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/70 text-xs">
          <span className="text-[11px] font-bold text-slate-400 px-2 uppercase tracking-wider">Portal:</span>
          {[
            { label: 'Admin', href: '/admin/dashboard' },
            { label: 'Teacher', href: '/teacher/dashboard' },
            { label: 'Student', href: '/student/dashboard' },
            { label: 'Manager', href: '/center-manager/dashboard' },
          ].map((r) => {
            const isCurr = pathname.startsWith(r.href.replace('/dashboard', ''));
            return (
              <Link
                key={r.label}
                href={r.href}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                  isCurr
                    ? 'bg-[#0c2340] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {r.label}
              </Link>
            );
          })}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100/80 hover:text-slate-900 transition-colors"
            aria-label="View notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#c9182b] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#c9182b]"></span>
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 px-1">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Notifications</h4>
                  <p className="text-[10px] text-slate-500">{unreadCount} unread notices</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] font-semibold text-[#0c2340] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto py-1">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-2.5 rounded-xl transition-colors flex items-start gap-2.5 ${
                      !n.read ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="mt-0.5 rounded-lg p-1.5 bg-white border border-slate-200 text-[#0c2340] shrink-0">
                      {n.type === 'zoom' && <Video className="h-3.5 w-3.5 text-blue-700" />}
                      {n.type === 'material' && <FileText className="h-3.5 w-3.5 text-emerald-700" />}
                      {n.type === 'payment' && <CreditCard className="h-3.5 w-3.5 text-purple-700" />}
                    </div>
                    <div className="flex-1 space-y-0.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{n.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 rounded-xl p-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#0c2340] to-[#1e3a8a] text-white font-bold text-xs shadow-2xs overflow-hidden">
              {user?.profileImage ? (
                <img src={user.profileImage} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-900 leading-tight">{displayName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {user?.userCode ? (
                  <span className="font-mono text-[10px] font-bold text-[#0c2340] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200/70">
                    {user.userCode}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500 font-medium capitalize">
                    {currentRole.replace('_', ' ')}
                  </span>
                )}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
              <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/60 rounded-xl mb-1">
                <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                {user?.userCode && (
                  <p className="text-[11px] font-mono font-bold text-[#0c2340] mt-0.5">ID: {user.userCode}</p>
                )}
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{displayEmail}</p>
                <div className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full w-fit border border-emerald-200">
                  <CheckCircle className="h-3 w-3" />
                  Account Active
                </div>
              </div>

              <Link
                href={getProfileLink(currentRole)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                onClick={() => setProfileOpen(false)}
              >
                <UserIcon className="h-4 w-4 text-slate-400" />
                Profile & Account Settings
              </Link>

              <div className="border-t border-slate-100 my-1"></div>

              <button
                type="button"
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                onClick={async () => {
                  setProfileOpen(false);
                  await logout();
                }}
              >
                <LogOut className="h-4 w-4 text-rose-500" />
                Sign Out of Session
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
