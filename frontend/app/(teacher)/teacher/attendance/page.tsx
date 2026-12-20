'use client';

import React, { Suspense } from 'react';
import { AttendanceManagerView } from '@/components/attendance/attendance-manager-view';
import { LoadingIndicator } from '@/components/common/loading-indicator';
import { ProtectedRoute } from '@/components/common/protected-route';

export default function TeacherAttendancePage() {
  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <Suspense
        fallback={
          <div className="p-12 text-center">
            <LoadingIndicator message="Loading Attendance Center..." />
          </div>
        }
      >
        <AttendanceManagerView role="TEACHER" />
      </Suspense>
    </ProtectedRoute>
  );
}

