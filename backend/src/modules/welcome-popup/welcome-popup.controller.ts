import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { welcomePopupService } from './welcome-popup.service';

export class WelcomePopupController {
  public getActiveSlides = asyncHandler(async (_req: Request, res: Response) => {
    const slides = await welcomePopupService.getActiveSlides();
    ApiResponse.success(res, 'Active welcome popup slides retrieved successfully', slides);
  });

  public getAllSlides = asyncHandler(async (_req: Request, res: Response) => {
    const slides = await welcomePopupService.getAllSlides();
    ApiResponse.success(res, 'All welcome popup slides retrieved successfully', slides);
  });

  public createSlide = asyncHandler(async (req: Request, res: Response) => {
    const slide = await welcomePopupService.createSlide(req.body);
    ApiResponse.created(res, 'Welcome popup slide created successfully', slide);
  });

  public updateSlide = asyncHandler(async (req: Request, res: Response) => {
    const slide = await welcomePopupService.updateSlide(req.params.id as string, req.body);
    ApiResponse.success(res, 'Welcome popup slide updated successfully', slide);
  });

  public deleteSlide = asyncHandler(async (req: Request, res: Response) => {
    const result = await welcomePopupService.deleteSlide(req.params.id as string);
    ApiResponse.success(res, result.message, result);
  });
}

export const welcomePopupController = new WelcomePopupController();
