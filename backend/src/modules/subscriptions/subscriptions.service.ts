import { subscriptionRepository } from './subscriptions.repository';
import { CreateSubscriptionDto } from './subscriptions.types';
import { ApiError } from '../../utils/apiError';

export class SubscriptionService {
  private subscriptionRepo = subscriptionRepository;

  public async getAllSubscriptions() {
    return this.subscriptionRepo.find();
  }

  public async getSubscriptionById(id: string) {
    const sub = await this.subscriptionRepo.findById(id);
    if (!sub) {
      throw ApiError.notFound('Subscription not found');
    }
    return sub;
  }

  public async createSubscription(dto: CreateSubscriptionDto) {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + dto.durationMonths);

    return this.subscriptionRepo.create({
      userId: dto.userId as unknown as import('mongoose').Types.ObjectId,
      plan: dto.plan,
      priceLKR: dto.priceLKR,
      startDate,
      endDate,
      status: 'active',
    });
  }
}

export const subscriptionService = new SubscriptionService();

