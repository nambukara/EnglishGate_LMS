import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { courseService } from './courses.service';

export class CourseController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { courses, pagination } = await courseService.getCourses(req.user!, req.query);
    ApiResponse.paginated(res, 'Courses fetched successfully', courses, pagination);
  });

  public getStats = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const stats = await courseService.getCourseStats();
    ApiResponse.success(res, 'Course statistics fetched successfully', stats);
  });

  public getPublicCourses = asyncHandler(async (req: any, res: Response) => {
    const { courses, pagination } = await courseService.getPublicCourses(req.query);
    ApiResponse.paginated(res, 'Public courses fetched successfully', courses, pagination);
  });

  public getPublicStats = asyncHandler(async (_req: any, res: Response) => {
    const stats = await courseService.getPublicStats();
    ApiResponse.success(res, 'Public statistics fetched successfully', stats);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const course = await courseService.getCourseById(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Course fetched successfully', course);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const course = await courseService.createCourse(req.body, req.user!.id);
    ApiResponse.created(res, 'Course created successfully', course);
  });

  public update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const course = await courseService.updateCourse(req.params.id as string, req.body, req.user!.id);
    ApiResponse.success(res, 'Course updated successfully', course);
  });

  public updateStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const course = await courseService.updateCourseStatus(
      req.params.id as string,
      req.body.status,
      req.user!.id
    );
    ApiResponse.success(res, 'Course status updated successfully', course);
  });

  public delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await courseService.deleteCourse(req.params.id as string, req.user!.id);
    ApiResponse.success(res, 'Course deleted successfully', result);
  });

  public getCourseTeachers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const includeHistory = req.query.includeHistory === 'true';
    const teachers = await courseService.getCourseTeachers(
      req.params.id as string,
      req.user!,
      includeHistory
    );
    ApiResponse.success(res, 'Course teachers fetched successfully', teachers);
  });

  public assignTeacher = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const assignment = await courseService.assignTeacherToCourse(
      req.params.id as string,
      req.body.teacherId,
      req.user!.id,
      req.body.notes
    );
    ApiResponse.created(res, 'Teacher assigned to course successfully', assignment);
  });

  public removeTeacher = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await courseService.removeTeacherFromCourse(
      req.params.id as string,
      req.params.teacherId as string,
      req.user!.id
    );
    ApiResponse.success(res, 'Teacher removed from course successfully', result);
  });
}

export const courseController = new CourseController();
