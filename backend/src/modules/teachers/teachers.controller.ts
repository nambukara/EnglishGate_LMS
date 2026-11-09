import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { teacherService } from './teachers.service';

export class TeacherController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const teachers = await teacherService.getAllTeachers();
    ApiResponse.success(res, 'Teachers fetched successfully', teachers);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const teacher = await teacherService.getTeacherById(req.params.id as string);
    ApiResponse.success(res, 'Teacher fetched successfully', teacher);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const teacher = await teacherService.createTeacher(req.body);
    ApiResponse.created(res, 'Teacher profile created successfully', teacher);
  });
}

export const teacherController = new TeacherController();

