export type PaymentMethod = 'bank_transfer' | 'cash_at_center' | 'card_online';
export type PaymentStatus = 'pending' | 'verified' | 'failed' | 'refunded';

export interface IPayment {
  id: string;
  studentId: string;
  userId?: string;
  courseId: string;
  amountLKR: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  billingMonth?: string;
  receiptNumber: string;
  slipUrl?: string;
  notes?: string;
  recordedBy?: string;
  verifiedBy?: string;
  verifiedAt?: Date;
  subscriptionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePaymentDto {
  studentId?: string;
  userId?: string;
  courseId: string;
  amountLKR: number;
  paymentMethod: PaymentMethod;
  billingMonth?: string;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
  status?: PaymentStatus;
}

export interface PaymentStatsResponse {
  totalRevenueLKR: number;
  totalVerifiedCount: number;
  totalPendingCount: number;
  cashCollectedLKR: number;
  bankTransferLKR: number;
  activeSubscriptionsCount: number;
}
