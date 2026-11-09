import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { contentService } from './content.service';

export class ContentController {
  public getAll = asyncHandler(async (req: Request, res: Response) => {
    const courseId = req.query.courseId as string | undefined;
    if (courseId) {
      const items = await contentService.getContentByCourse(courseId);
      return ApiResponse.success(res, 'Course content fetched successfully', items);
    }
    const items = await contentService.getAllContent();
    return ApiResponse.success(res, 'All content fetched successfully', items);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const item = await contentService.getContentById(req.params.id as string);
    ApiResponse.success(res, 'Content item fetched successfully', item);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const item = await contentService.createContent(req.body);
    ApiResponse.created(res, 'Content item created successfully', item);
  });
}

export const contentController = new ContentController();

