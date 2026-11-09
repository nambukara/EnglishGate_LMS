import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { centerManagerService } from './center-managers.service';

export class CenterManagerController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const managers = await centerManagerService.getAllCenterManagers();
    ApiResponse.success(res, 'Center managers fetched successfully', managers);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const manager = await centerManagerService.getCenterManagerById(req.params.id as string);
    ApiResponse.success(res, 'Center manager fetched successfully', manager);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const manager = await centerManagerService.createCenterManager(req.body);
    ApiResponse.created(res, 'Center manager created successfully', manager);
  });
}

export const centerManagerController = new CenterManagerController();

