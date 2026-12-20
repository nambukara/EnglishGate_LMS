export type SubscriptionPlan = 'monthly' | 'termly' | 'annual';
export type SubscriptionStatus = 'active' | 'expired' | 'pending' | 'cancelled';

export interface ISubscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: Date;
  endDate: Date;
  priceLKR: number;
}

export interface CreateSubscriptionDto {
  userId: string;
  courseId: string;
  plan: SubscriptionPlan;
  priceLKR: number;
  durationMonths: number;
}

