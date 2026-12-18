'use client';

import React, { Suspense } from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { PaymentManagerView } from '@/components/payments/payment-manager-view';
import { LoadingIndicator } from '@/components/common/loading-indicator';

export default function CenterManagerPaymentsPage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <Suspense
        fallback={
          <div className="p-12 text-center">
            <LoadingIndicator message="Loading Tuition Payments..." />
          </div>
        }
      >
        <PaymentManagerView role="CENTER_MANAGER" />
      </Suspense>
    </ProtectedRoute>
  );
}
