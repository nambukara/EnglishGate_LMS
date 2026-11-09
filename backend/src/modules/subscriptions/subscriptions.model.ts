import mongoose, { Schema, Document } from 'mongoose';
import { SubscriptionPlan, SubscriptionStatus } from './subscriptions.types';

export interface ISubscriptionDocument extends Document {
  userId: mongoose.Types.ObjectId;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: Date;
  endDate: Date;
  priceLKR: number;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscriptionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: {
      type: String,
      enum: ['monthly', 'termly', 'annual'],
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'pending', 'cancelled'],
      default: 'pending',
      index: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    priceLKR: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

export const SubscriptionModel = mongoose.model<ISubscriptionDocument>('Subscription', subscriptionSchema);

