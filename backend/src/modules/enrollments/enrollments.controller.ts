import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { enrollmentService } from './enrollments.service';

export class EnrollmentController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const enrollments = await enrollmentService.getAllEnrollments();
    ApiResponse.success(res, 'Enrollments fetched successfully', enrollments);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const enrollment = await enrollmentService.getEnrollmentById(req.params.id as string);
    ApiResponse.success(res, 'Enrollment fetched successfully', enrollment);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const enrollment = await enrollmentService.createEnrollment(req.body);
    ApiResponse.created(res, 'Enrollment created successfully', enrollment);
  });
}

export const enrollmentController = new EnrollmentController();

