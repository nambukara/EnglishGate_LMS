import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { publicService } from './public.service';

export class PublicController {
  public getCourses = asyncHandler(async (req: Request, res: Response) => {
    const { courses, pagination } = await publicService.getPublicCourses(req.query as any);
    ApiResponse.paginated(res, 'Active courses retrieved successfully', courses, pagination);
  });

  public getCourseById = asyncHandler(async (req: Request, res: Response) => {
    const course = await publicService.getPublicCourseById(req.params.id as string);
    ApiResponse.success(res, 'Course retrieved successfully', course);
  });

  public getInstitute = asyncHandler(async (_req: Request, res: Response) => {
    const info = await publicService.getInstituteInfo();
    ApiResponse.success(res, 'Institute public information retrieved successfully', info);
  });

  public submitInquiry = asyncHandler(async (req: Request, res: Response) => {
    const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const result = await publicService.submitContactInquiry({
      ...req.body,
      ipAddress,
      userAgent,
    });

    ApiResponse.created(res, result.message, { id: result.id });
  });
}

export const publicController = new PublicController();

