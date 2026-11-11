'use client';

import React from 'react';
import { UserListView } from '@/components/admin/user-list-view';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function CenterManagerStudentsPage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <UserListView
        fixedRole="STUDENT"
        layoutRole="CENTER_MANAGER"
        title="Branch Student Learners"
        subtitle="Manage registered students, track enrollment statuses, and verify on-premise attendance records."
      />
    </ProtectedRoute>
  );
}

