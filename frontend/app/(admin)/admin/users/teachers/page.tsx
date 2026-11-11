'use client';

import React from 'react';
import { UserListView } from '@/components/admin/user-list-view';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function AdminTeachersPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <UserListView
        fixedRole="TEACHER"
        title="Teachers Directory"
        subtitle="Manage faculty teachers conducting physical lectures and live Zoom classes."
      />
    </ProtectedRoute>
  );
}

