import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { attendanceService } from './attendance.service';
import { ApiError } from '../../utils/apiError';

export class AttendanceController {
  /**
   * POST /api/v1/attendance/mark
   * Bulk / Sheet marking for a course session on a specific date.
   */
  public markAttendance = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const result = await attendanceService.markCourseAttendance(req.body, req.user);
    return ApiResponse.success(res, 'Course attendance successfully recorded', result);
  });

  /**
   * POST /api/v1/attendance/quick-scan
   * Instant barcode / QR / User code attendance marking for a single student.
   */
  public quickScan = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const result = await attendanceService.quickScanAttendance(req.body, req.user);
    return ApiResponse.success(res, result.message, result);
  });

  /**
   * GET /api/v1/attendance/course/:courseId
   * Retrieves student attendance roster/sheet for a course on a date (defaults to today).
   */
  public getCourseSheet = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const courseId = req.params.courseId as string;
    const dateParam = (req.query.date as string) || new Date().toISOString().split('T')[0];

    const result = await attendanceService.getCourseAttendanceSheet(courseId, dateParam, req.user);
    return ApiResponse.success(res, 'Attendance sheet retrieved successfully', result);
  });

  /**
   * GET /api/v1/attendance/course/:courseId/history
   * Retrieves past attendance session dates and aggregated stats for a course.
   */
  public getCourseHistory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const courseId = req.params.courseId as string;
    const result = await attendanceService.getCourseAttendanceHistory(courseId, req.user);
    return ApiResponse.success(res, 'Attendance history retrieved successfully', result);
  });

  /**
   * GET /api/v1/attendance/my
   * Student views their personal attendance history.
   */
  public getMyAttendance = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const courseId = req.query.courseId as string | undefined;
    const result = await attendanceService.getStudentAttendance(req.user.id, courseId);
    return ApiResponse.success(res, 'Student attendance retrieved successfully', result);
  });
}

export const attendanceController = new AttendanceController();
