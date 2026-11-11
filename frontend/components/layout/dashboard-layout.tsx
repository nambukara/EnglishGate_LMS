'use client';

import React, { useState } from 'react';
import { Header } from './header';
import { Sidebar } from './sidebar';
import { Breadcrumbs } from './breadcrumbs';
import { UserRole, BreadcrumbItem } from '@/types';

export interface DashboardLayoutProps {
  currentRole: UserRole;
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardLayout({
  currentRole,
  breadcrumbs = [],
  title,
  subtitle,
  action,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50/60 text-slate-900">
      <Sidebar
        currentRole={currentRole}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          currentRole={currentRole}
          onToggleSidebar={() => setSidebarOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Breadcrumbs items={breadcrumbs} />
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {title}
                </h1>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
              </div>
              {action && <div className="flex items-center gap-3">{action}</div>}
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

