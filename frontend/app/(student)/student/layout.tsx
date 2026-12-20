import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>{children}</ProtectedRoute>;
}

