import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/apiResponse';
import { healthService } from './health.service';
import { asyncHandler } from '../../utils/asyncHandler';

export class HealthController {
  public checkSystem = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const data = healthService.getSystemHealth();
    ApiResponse.success(res, 'API is running', data, 200);
  });

  public checkDatabase = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const data = await healthService.getDatabaseHealth();
    const isHealthy = data.status === 'connected';
    const statusCode = isHealthy ? 200 : 503;
    const message = isHealthy ? 'Database is healthy and connected' : 'Database connection is not healthy';

    res.status(statusCode).json({
      success: isHealthy,
      message,
      data,
    });
  });
}

export const healthController = new HealthController();

