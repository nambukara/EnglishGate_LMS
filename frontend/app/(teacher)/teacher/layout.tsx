import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>{children}</ProtectedRoute>;
}

