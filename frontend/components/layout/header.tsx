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
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ExternalLink,
} from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';

export interface HeaderProps {
  currentRole: UserRole;
  onToggleSidebar?: () => void;
  instituteName?: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  type: 'zoom' | 'material' | 'payment';
}

export function Header({
  currentRole,
  onToggleSidebar,
  instituteName = 'EnglishGate',
  isCollapsed = false,
  onToggleCollapse,
}: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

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
      title: 'Admin Portal',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200/90 font-bold',
    },
    TEACHER: {
      title: 'Teacher Portal',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 font-bold',
    },
    STUDENT: {
      title: 'Student Portal',
      badgeClass: 'bg-blue-50 text-[#2563eb] border-blue-200/90 font-bold',
    },
    CENTER_MANAGER: {
      title: 'Manager Portal',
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

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Student Member'
    : 'Student';

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'EG'
    : 'EG';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 backdrop-blur-xl shadow-2xs font-sans">
      {/* Left side: Sidebar Toggle & Official Landing Page Branding */}
      <div className="flex items-center gap-3">
        {/* Mobile Toggle Button */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors lg:hidden cursor-pointer"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop Sidebar Collapse / Expand Toggle Button (Right next to Brand) */}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-[#2563eb] transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
        )}

        {/* Official Brand Logo & Name (Exact match to Landing Page) */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
          </div>
          <div className="leading-tight">
            <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 block leading-tight">
              {instituteName}
            </span>
            <span className="block text-[10px] font-bold tracking-wider uppercase text-[#2563eb]">
              Institute Sri Lanka
            </span>
          </div>
        </Link>

        {/* Role Pill Badge */}
        <span
          className={`hidden sm:inline-flex items-center rounded-full border px-3 py-0.5 text-xs ${roleConfigs[currentRole].badgeClass}`}
        >
          {roleConfigs[currentRole].title}
        </span>
      </div>

      {/* Right side: Quick Links, Notifications & User Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Quick Link to Courses Catalog (Matches Landing Page) */}
        <Link
          href="/courses"
          className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#2563eb] hover:bg-blue-50/70 border border-slate-200/80 rounded-full px-3.5 py-1.5 transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#2563eb]" />
          <span>Courses Catalog</span>
        </Link>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2563eb] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2563eb]"></span>
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-[-10px] sm:right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 px-1">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Notifications</h4>
                  <p className="text-[10px] text-slate-500">{unreadCount} unread notices</p>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] font-semibold text-[#2563eb] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto py-1">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No new notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="py-2.5 px-2 hover:bg-slate-50 rounded-xl transition-colors">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{n.description}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill Menu (Matches Landing Page Style) */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 p-1 pl-1.5 sm:pr-2.5 rounded-full border border-slate-200/90 hover:border-blue-200 hover:bg-blue-50/40 transition-all cursor-pointer"
          >
            {/* Avatar with Status Dot */}
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-100 ring-1 ring-slate-200 flex items-center justify-center">
                {user?.profileImage ? (
                  <img src={user.profileImage} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-slate-200 to-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center">
                    {initials}
                  </div>
                )}
              </div>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#00d2d3] border-2 border-white" />
            </div>

            <span className="hidden sm:inline-block text-xs font-bold text-slate-800 max-w-[120px] truncate">
              {user?.firstName || 'Account'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email}</p>
                {user?.userCode && (
                  <span className="inline-block font-mono text-[10px] font-bold text-[#2563eb] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/70 mt-1.5">
                    {user.userCode}
                  </span>
                )}
              </div>

              <div className="py-1">
                <Link
                  href={getProfileLink(currentRole)}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#2563eb] rounded-xl transition-colors"
                >
                  <UserIcon className="h-4 w-4" />
                  <span>My Profile</span>
                </Link>

                <Link
                  href={
                    currentRole === 'ADMIN'
                      ? '/admin/courses'
                      : currentRole === 'TEACHER'
                        ? '/teacher/courses'
                        : currentRole === 'CENTER_MANAGER'
                          ? '/center-manager/courses'
                          : '/student/dashboard'
                  }
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#2563eb] rounded-xl transition-colors"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{currentRole === 'STUDENT' ? 'My Courses' : 'Courses'}</span>
                </Link>

                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#2563eb] rounded-xl transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>View Public Site</span>
                </Link>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
