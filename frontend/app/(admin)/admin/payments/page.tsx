'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { PaymentManagerView } from '@/components/payments/payment-manager-view';

export default function AdminPaymentsPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <PaymentManagerView role="ADMIN" />
    </ProtectedRoute>
  );
}
