import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { userService } from './users.service';
import { AuthenticatedRequest, UserRole, AccountStatus } from '../../types';

export class UserController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
    const search = req.query.search as string | undefined;
    const role = req.query.role as UserRole | undefined;
    const status = req.query.status as AccountStatus | undefined;
    const sortBy = req.query.sortBy as string | undefined;
    const sortOrder = req.query.sortOrder as 'asc' | 'desc' | undefined;

    const result = await userService.getUsers({
      page,
      limit,
      search,
      role,
      status,
      sortBy,
      sortOrder,
    });

    ApiResponse.success(res, 'Users fetched successfully', result.users, 200, result.meta);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.getUserById(req.params.id as string);
    ApiResponse.success(res, 'User fetched successfully', user);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.createUser(req.body, req.user?.id);
    ApiResponse.created(res, 'User created successfully', user);
  });

  public update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.updateUser(req.params.id as string, req.body, req.user?.id);
    ApiResponse.success(res, 'User updated successfully', user);
  });

  public updateStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { status, reason } = req.body;
    const user = await userService.updateUserStatus(
      req.params.id as string,
      status,
      req.user?.id,
      reason
    );
    ApiResponse.success(res, `User status updated to ${status}`, user);
  });
}

export const userController = new UserController();
