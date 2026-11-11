'use client';

import React from 'react';
import { UserListView } from '@/components/admin/user-list-view';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function AdminStudentsPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <UserListView
        fixedRole="STUDENT"
        title="Students Directory"
        subtitle="Manage enrolled physical, online, and hybrid student learners at EnglishGate."
      />
    </ProtectedRoute>
  );
}

