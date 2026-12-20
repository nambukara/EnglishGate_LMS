import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['ADMIN', 'CENTER_MANAGER']}>{children}</ProtectedRoute>;
}

