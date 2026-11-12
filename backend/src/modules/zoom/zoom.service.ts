import crypto from 'crypto';
import mongoose from 'mongoose';
import { zoomRepository } from './zoom.repository';
import {
  CreateZoomMeetingDto,
  UpdateZoomMeetingDto,
  ZoomMeetingStatus,
  JoinMeetingResponse,
  RecordingAccessResponse,
} from './zoom.types';
import { zoomApiService } from '../../services/zoom-api.service';
import { courseAccessService } from '../../services/course-access.service';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';
import { CourseModel } from '../courses/courses.model';
import { LessonModel } from '../content/content.model';

export class ZoomService {
  private zoomRepo = zoomRepository;
  private zoomApi = zoomApiService;
  private accessService = courseAccessService;
  private audit = auditLogService;

  // ==========================================
  // MEETING MANAGEMENT
  // ==========================================

  /**
   * Schedule a new Zoom meeting
   */
  public async createMeeting(
    dto: CreateZoomMeetingDto,
    user: AuthenticatedUser
  ) {
    // 1. Role permission: Only ADMIN and assigned TEACHER can schedule meetings
    if (user.role !== 'ADMIN' && user.role !== 'TEACHER') {
      throw ApiError.forbidden('Only instructors and administrators can schedule online classes.');
    }

    if (user.role === 'TEACHER') {
      const canManage = await this.accessService.canTeacherManageCourse(user.id, dto.courseId);
      if (!canManage) {
        throw ApiError.forbidden('You are not assigned as an instructor for this course.');
      }
    }

    // 2. Validate course existence
    if (CourseModel.db.readyState === 1) {
      const course = await CourseModel.findById(dto.courseId).exec();
      if (!course) {
        throw ApiError.notFound('Associated course was not found.');
      }
    }

    // 3. Validate lesson existence if provided
    if (dto.lessonId && LessonModel.db.readyState === 1) {
      const lesson = await LessonModel.findOne({
        _id: new mongoose.Types.ObjectId(dto.lessonId),
        courseId: new mongoose.Types.ObjectId(dto.courseId),
      }).exec();
      if (!lesson) {
        throw ApiError.badRequest('The specified lesson does not belong to this course.');
      }
    }

    // 4. Create meeting via Zoom API
    const zoomResult = await this.zoomApi.createMeeting({
      topic: dto.topic,
      agenda: dto.agenda,
      startTime: dto.startTime,
      durationMinutes: dto.durationMinutes,
      timezone: dto.timezone || 'Asia/Colombo',
      passcode: dto.passcode,
    });

    // 5. Store meeting record in MongoDB
    const meeting = await this.zoomRepo.createMeeting({
      courseId: new mongoose.Types.ObjectId(dto.courseId),
      lessonId: dto.lessonId ? new mongoose.Types.ObjectId(dto.lessonId) : undefined,
      teacherId: new mongoose.Types.ObjectId(user.id),
      zoomMeetingId: zoomResult.id.toString(),
      topic: dto.topic,
      agenda: dto.agenda,
      startTime: new Date(dto.startTime),
      durationMinutes: dto.durationMinutes,
      timezone: dto.timezone || 'Asia/Colombo',
      joinUrl: zoomResult.join_url,
      startUrl: zoomResult.start_url,
      passcode: dto.passcode || zoomResult.password,
      status: 'SCHEDULED',
      createdBy: new mongoose.Types.ObjectId(user.id),
    });

    // 6. Audit Log
    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_MEETING_CREATED',
      metadata: {
        meetingId: meeting._id.toString(),
        zoomMeetingId: zoomResult.id.toString(),
        courseId: dto.courseId,
        topic: dto.topic,
      },
    });

    return meeting;
  }

  /**
   * Get all meetings filtered by user permissions and parameters
   */
  public async getMeetings(
    user: AuthenticatedUser,
    filters: {
      courseId?: string;
      teacherId?: string;
      status?: ZoomMeetingStatus;
      upcomingOnly?: boolean;
    } = {}
  ) {
    const query: Record<string, unknown> = {};

    // 1. Role-based course boundary
    const authorizedCourses = await this.accessService.getAuthorizedCourseIds(user);
    if (authorizedCourses !== 'ALL') {
      if (authorizedCourses.length === 0) {
        return [];
      }
      if (filters.courseId) {
        if (!authorizedCourses.includes(filters.courseId)) {
          throw ApiError.forbidden('You do not have authorization to view classes for this course.');
        }
        query.courseId = new mongoose.Types.ObjectId(filters.courseId);
      } else {
        query.courseId = { $in: authorizedCourses.map((id) => new mongoose.Types.ObjectId(id)) };
      }
    } else if (filters.courseId) {
      query.courseId = new mongoose.Types.ObjectId(filters.courseId);
    }

    if (filters.teacherId) {
      query.teacherId = new mongoose.Types.ObjectId(filters.teacherId);
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.upcomingOnly) {
      // Include classes starting from 30 mins ago or in the future
      const threshold = new Date(Date.now() - 30 * 60 * 1000);
      query.startTime = { $gte: threshold };
      query.status = { $in: ['SCHEDULED', 'LIVE'] };
    }

    const meetings = await this.zoomRepo.findMeetings(query, { startTime: 1 });

    // 2. CRITICAL SECURITY: Sanitize startUrl for students
    if (user.role === 'STUDENT') {
      return meetings.map((m) => {
        const obj = m.toObject ? m.toObject() : { ...m };
        delete obj.startUrl;
        return obj;
      });
    }

    return meetings;
  }

  /**
   * Get single meeting details
   */
  public async getMeetingById(id: string, user: AuthenticatedUser) {
    const meeting = await this.zoomRepo.findMeetingById(id);
    if (!meeting) {
      throw ApiError.notFound('Zoom meeting record not found.');
    }

    // Verify course access
    const access = await this.accessService.verifyAccess(user, meeting.courseId.toString());
    if (!access.allowed) {
      throw ApiError.forbidden(access.reason || 'You are not authorized to view this class.');
    }

    const obj = meeting.toObject ? meeting.toObject() : { ...meeting };
    // Strip host startUrl for students
    if (user.role === 'STUDENT') {
      delete obj.startUrl;
    }

    return obj;
  }

  /**
   * Update scheduled meeting
   */
  public async updateMeeting(
    id: string,
    dto: UpdateZoomMeetingDto,
    user: AuthenticatedUser
  ) {
    const meeting = await this.zoomRepo.findMeetingById(id);
    if (!meeting) {
      throw ApiError.notFound('Zoom meeting record not found.');
    }

    // Role check: Only ADMIN or creator TEACHER
    if (user.role !== 'ADMIN') {
      if (user.role !== 'TEACHER' || meeting.teacherId.toString() !== user.id) {
        throw ApiError.forbidden('You do not have permission to modify this online class.');
      }
    }

    // Sync with Zoom API
    await this.zoomApi.updateMeeting(meeting.zoomMeetingId, {
      topic: dto.topic,
      agenda: dto.agenda,
      startTime: dto.startTime,
      durationMinutes: dto.durationMinutes,
      passcode: dto.passcode,
    });

    const updatePayload: Record<string, unknown> = {};
    if (dto.topic) updatePayload.topic = dto.topic;
    if (dto.agenda !== undefined) updatePayload.agenda = dto.agenda;
    if (dto.startTime) updatePayload.startTime = new Date(dto.startTime);
    if (dto.durationMinutes) updatePayload.durationMinutes = dto.durationMinutes;
    if (dto.passcode) updatePayload.passcode = dto.passcode;
    if (dto.status) updatePayload.status = dto.status;

    const updated = await this.zoomRepo.updateMeeting(meeting._id.toString(), updatePayload);

    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_MEETING_UPDATED',
      metadata: { meetingId: meeting._id.toString(), zoomMeetingId: meeting.zoomMeetingId },
    });

    return updated;
  }

  /**
   * Cancel a scheduled meeting
   */
  public async cancelMeeting(id: string, user: AuthenticatedUser) {
    const meeting = await this.zoomRepo.findMeetingById(id);
    if (!meeting) {
      throw ApiError.notFound('Zoom meeting record not found.');
    }

    if (user.role !== 'ADMIN') {
      if (user.role !== 'TEACHER' || meeting.teacherId.toString() !== user.id) {
        throw ApiError.forbidden('You do not have permission to cancel this class.');
      }
    }

    // Cancel in Zoom
    await this.zoomApi.deleteMeeting(meeting.zoomMeetingId);

    const updated = await this.zoomRepo.updateMeeting(meeting._id.toString(), {
      status: 'CANCELLED',
    });

    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_MEETING_CANCELLED',
      metadata: { meetingId: meeting._id.toString(), zoomMeetingId: meeting.zoomMeetingId },
    });

    return updated;
  }

  /**
   * Delete meeting permanently
   */
  public async deleteMeeting(id: string, user: AuthenticatedUser) {
    const meeting = await this.zoomRepo.findMeetingById(id);
    if (!meeting) {
      throw ApiError.notFound('Zoom meeting record not found.');
    }

    if (user.role !== 'ADMIN' && meeting.teacherId.toString() !== user.id) {
      throw ApiError.forbidden('You do not have permission to delete this class.');
    }

    await this.zoomApi.deleteMeeting(meeting.zoomMeetingId);
    return this.zoomRepo.deleteMeeting(meeting._id.toString());
  }

  /**
   * Protected student join endpoint
   * Validates enrollment, active subscription, cancellation status, and joining window
   * NEVER returns startUrl
   */
  public async joinMeeting(id: string, user: AuthenticatedUser): Promise<JoinMeetingResponse> {
    const meeting = await this.zoomRepo.findMeetingById(id);
    if (!meeting) {
      throw ApiError.notFound('Online class record not found.');
    }

    if (meeting.status === 'CANCELLED') {
      throw ApiError.badRequest('This scheduled online class has been cancelled.');
    }

    // 1. Verify enrollment & active monthly subscription
    const access = await this.accessService.verifyAccess(user, meeting.courseId.toString());
    if (!access.allowed) {
      throw ApiError.forbidden(
        access.reason ||
          'Your monthly tuition subscription is inactive or expired. Please renew your subscription to attend online classes.'
      );
    }

    // 2. Joining window check for students (Staff can join anytime for preparation)
    if (user.role === 'STUDENT') {
      const now = Date.now();
      const startMs = new Date(meeting.startTime).getTime();
      const endMs = startMs + meeting.durationMinutes * 60 * 1000 + 30 * 60 * 1000; // 30 min grace period

      const windowOpenMs = startMs - 15 * 60 * 1000; // 15 mins before start

      if (meeting.status !== 'LIVE') {
        if (now < windowOpenMs) {
          const minutesLeft = Math.ceil((startMs - now) / 60000);
          throw ApiError.badRequest(
            `Class has not started yet. The join button will become active 15 minutes before the class starts (${minutesLeft} minutes remaining).`
          );
        }

        if (now > endMs && meeting.status === 'COMPLETED') {
          throw ApiError.badRequest('This class has already ended.');
        }
      }
    }

    // 3. Audit join action
    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_MEETING_JOINED',
      metadata: {
        meetingId: meeting._id.toString(),
        zoomMeetingId: meeting.zoomMeetingId,
        courseId: meeting.courseId.toString(),
      },
    });

    return {
      zoomMeetingId: meeting.zoomMeetingId,
      topic: meeting.topic,
      agenda: meeting.agenda,
      joinUrl: meeting.joinUrl,
      passcode: meeting.passcode,
      startTime: meeting.startTime,
      durationMinutes: meeting.durationMinutes,
      status: meeting.status,
      courseId: meeting.courseId.toString(),
    };
  }

  // ==========================================
  // CLOUD RECORDINGS
  // ==========================================

  /**
   * Get recordings with role-based access rules
   */
  public async getRecordings(
    user: AuthenticatedUser,
    filters: { courseId?: string; publishedOnly?: boolean } = {}
  ) {
    const query: Record<string, unknown> = {
      recordingStatus: { $ne: 'DELETED' },
    };

    const authorizedCourses = await this.accessService.getAuthorizedCourseIds(user);
    if (authorizedCourses !== 'ALL') {
      if (authorizedCourses.length === 0) return [];

      if (filters.courseId) {
        if (!authorizedCourses.includes(filters.courseId)) {
          throw ApiError.forbidden('You are not authorized to view recordings for this course.');
        }
        query.courseId = new mongoose.Types.ObjectId(filters.courseId);
      } else {
        query.courseId = { $in: authorizedCourses.map((id) => new mongoose.Types.ObjectId(id)) };
      }
    } else if (filters.courseId) {
      query.courseId = new mongoose.Types.ObjectId(filters.courseId);
    }

    // Students only see PUBLISHED recordings
    if (user.role === 'STUDENT' || filters.publishedOnly) {
      query.published = true;
    }

    return this.zoomRepo.findRecordings(query, { recordingStart: -1 });
  }

  /**
   * Publish or unpublish a recording
   */
  public async toggleRecordingPublish(
    recordingId: string,
    publish: boolean,
    user: AuthenticatedUser
  ) {
    const recording = await this.zoomRepo.findRecordingById(recordingId);
    if (!recording) {
      throw ApiError.notFound('Recording record not found.');
    }

    if (user.role !== 'ADMIN') {
      if (user.role !== 'TEACHER') {
        throw ApiError.forbidden('Only instructors and admins can publish recordings.');
      }
      const canManage = await this.accessService.canTeacherManageCourse(
        user.id,
        recording.courseId.toString()
      );
      if (!canManage) {
        throw ApiError.forbidden('You are not authorized to manage recordings for this course.');
      }
    }

    const updated = await this.zoomRepo.updateRecording(recording._id.toString(), {
      published: publish,
    });

    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_RECORDING_PUBLISHED',
      metadata: {
        recordingId: recording._id.toString(),
        published: publish,
        courseId: recording.courseId.toString(),
      },
    });

    return updated;
  }

  /**
   * Get protected student playback link
   */
  public async getRecordingAccess(
    recordingId: string,
    user: AuthenticatedUser
  ): Promise<RecordingAccessResponse> {
    const recording = await this.zoomRepo.findRecordingById(recordingId);
    if (!recording) {
      throw ApiError.notFound('Recording record not found.');
    }

    if (user.role === 'STUDENT') {
      if (!recording.published) {
        throw ApiError.forbidden('This recording has not been published by the instructor yet.');
      }

      const access = await this.accessService.verifyAccess(user, recording.courseId.toString());
      if (!access.allowed) {
        throw ApiError.forbidden(
          access.reason ||
            'Your monthly tuition subscription is inactive or expired. Please renew to watch recordings.'
        );
      }
    }

    await this.audit.log({
      actorId: user.id,
      action: 'ZOOM_RECORDING_ACCESSED',
      metadata: {
        recordingId: recording._id.toString(),
        courseId: recording.courseId.toString(),
      },
    });

    return {
      recordingId: recording.recordingId,
      topic: `Class Recording - ${recording.recordingStart.toLocaleDateString()}`,
      courseId: recording.courseId.toString(),
      lessonId: recording.lessonId ? recording.lessonId.toString() : undefined,
      playbackUrl: recording.playbackUrl,
      durationMinutes: recording.durationMinutes,
      recordingStart: recording.recordingStart,
    };
  }

  // ==========================================
  // WEBHOOK PROCESSING (IDEMPOTENT & SECURE)
  // ==========================================

  /**
   * Handle incoming Zoom webhooks
   */
  public async handleWebhook(
    headers: Record<string, string | undefined>,
    body: any,
    rawBody: string
  ): Promise<{ status: string; data?: any }> {
    // 1. Zoom endpoint URL validation
    if (body?.event === 'endpoint.url_validation') {
      const plainToken = body.payload?.plainToken;
      if (!plainToken) {
        throw ApiError.badRequest('Missing plainToken in URL validation request.');
      }
      const validationResponse = this.zoomApi.validateWebhookEndpoint(plainToken);
      return { status: 'SUCCESS', data: validationResponse };
    }

    // 2. Signature & anti-replay verification
    const signature = headers['x-zm-signature'] || headers['X-Zm-Signature'];
    const timestamp = headers['x-zm-request-timestamp'] || headers['X-Zm-Request-Timestamp'];

    const isValidSignature = this.zoomApi.verifyWebhookSignature(signature, timestamp, rawBody);
    if (!isValidSignature) {
      throw ApiError.unauthorized('Invalid Zoom webhook signature or expired timestamp.');
    }

    // 3. Idempotency Check
    const eventType = body?.event;
    const eventTs = body?.event_ts || Date.now();
    const objectId = body?.payload?.object?.id || '';
    const eventId = `${eventType}_${eventTs}_${objectId}`;
    const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');

    const existingEvent = await this.zoomRepo.findWebhookEvent(eventId);
    if (existingEvent && existingEvent.processingStatus === 'PROCESSED') {
      return { status: 'ALREADY_PROCESSED' };
    }

    if (!existingEvent) {
      await this.zoomRepo.createWebhookEvent({
        eventId,
        eventType: eventType || 'unknown',
        payloadHash,
        processingStatus: 'PENDING',
      });
    }

    try {
      // 4. Process event types
      const zoomMeetingId = objectId ? objectId.toString() : '';

      switch (eventType) {
        case 'meeting.started': {
          if (zoomMeetingId) {
            await this.zoomRepo.updateMeeting(zoomMeetingId, { status: 'LIVE' });
          }
          break;
        }

        case 'meeting.ended': {
          if (zoomMeetingId) {
            await this.zoomRepo.updateMeeting(zoomMeetingId, { status: 'COMPLETED' });
          }
          break;
        }

        case 'meeting.deleted': {
          if (zoomMeetingId) {
            await this.zoomRepo.updateMeeting(zoomMeetingId, { status: 'CANCELLED' });
          }
          break;
        }

        case 'recording.completed': {
          const meetingObj = body.payload?.object;
          if (meetingObj && zoomMeetingId) {
            const localMeeting = await this.zoomRepo.findMeetingById(zoomMeetingId);
            if (localMeeting) {
              const recordingFiles = meetingObj.recording_files || [];
              const mainFile =
                recordingFiles.find((f: any) => f.file_type === 'MP4') ||
                recordingFiles[0] ||
                {};

              const recordingId = mainFile.id || `${zoomMeetingId}_rec_${Date.now()}`;
              const playbackUrl = meetingObj.share_url || mainFile.play_url || '';
              const downloadUrl = mainFile.download_url || '';
              const durationMinutes = meetingObj.duration || localMeeting.durationMinutes;

              const existingRec = await this.zoomRepo.findRecordingById(recordingId);
              if (!existingRec) {
                await this.zoomRepo.createRecording({
                  zoomMeetingId,
                  recordingId,
                  courseId: localMeeting.courseId,
                  lessonId: localMeeting.lessonId,
                  recordingType: mainFile.recording_type || 'shared_screen_with_speaker_view',
                  recordingStart: new Date(meetingObj.start_time || localMeeting.startTime),
                  recordingEnd: new Date(Date.now()),
                  durationMinutes,
                  recordingStatus: 'COMPLETED',
                  playbackUrl,
                  downloadUrl,
                  published: false, // Default unpublished until reviewed by teacher
                  fileSizeBytes: mainFile.file_size,
                });
              }
            }
          }
          break;
        }

        case 'recording.deleted': {
          const recObj = body.payload?.object;
          if (recObj?.id) {
            await this.zoomRepo.updateRecording(recObj.id.toString(), {
              recordingStatus: 'DELETED',
            });
          }
          break;
        }

        default:
          break;
      }

      await this.zoomRepo.updateWebhookEventStatus(eventId, 'PROCESSED');

      await this.audit.log({
        action: 'ZOOM_WEBHOOK_PROCESSED',
        metadata: { eventId, eventType, zoomMeetingId },
      });

      return { status: 'SUCCESS' };
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown webhook error';
      await this.zoomRepo.updateWebhookEventStatus(eventId, 'FAILED', errMsg);
      throw err;
    }
  }

  /**
   * Integration health status
   */
  public async getStatus() {
    return this.zoomApi.getIntegrationStatus();
  }
}

export const zoomService = new ZoomService();
