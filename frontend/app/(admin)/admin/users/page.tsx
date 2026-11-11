'use client';

import React from 'react';
import { UserListView } from '@/components/admin/user-list-view';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <UserListView
        title="All Users Management"
        subtitle="Manage and filter across all students, faculty teachers, center managers, and administrators."
      />
    </ProtectedRoute>
  );
}

