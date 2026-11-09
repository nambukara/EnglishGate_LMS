import { BaseRepository } from '../common/base.repository';
import { ISubscriptionDocument, SubscriptionModel } from './subscriptions.model';

export class SubscriptionRepository extends BaseRepository<ISubscriptionDocument> {
  constructor() {
    super(SubscriptionModel);
  }

  public async findByUser(userId: string): Promise<ISubscriptionDocument[]> {
    return this.find({ userId });
  }

  public async findActiveByUser(userId: string): Promise<ISubscriptionDocument | null> {
    return this.findOne({
      userId,
      status: 'active',
      endDate: { $gte: new Date() },
    });
  }
}

export const subscriptionRepository = new SubscriptionRepository();

