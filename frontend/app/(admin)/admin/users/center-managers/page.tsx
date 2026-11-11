'use client';

import React from 'react';
import { UserListView } from '@/components/admin/user-list-view';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function AdminCenterManagersPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <UserListView
        fixedRole="CENTER_MANAGER"
        title="Center Managers Directory"
        subtitle="Manage branch managers overseeing Colombo, Kandy, and regional branches."
      />
    </ProtectedRoute>
  );
}

