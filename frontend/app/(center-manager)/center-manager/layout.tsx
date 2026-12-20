import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function CenterManagerLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>{children}</ProtectedRoute>;
}

