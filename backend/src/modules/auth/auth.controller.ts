import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { authService } from './auth.service';

export class AuthController {
  public login = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    ApiResponse.success(res, 'Login endpoint ready', result);
  });

  public register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    ApiResponse.created(res, 'Registration endpoint ready', result);
  });

  public logout = asyncHandler(async (_req: Request, res: Response) => {
    const result = await authService.logout('token');
    ApiResponse.success(res, 'Logout successful', result);
  });
}

export const authController = new AuthController();

