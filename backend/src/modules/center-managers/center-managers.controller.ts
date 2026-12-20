import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { centerManagerService } from './center-managers.service';
import { AuthenticatedRequest } from '../../types';

export class CenterManagerController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const managers = await centerManagerService.getAllCenterManagers({ page, limit });
    ApiResponse.success(res, 'Center managers fetched successfully', managers);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const manager = await centerManagerService.getCenterManagerById(req.params.id as string, req.user);
    ApiResponse.success(res, 'Center manager fetched successfully', manager);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const manager = await centerManagerService.createCenterManager(req.body);
    ApiResponse.created(res, 'Center manager created successfully', manager);
  });
}

export const centerManagerController = new CenterManagerController();

