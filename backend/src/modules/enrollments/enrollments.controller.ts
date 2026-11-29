import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { ApiError } from '../../utils/apiError';
import { enrollmentService } from './enrollments.service';
import { AuthenticatedRequest } from '../../types';

export class EnrollmentController {
  public getAll = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const enrollments = await enrollmentService.getAllEnrollments();
    ApiResponse.success(res, 'Enrollments fetched successfully', enrollments);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const enrollment = await enrollmentService.getEnrollmentById(req.params.id as string);
    ApiResponse.success(res, 'Enrollment fetched successfully', enrollment);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const enrollment = await enrollmentService.enrollStudent(req.body, req.user);
    ApiResponse.created(res, 'Student successfully enrolled in course', enrollment);
  });

  public getCourseEnrolledStudents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const result = await enrollmentService.getCourseEnrolledStudents(
      req.params.courseId as string,
      req.user
    );
    ApiResponse.success(res, 'Enrolled students fetched successfully', result);
  });

  public getMyCourses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const courses = await enrollmentService.getMyEnrolledCourses(req.user.id);
    ApiResponse.success(res, 'Enrolled courses retrieved successfully', courses);
  });

  public cancel = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const enrollment = await enrollmentService.cancelEnrollment(
      req.params.id as string,
      req.user
    );
    ApiResponse.success(res, 'Student enrollment cancelled successfully', enrollment);
  });

  public selfEnroll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const enrollment = await enrollmentService.selfEnroll(req.body.courseId, req.user);
    ApiResponse.created(res, 'Successfully self-enrolled in course', enrollment);
  });
}

export const enrollmentController = new EnrollmentController();
