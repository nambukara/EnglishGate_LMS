import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { studentService } from './students.service';

export class StudentController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const students = await studentService.getAllStudents();
    ApiResponse.success(res, 'Students fetched successfully', students);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const student = await studentService.getStudentById(req.params.id as string);
    ApiResponse.success(res, 'Student fetched successfully', student);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const student = await studentService.createStudent(req.body);
    ApiResponse.created(res, 'Student created successfully', student);
  });
}

export const studentController = new StudentController();

