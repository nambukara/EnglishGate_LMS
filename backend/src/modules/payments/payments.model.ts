import mongoose, { Schema, Document } from 'mongoose';
import { PaymentMethod, PaymentStatus } from './payments.types';

export interface IPaymentDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  amountLKR: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  billingMonth?: string;
  receiptNumber: string;
  slipUrl?: string;
  notes?: string;
  recordedBy?: mongoose.Types.ObjectId;
  verifiedBy?: mongoose.Types.ObjectId;
  verifiedAt?: Date;
  subscriptionId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPaymentDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    amountLKR: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'LKR', uppercase: true },
    paymentMethod: {
      type: String,
      enum: ['bank_transfer', 'cash_at_center', 'card_online'],
      default: 'cash_at_center',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'failed', 'refunded'],
      default: 'verified',
      index: true,
    },
    billingMonth: { type: String, trim: true },
    receiptNumber: { type: String, required: true, unique: true, trim: true, index: true },
    slipUrl: { type: String, trim: true },
    notes: { type: String, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    subscriptionId: { type: Schema.Types.ObjectId, ref: 'Subscription' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, any>) {
        ret.id = ret._id ? ret._id.toString() : undefined;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const PaymentModel = mongoose.model<IPaymentDocument>('Payment', paymentSchema);
