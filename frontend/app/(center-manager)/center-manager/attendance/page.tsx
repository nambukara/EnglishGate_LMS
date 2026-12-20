'use client';

import React, { Suspense } from 'react';
import { AttendanceManagerView } from '@/components/attendance/attendance-manager-view';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function CenterManagerAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <Suspense
        fallback={
          <div className="p-12 text-center">
            <LoadingIndicator message="Loading Attendance Operations..." />
          </div>
        }
      >
        <AttendanceManagerView role="CENTER_MANAGER" />
      </Suspense>
    </ProtectedRoute>
  );
}

