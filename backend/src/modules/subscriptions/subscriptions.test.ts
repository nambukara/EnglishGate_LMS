import { subscriptionService } from './subscriptions.service';

describe('Subscriptions Module - Foundation Tests', () => {
  it('should have subscriptionService defined', () => {
    expect(subscriptionService).toBeDefined();
    expect(typeof subscriptionService.getAllSubscriptions).toBe('function');
    expect(typeof subscriptionService.createSubscription).toBe('function');
  });
});

