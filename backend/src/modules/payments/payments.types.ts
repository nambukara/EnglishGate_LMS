export type PaymentMethod = 'bank_transfer' | 'cash_at_center' | 'card_online';
export type PaymentStatus = 'pending' | 'verified' | 'failed' | 'refunded';

export interface IPayment {
  id: string;
  studentId: string;
  courseId?: string;
  amountLKR: number;
  currency: 'LKR';
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
}

export interface CreatePaymentDto {
  studentId: string;
  courseId?: string;
  amountLKR: number;
  paymentMethod: PaymentMethod;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
}

