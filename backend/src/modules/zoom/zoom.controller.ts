import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { zoomService } from './zoom.service';

export class ZoomController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const meetings = await zoomService.getAllMeetings();
    ApiResponse.success(res, 'Zoom meetings fetched successfully', meetings);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const meeting = await zoomService.getMeetingById(req.params.id as string);
    ApiResponse.success(res, 'Zoom meeting fetched successfully', meeting);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const meeting = await zoomService.createMeeting(req.body);
    ApiResponse.created(res, 'Zoom meeting scheduled successfully', meeting);
  });
}

export const zoomController = new ZoomController();

