'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { UserRole } from '@/types';
import { LoadingIndicator } from './loading-indicator';
import { ErrorMessage } from './error-message';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        const redirectParam =
          currentPath && !currentPath.startsWith('/login')
            ? `?redirect=${encodeURIComponent(currentPath + window.location.search)}`
            : '';
        window.location.href = `/login${redirectParam}`;
      } else {
        router.push('/login');
      }
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <LoadingIndicator label="Verifying authorization..." fullScreen />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  if (user.status && user.status !== 'ACTIVE') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <ErrorMessage
          title="Account Not Active"
          message={`Your account status is currently ${user.status}. Please contact EnglishGate administration.`}
          onRetry={() => router.push('/login')}
        />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const roleHome: Record<UserRole, string> = {
      ADMIN: '/admin/dashboard',
      TEACHER: '/teacher/dashboard',
      CENTER_MANAGER: '/center-manager/dashboard',
      STUDENT: '/student/dashboard',
    };
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <ErrorMessage
          title="Access Denied"
          message={`Your current role (${user.role}) is not authorized to view this portal.`}
          onRetry={() => router.push(roleHome[user.role] || '/')}
        />
      </div>
    );
  }

  return <>{children}</>;
}

