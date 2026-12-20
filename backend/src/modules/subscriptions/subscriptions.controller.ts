import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { subscriptionService } from './subscriptions.service';
import { AuthenticatedRequest } from '../../types';

export class SubscriptionController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const subscriptions = await subscriptionService.getAllSubscriptions(req.user, { page, limit });
    ApiResponse.success(res, 'Subscriptions fetched successfully', subscriptions);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const subscription = await subscriptionService.getSubscriptionById(req.params.id as string, req.user);
    ApiResponse.success(res, 'Subscription fetched successfully', subscription);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const subscription = await subscriptionService.createSubscription(req.body);
    ApiResponse.created(res, 'Subscription created successfully', subscription);
  });
}

export const subscriptionController = new SubscriptionController();

