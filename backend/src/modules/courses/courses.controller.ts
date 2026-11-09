import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { courseService } from './courses.service';

export class CourseController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const courses = await courseService.getAllCourses();
    ApiResponse.success(res, 'Courses fetched successfully', courses);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const course = await courseService.getCourseById(req.params.id as string);
    ApiResponse.success(res, 'Course fetched successfully', course);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const course = await courseService.createCourse(req.body);
    ApiResponse.created(res, 'Course created successfully', course);
  });
}

export const courseController = new CourseController();

