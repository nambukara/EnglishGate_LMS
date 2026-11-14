import mongoose, { Schema, Document } from 'mongoose';
import { SubscriptionPlan, SubscriptionStatus } from './subscriptions.types';

export interface ISubscriptionDocument extends Document {
  userId: mongoose.Types.ObjectId;
  studentId?: mongoose.Types.ObjectId;
  courseId: mongoose.Types.ObjectId;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  billingMonth?: string;
  startDate: Date;
  endDate: Date;
  priceLKR: number;
  paymentId?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscriptionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', index: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    plan: {
      type: String,
      enum: ['monthly', 'termly', 'annual'],
      default: 'monthly',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'pending', 'cancelled'],
      default: 'active',
      index: true,
    },
    billingMonth: { type: String, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    priceLKR: { type: Number, required: true, min: 0 },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    notes: { type: String, trim: true },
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

export const SubscriptionModel = mongoose.model<ISubscriptionDocument>('Subscription', subscriptionSchema);
