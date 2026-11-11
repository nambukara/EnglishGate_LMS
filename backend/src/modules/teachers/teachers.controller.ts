import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { teacherService } from './teachers.service';

export class TeacherController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const teachers = await teacherService.getAllTeachers(search);
    ApiResponse.success(res, 'Teachers fetched successfully', teachers);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacher = await teacherService.getTeacherById(req.params.id as string);
    ApiResponse.success(res, 'Teacher fetched successfully', teacher);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const teacher = await teacherService.createTeacher(req.body);
    ApiResponse.created(res, 'Teacher profile created successfully', teacher);
  });

  public getMyCourses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courses = await teacherService.getTeacherAssignedCourses(req.user!.id, req.user!);
    ApiResponse.success(res, 'Assigned courses fetched successfully', courses);
  });

  public getCoursesByTeacherId = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courses = await teacherService.getTeacherAssignedCourses(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Teacher assigned courses fetched successfully', courses);
  });
}

export const teacherController = new TeacherController();
