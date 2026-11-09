import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { userService } from './users.service';

export class UserController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const users = await userService.getAllUsers();
    ApiResponse.success(res, 'Users fetched successfully', users);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.getUserById(req.params.id as string);
    ApiResponse.success(res, 'User fetched successfully', user);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.createUser(req.body);
    ApiResponse.created(res, 'User created successfully', user);
  });

  public update = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.updateUser(req.params.id as string, req.body);
    ApiResponse.success(res, 'User updated successfully', user);
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const result = await userService.deleteUser(req.params.id as string);
    ApiResponse.success(res, 'User deleted successfully', result);
  });
}

export const userController = new UserController();

