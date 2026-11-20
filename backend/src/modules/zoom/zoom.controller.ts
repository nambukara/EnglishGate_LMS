import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { zoomService } from './zoom.service';
import { ZoomMeetingStatus } from './zoom.types';

export class ZoomController {
  // ==========================================
  // MEETINGS
  // ==========================================

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const meeting = await zoomService.createMeeting(req.body, req.user!);
    ApiResponse.created(res, 'Online class scheduled successfully with Zoom', meeting);
  });

  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const filters = {
      courseId: req.query.courseId as string | undefined,
      teacherId: req.query.teacherId as string | undefined,
      status: req.query.status as ZoomMeetingStatus | undefined,
      upcomingOnly: req.query.upcomingOnly === 'true',
    };
    const meetings = await zoomService.getMeetings(req.user!, filters);
    ApiResponse.success(res, 'Meetings retrieved successfully', meetings);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const meeting = await zoomService.getMeetingById(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Meeting details retrieved successfully', meeting);
  });

  public update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const updated = await zoomService.updateMeeting(req.params.id as string, req.body, req.user!);
    ApiResponse.success(res, 'Online class updated successfully', updated);
  });

  public cancel = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const cancelled = await zoomService.cancelMeeting(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Online class cancelled successfully', cancelled);
  });

  public delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await zoomService.deleteMeeting(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Online class deleted successfully', null);
  });

  public join = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const joinData = await zoomService.joinMeeting(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Authorized meeting join URL generated', joinData);
  });

  public getByCourse = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courseId = req.params.courseId as string;
    const meetings = await zoomService.getMeetings(req.user!, { courseId });
    ApiResponse.success(res, 'Course classes retrieved successfully', meetings);
  });

  public getMyStudentMeetings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const upcomingOnly = req.query.upcomingOnly !== 'false';
    const meetings = await zoomService.getMeetings(req.user!, { upcomingOnly });
    ApiResponse.success(res, 'My online class schedule retrieved successfully', meetings);
  });

  // ==========================================
  // RECORDINGS
  // ==========================================

  public getRecordings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const courseId = req.query.courseId as string | undefined;
    const recordings = await zoomService.getRecordings(req.user!, { courseId });
    ApiResponse.success(res, 'Cloud recordings retrieved successfully', recordings);
  });

  public publishRecording = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const updated = await zoomService.toggleRecordingPublish(req.params.id as string, true, req.user!);
    ApiResponse.success(res, 'Recording published successfully to eligible students', updated);
  });

  public unpublishRecording = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const updated = await zoomService.toggleRecordingPublish(req.params.id as string, false, req.user!);
    ApiResponse.success(res, 'Recording unpublished successfully', updated);
  });

  public getRecordingAccess = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const access = await zoomService.getRecordingAccess(req.params.id as string, req.user!);
    ApiResponse.success(res, 'Recording playback access granted', access);
  });

  // ==========================================
  // WEBHOOKS
  // ==========================================

  public handleWebhook = asyncHandler(async (req: Request, res: Response) => {
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    const result = await zoomService.handleWebhook(
      req.headers as Record<string, string | undefined>,
      req.body,
      rawBody
    );

    if (result.data) {
      // Return specific JSON structure for endpoint URL validation
      return res.status(200).json(result.data);
    }

    return res.status(200).json({ success: true, message: 'Webhook processed' });
  });

  // ==========================================
  // INTEGRATION STATUS
  // ==========================================

  public getStatus = asyncHandler(async (_req: Request, res: Response) => {
    const status = await zoomService.getStatus();
    ApiResponse.success(res, 'Zoom integration status fetched successfully', status);
  });
}

export const zoomController = new ZoomController();
