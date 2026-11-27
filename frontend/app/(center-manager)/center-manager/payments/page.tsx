'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { PaymentManagerView } from '@/components/payments/payment-manager-view';

export default function CenterManagerPaymentsPage() {
  return (
    <ProtectedRoute allowedRoles={['CENTER_MANAGER', 'ADMIN']}>
      <PaymentManagerView role="CENTER_MANAGER" />
    </ProtectedRoute>
  );
}
