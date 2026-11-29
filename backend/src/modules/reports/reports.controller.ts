import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { reportsService } from './reports.service';
import { AuthenticatedRequest } from '../../types';

export class ReportsController {
  public getOverview = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const report = await reportsService.getOverviewReport();
    ApiResponse.success(res, 'Institutional overview report generated successfully', report);
  });

  public getRegistrations = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const report = await reportsService.getRegistrationReport();
    ApiResponse.success(res, 'Student registration report generated successfully', report);
  });

  public getEnrollments = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const report = await reportsService.getEnrollmentReport();
    ApiResponse.success(res, 'Course enrollment report generated successfully', report);
  });

  public getPayments = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const report = await reportsService.getPaymentReport();
    ApiResponse.success(res, 'Tuition and payment report generated successfully', report);
  });

  public getAttendance = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courseId = req.query.courseId as string | undefined;
    const report = await reportsService.getAttendanceReport(courseId);
    ApiResponse.success(res, 'Attendance report generated successfully', report);
  });

  public getTeacherOperations = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const report = await reportsService.getTeacherOperationsReport();
    ApiResponse.success(res, 'Teacher operations report generated successfully', report);
  });
}

export const reportsController = new ReportsController();
