'use client';

import React, { useState, useEffect } from 'react';
import { Header } from './header';
import { Sidebar } from './sidebar';
import { Breadcrumbs } from './breadcrumbs';
import { UserRole, BreadcrumbItem } from '@/types';
import { LoadingScreen } from '@/components/common/loading-screen';

export interface DashboardLayoutProps {
  currentRole: UserRole;
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  isLoading?: boolean;
  loadingMessage?: string;
}

export function DashboardLayout({
  currentRole,
  breadcrumbs = [],
  title,
  subtitle,
  action,
  children,
  isLoading = false,
  loadingMessage,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Load saved sidebar collapsed state on desktop
  useEffect(() => {
    try {
      const saved = localStorage.getItem('englishgate_sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('englishgate_sidebar_collapsed', String(next));
      } catch {
        // Ignore localStorage errors
      }
      return next;
    });
  };

  // If page content is still loading, show full animated logo screen
  if (isLoading) {
    return <LoadingScreen fullScreen={true} message={loadingMessage || `Loading ${title}...`} />;
  }

  return (
    <div className="flex h-screen max-h-screen w-full overflow-hidden bg-slate-50/70 text-slate-900 font-sans">
      <Sidebar
        currentRole={currentRole}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div className="flex flex-1 flex-col h-screen max-h-screen overflow-hidden min-w-0">
        <Header
          currentRole={currentRole}
          onToggleSidebar={() => setSidebarOpen(true)}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
              <div className="space-y-1">
                <Breadcrumbs items={breadcrumbs} />
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-slate-900 font-sans break-words">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-2xl leading-relaxed font-sans">
                    {subtitle}
                  </p>
                )}
              </div>
              {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
