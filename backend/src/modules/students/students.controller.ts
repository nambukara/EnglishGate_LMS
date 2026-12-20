import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { studentService } from './students.service';
import { AuthenticatedRequest } from '../../types';

export class StudentController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const students = await studentService.getAllStudents({ page, limit });
    ApiResponse.success(res, 'Students fetched successfully', students);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const student = await studentService.getStudentById(req.params.id as string, req.user);
    ApiResponse.success(res, 'Student fetched successfully', student);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const student = await studentService.createStudent(req.body);
    ApiResponse.created(res, 'Student created successfully', student);
  });
}

export const studentController = new StudentController();

