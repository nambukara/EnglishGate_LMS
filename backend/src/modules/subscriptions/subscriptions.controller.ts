import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { subscriptionService } from './subscriptions.service';

export class SubscriptionController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const subscriptions = await subscriptionService.getAllSubscriptions();
    ApiResponse.success(res, 'Subscriptions fetched successfully', subscriptions);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const subscription = await subscriptionService.getSubscriptionById(req.params.id as string);
    ApiResponse.success(res, 'Subscription fetched successfully', subscription);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const subscription = await subscriptionService.createSubscription(req.body);
    ApiResponse.created(res, 'Subscription created successfully', subscription);
  });
}

export const subscriptionController = new SubscriptionController();

