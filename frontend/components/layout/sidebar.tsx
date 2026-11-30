'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  CreditCard,
  Settings,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LogOut,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { enrollmentsApi } from '@/services/enrollments';

export interface SidebarProps {
  currentRole: UserRole;
  isOpen: boolean;
  onClose: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface SidebarLink {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeType?: 'orange' | 'sky' | 'default';
  dotColor?: string;
}

export function Sidebar({
  currentRole,
  isOpen,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [enrolledCount, setEnrolledCount] = useState<number | null>(null);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      window.location.href = '/login';
    }
  };

  // Fetch enrolled courses count dynamically for students
  useEffect(() => {
    if (currentRole === 'STUDENT') {
      enrollmentsApi
        .getMyEnrolledCourses()
        .then((res) => {
          if (res?.data) {
            setEnrolledCount(res.data.length);
          }
        })
        .catch(() => { });
    }
  }, [currentRole]);

  const roleNavItems: Record<UserRole, SidebarLink[]> = {
    STUDENT: [
      {
        label: 'Courses',
        href: '/student/dashboard',
        icon: GraduationCap,
        badge: enrolledCount !== null ? enrolledCount : undefined,
        badgeType: 'orange',
        dotColor: 'bg-orange-500',
      },
      {
        label: 'Attendance',
        href: '/student/attendance',
        icon: Calendar,
        dotColor: 'bg-orange-500',
      },
      {
        label: 'Payments',
        href: '/student/payments',
        icon: CreditCard,
        dotColor: 'bg-cyan-400',
      },
      {
        label: 'Settings',
        href: '/student/profile',
        icon: Settings,
      },
    ],
    ADMIN: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Courses', href: '/admin/courses', icon: GraduationCap, badgeType: 'orange', dotColor: 'bg-orange-500' },
      { label: 'Payments', href: '/admin/payments', icon: CreditCard, dotColor: 'bg-cyan-400' },
      { label: 'Attendance', href: '/admin/attendance', icon: Calendar, dotColor: 'bg-orange-500' },
      {
        label: 'Live Studio',
        href: '/admin/zoom',
        icon: Video,
        badge: 'Live',
        badgeType: 'orange',
        dotColor: 'bg-rose-500',
      },
      { label: 'Team', href: '/admin/users', icon: Users, dotColor: 'bg-blue-600' },
      { label: 'SMS Broadcast', href: '/admin/sms', icon: MessageSquare, dotColor: 'bg-emerald-500' },
      { label: 'Welcome Popup', href: '/admin/welcome-popup', icon: Sparkles, dotColor: 'bg-purple-500' },
      { label: 'Settings', href: '/admin/profile', icon: Settings },
    ],
    TEACHER: [
      { label: 'Dashboard', href: '/teacher/dashboard', icon: LayoutDashboard },
      { label: 'Courses', href: '/teacher/courses', icon: GraduationCap, badgeType: 'orange', dotColor: 'bg-orange-500' },
      { label: 'Attendance', href: '/teacher/attendance', icon: Calendar, dotColor: 'bg-orange-500' },
      {
        label: 'Live Studio',
        href: '/teacher/classes',
        icon: Video,
        badge: 'Live',
        badgeType: 'orange',
        dotColor: 'bg-rose-500',
      },
      { label: 'Settings', href: '/teacher/profile', icon: Settings },
    ],
    CENTER_MANAGER: [
      { label: 'Dashboard', href: '/center-manager/dashboard', icon: LayoutDashboard },
      { label: 'Courses', href: '/center-manager/courses', icon: GraduationCap, badgeType: 'orange', dotColor: 'bg-orange-500' },
      { label: 'Payments', href: '/center-manager/payments', icon: CreditCard, dotColor: 'bg-cyan-400' },
      {
        label: 'Attendance',
        href: '/center-manager/attendance',
        icon: Calendar,
        dotColor: 'bg-orange-500',
      },
      { label: 'Team', href: '/center-manager/students', icon: Users, dotColor: 'bg-blue-600' },
      { label: 'Settings', href: '/center-manager/profile', icon: Settings },
    ],
  };

  const navItems = roleNavItems[currentRole] || [];

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Student Member'
    : 'Student';

  const displayEmail =
    user?.email || (user?.userCode ? `ID: ${user.userCode}` : 'student@englishgate.lk');

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'EG'
    : 'EG';

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar Container - Fixed, Stationary, and Matching Reference Image */}
      <aside
        className={cn(
          'relative fixed inset-y-0 left-0 z-50 flex flex-col h-screen max-h-screen bg-white border-r border-slate-200/80 transition-all duration-300 ease-in-out font-sans select-none shadow-xs lg:static lg:h-screen lg:max-h-screen lg:shrink-0',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64',
          isOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Mobile Close Button */}
        <div className="flex items-center justify-end px-3 pt-3 lg:hidden">
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 1. TOP HEADER WITH USER PROFILE (Identical to Reference Image) */}
        <div
          className={cn(
            'transition-all shrink-0',
            isCollapsed ? 'pt-5 pb-2.5 px-2 text-center' : 'pt-5 pb-2.5 px-4'
          )}
        >
          {isCollapsed ? (
            /* COLLAPSED RAIL TOP: Centered Avatar with Cyan Status Dot */
            <div className="flex justify-center">
              <Link
                href={
                  currentRole === 'STUDENT'
                    ? '/student/profile'
                    : `/${currentRole.toLowerCase().replace('_', '-')}/profile`
                }
                onClick={() => onClose()}
                className="relative block group"
                title={displayName}
              >
                <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-100 ring-2 ring-slate-100 flex items-center justify-center transition-transform group-hover:scale-105">
                  {user?.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={displayName}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-slate-200 to-slate-300 text-slate-700 font-bold text-sm flex items-center justify-center">
                      {initials}
                    </div>
                  )}
                </div>
                {/* Cyan Status Dot */}
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#00d2d3] border-2 border-white shadow-2xs" />
              </Link>
            </div>
          ) : (
            /* EXPANDED TOP: Full User Profile - Clean, uncluttered, matching screenshot */
            <Link
              href={
                currentRole === 'STUDENT'
                  ? '/student/profile'
                  : `/${currentRole.toLowerCase().replace('_', '-')}/profile`
              }
              onClick={() => onClose()}
              className="flex items-center gap-3 min-w-0 group rounded-2xl transition-colors"
              title={displayName}
            >
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-100 ring-2 ring-slate-100 flex items-center justify-center transition-transform group-hover:scale-105">
                  {user?.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={displayName}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-slate-200 to-slate-300 text-slate-700 font-bold text-sm flex items-center justify-center">
                      {initials}
                    </div>
                  )}
                </div>
                {/* Cyan Status Dot */}
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#00d2d3] border-2 border-white shadow-2xs" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-[14.5px] text-slate-900 leading-snug truncate group-hover:text-[#2563eb] transition-colors">
                  {displayName}
                </h3>
                <p className="text-xs text-slate-400 font-normal truncate mt-0.5">
                  {displayEmail}
                </p>
              </div>
            </Link>
          )}
        </div>

        {/* Thin Divider Line (Matching screenshot) */}
        <div className={cn('border-b border-slate-100 my-2 shrink-0', isCollapsed ? 'mx-3' : 'mx-4')} />

        {/* 2. NAVIGATION LIST (Matching reference image) */}
        <div
          className={cn(
            'flex-1 overflow-y-auto space-y-1.5 py-1',
            isCollapsed ? 'px-2.5' : 'px-3.5'
          )}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(`${item.href}/`)) ||
              (item.href === '/student/dashboard' &&
                (pathname === '/student/dashboard' || pathname.startsWith('/student/courses')));

            const hasBadge = item.badge !== undefined && item.badge !== null;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onClose()}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  'group flex items-center transition-all duration-150',
                  isCollapsed
                    ? 'w-11 h-11 mx-auto justify-center rounded-xl relative'
                    : 'w-full justify-between px-3.5 py-2.5 rounded-xl text-sm',
                  isActive
                    ? 'bg-[#f4f5f7] text-slate-900 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/90 font-medium'
                )}
              >
                {/* Left Side: Icon + Label */}
                <div
                  className={cn(
                    'flex items-center gap-3.5',
                    isCollapsed ? 'justify-center relative' : ''
                  )}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon
                      className={cn(
                        'h-5 w-5 shrink-0 transition-transform group-hover:scale-105',
                        isActive
                          ? 'text-slate-900 stroke-[2]'
                          : 'text-slate-500 group-hover:text-slate-800 stroke-[1.8]'
                      )}
                    />

                    {/* Collapsed Rail Dot Indicator on Top-Right of Icon (Exactly matching screenshot!) */}
                    {isCollapsed && (isActive || item.badgeType === 'orange' || item.badgeType === 'sky' || item.dotColor) && (
                      <span
                        className={cn(
                          'absolute -top-1 -right-1 w-2 h-2 rounded-full border border-white',
                          isActive
                            ? 'bg-[#2563eb]'
                            : item.badgeType === 'orange'
                              ? 'bg-orange-500'
                              : item.badgeType === 'sky'
                                ? 'bg-cyan-400'
                                : item.dotColor || 'bg-slate-400'
                        )}
                      />
                    )}
                  </div>

                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {/* Right Side Badge */}
                {!isCollapsed && hasBadge && (
                  <span
                    className={cn(
                      'text-xs font-semibold px-2 py-0.5 rounded-md leading-none transition-colors',
                      item.badgeType === 'orange'
                        ? 'bg-[#fff4ed] text-[#e04f16]'
                        : item.badgeType === 'sky'
                          ? 'bg-[#e8f7f9] text-[#0891b2]'
                          : 'bg-slate-100 text-slate-700'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Bottom Section: Logout Button & Collapse Control */}
        <div className={cn('shrink-0 border-t border-slate-100 py-2.5 space-y-1', isCollapsed ? 'px-2' : 'px-3')}>
          {/* Logout / Sign Out Button */}
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              'group flex items-center text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50/80 rounded-xl transition-all cursor-pointer',
              isCollapsed ? 'w-11 h-11 mx-auto justify-center' : 'w-full gap-3 px-3 py-2.5'
            )}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-4.5 w-4.5 text-rose-500 group-hover:text-rose-600 shrink-0 transition-transform group-hover:-translate-x-0.5" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>

          {/* Subtle Collapse / Expand Control */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={cn(
                'hidden lg:flex items-center text-xs font-medium text-slate-400 hover:text-slate-800 hover:bg-slate-100/70 rounded-xl transition-all cursor-pointer',
                isCollapsed ? 'w-11 h-11 mx-auto justify-center' : 'w-full gap-3 px-3 py-2'
              )}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4 text-slate-400 hover:text-[#2563eb]" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 text-slate-400" />
                  <span>Collapse sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
