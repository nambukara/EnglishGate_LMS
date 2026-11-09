import mongoose, { Schema, Document } from 'mongoose';
import { PaymentMethod, PaymentStatus } from './payments.types';

export interface IPaymentDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  courseId?: mongoose.Types.ObjectId;
  amountLKR: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  receiptNumber?: string;
  slipUrl?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPaymentDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', index: true },
    amountLKR: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'LKR', uppercase: true },
    paymentMethod: {
      type: String,
      enum: ['bank_transfer', 'cash_at_center', 'card_online'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    receiptNumber: { type: String, trim: true },
    slipUrl: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

export const PaymentModel = mongoose.model<IPaymentDocument>('Payment', paymentSchema);

