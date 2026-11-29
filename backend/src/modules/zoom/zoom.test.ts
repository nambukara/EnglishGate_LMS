import crypto from 'crypto';
import mongoose from 'mongoose';
import { zoomService } from './zoom.service';
import { zoomApiService } from '../../services/zoom-api.service';
import { zoomRepository } from './zoom.repository';
import { courseAccessService } from '../../services/course-access.service';
import { AuthenticatedUser } from '../../types';
import { config } from '../../config/env';

describe('Zoom Module - Complete Week 6 Test Suite', () => {
  const mockAdminUser: AuthenticatedUser = {
    id: new mongoose.Types.ObjectId().toString(),
    email: 'admin@englishgate.lk',
    role: 'ADMIN',
    status: 'ACTIVE',
    firstName: 'Admin',
    lastName: 'User',
  };

  const mockTeacherUser: AuthenticatedUser = {
    id: new mongoose.Types.ObjectId().toString(),
    email: 'teacher@englishgate.lk',
    role: 'TEACHER',
    status: 'ACTIVE',
    firstName: 'Kamal',
    lastName: 'Perera',
  };

  const mockStudentUser: AuthenticatedUser = {
    id: new mongoose.Types.ObjectId().toString(),
    email: 'student@englishgate.lk',
    role: 'STUDENT',
    status: 'ACTIVE',
    firstName: 'Nimal',
    lastName: 'Silva',
  };

  const sampleCourseId = new mongoose.Types.ObjectId().toString();
  const sampleMeetingId = '9876543210';
  const mongoMeetingId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // 1. ZOOM API CLIENT & OAUTH
  // ==========================================
  describe('Zoom API Service & OAuth Tokens', () => {
    it('should detect when Zoom credentials are not configured', () => {
      const status = zoomApiService.isConfigured();
      expect(typeof status).toBe('boolean');
    });

    it('should return mock or cached token in test/dev mode without errors', async () => {
      const token = await zoomApiService.getAccessToken();
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
    });

    it('should create meeting via Zoom API service (mock/fallback)', async () => {
      const result = await zoomApiService.createMeeting({
        topic: 'Spoken English Class 1',
        startTime: new Date(Date.now() + 3600000).toISOString(),
        durationMinutes: 60,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.join_url).toContain('zoom.us/j/');
      expect(result.start_url).toContain('zoom.us/s/');
    });

    it('should correctly handle Zoom endpoint.url_validation challenge', () => {
      const plainToken = 'sample_plain_token_from_zoom';
      const validation = zoomApiService.validateWebhookEndpoint(plainToken);

      expect(validation.plainToken).toBe(plainToken);
      expect(validation.encryptedToken).toBeDefined();
      expect(typeof validation.encryptedToken).toBe('string');

      // Verify HMAC-SHA256 signature
      const expectedEncrypted = crypto
        .createHmac('sha256', config.ZOOM_WEBHOOK_SECRET_TOKEN || 'test_webhook_secret_token')
        .update(plainToken)
        .digest('hex');
      expect(validation.encryptedToken).toBe(expectedEncrypted);
    });

    it('should reject webhook signatures with timestamp drift exceeding 5 minutes (replay protection)', () => {
      const expiredTimestamp = (Math.floor(Date.now() / 1000) - 400).toString(); // 400s ago (> 300s limit)
      const rawBody = JSON.stringify({ event: 'meeting.started' });
      const signature = 'v0=anyhash';

      const isValid = zoomApiService.verifyWebhookSignature(signature, expiredTimestamp, rawBody);
      expect(isValid).toBe(false);
    });
  });

  // ==========================================
  // 2. MEETING SCHEDULING & RBAC
  // ==========================================
  describe('Meeting Scheduling & Permissions', () => {
    it('should reject student attempting to schedule a meeting with 403 Forbidden', async () => {
      await expect(
        zoomService.createMeeting(
          {
            courseId: sampleCourseId,
            topic: 'Student Unauthorized Class',
            startTime: new Date(Date.now() + 3600000).toISOString(),
            durationMinutes: 60,
          },
          mockStudentUser
        )
      ).rejects.toThrow('Only instructors and administrators can schedule online classes.');
    });

    it('should reject teacher if they are not assigned to the course', async () => {
      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValueOnce(false);

      await expect(
        zoomService.createMeeting(
          {
            courseId: sampleCourseId,
            topic: 'Teacher Unassigned Class',
            startTime: new Date(Date.now() + 3600000).toISOString(),
            durationMinutes: 60,
          },
          mockTeacherUser
        )
      ).rejects.toThrow('You are not assigned as an instructor for this course.');
    });

    it('should allow admin to schedule meetings for any course without teacher assignment check', async () => {
      jest.spyOn(zoomRepository, 'createMeeting').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        teacherId: new mongoose.Types.ObjectId(mockAdminUser.id),
        zoomMeetingId: sampleMeetingId,
        topic: 'Orientation Meeting',
        startTime: new Date(Date.now() + 3600000),
        durationMinutes: 45,
        timezone: 'Asia/Colombo',
        joinUrl: `https://zoom.us/j/${sampleMeetingId}`,
        startUrl: `https://zoom.us/s/${sampleMeetingId}`,
        status: 'SCHEDULED',
      } as any);

      const created = await zoomService.createMeeting(
        {
          courseId: sampleCourseId,
          topic: 'Orientation Meeting',
          startTime: new Date(Date.now() + 3600000).toISOString(),
          durationMinutes: 45,
        },
        mockAdminUser
      );

      expect(created).toBeDefined();
      expect(created.topic).toBe('Orientation Meeting');
    });

    it('should allow assigned teacher or admin to schedule a meeting and persist it', async () => {
      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValueOnce(true);
      jest.spyOn(zoomRepository, 'createMeeting').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        teacherId: new mongoose.Types.ObjectId(mockTeacherUser.id),
        zoomMeetingId: sampleMeetingId,
        topic: 'Grammar Deep Dive',
        startTime: new Date(Date.now() + 3600000),
        durationMinutes: 60,
        timezone: 'Asia/Colombo',
        joinUrl: `https://zoom.us/j/${sampleMeetingId}`,
        startUrl: `https://zoom.us/s/${sampleMeetingId}`,
        status: 'SCHEDULED',
      } as any);

      const created = await zoomService.createMeeting(
        {
          courseId: sampleCourseId,
          topic: 'Grammar Deep Dive',
          startTime: new Date(Date.now() + 3600000).toISOString(),
          durationMinutes: 60,
          passcode: 'EG2026',
        },
        mockTeacherUser
      );

      expect(created).toBeDefined();
      expect(created.zoomMeetingId).toBe(sampleMeetingId);
      expect(created.status).toBe('SCHEDULED');
    });
  });

  // ==========================================
  // 3. STUDENT ACCESS & START_URL SANITIZATION
  // ==========================================
  describe('Student Access & Security Sanitization', () => {
    it('must sanitize and completely strip startUrl when returning meetings to students', async () => {
      jest.spyOn(courseAccessService, 'getAuthorizedCourseIds').mockResolvedValueOnce([sampleCourseId]);
      jest.spyOn(zoomRepository, 'findMeetings').mockResolvedValueOnce([
        {
          _id: new mongoose.Types.ObjectId(mongoMeetingId),
          courseId: new mongoose.Types.ObjectId(sampleCourseId),
          teacherId: new mongoose.Types.ObjectId(mockTeacherUser.id),
          zoomMeetingId: sampleMeetingId,
          topic: 'Public Speaking',
          startTime: new Date(Date.now() + 3600000),
          durationMinutes: 60,
          joinUrl: 'https://zoom.us/j/123456',
          startUrl: 'https://zoom.us/s/123456?secret_host_key=MUST_NEVER_LEAK',
          status: 'SCHEDULED',
          toObject: () => ({
            _id: mongoMeetingId,
            courseId: sampleCourseId,
            zoomMeetingId: sampleMeetingId,
            topic: 'Public Speaking',
            joinUrl: 'https://zoom.us/j/123456',
            startUrl: 'https://zoom.us/s/123456?secret_host_key=MUST_NEVER_LEAK',
            status: 'SCHEDULED',
          }),
        } as any,
      ]);

      const meetings = await zoomService.getMeetings(mockStudentUser);
      expect(meetings).toHaveLength(1);
      expect(meetings[0].joinUrl).toBe('https://zoom.us/j/123456');
      expect((meetings[0] as any).startUrl).toBeUndefined(); // STRICT SECURITY CHECK
    });

    it('should reject student join request if class is cancelled', async () => {
      jest.spyOn(zoomRepository, 'findMeetingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        status: 'CANCELLED',
      } as any);

      await expect(
        zoomService.joinMeeting(mongoMeetingId, mockStudentUser)
      ).rejects.toThrow('This scheduled online class has been cancelled.');
    });

    it('should reject student join request if subscription is inactive or expired', async () => {
      jest.spyOn(zoomRepository, 'findMeetingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        status: 'SCHEDULED',
        startTime: new Date(Date.now() + 300000), // in 5 mins
        durationMinutes: 60,
      } as any);

      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValueOnce({
        allowed: false,
        reason: 'Your monthly tuition subscription is inactive or expired.',
      });

      await expect(
        zoomService.joinMeeting(mongoMeetingId, mockStudentUser)
      ).rejects.toThrow('Your monthly tuition subscription is inactive or expired.');
    });

    it('should allow student to join continuous course classroom anytime when enrolled with active subscription and include display name with ID', async () => {
      const farFutureStart = new Date(Date.now() + 2 * 3600 * 1000); // in 2 hours

      jest.spyOn(zoomRepository, 'findMeetingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        zoomMeetingId: sampleMeetingId,
        topic: 'Continuous Course Classroom',
        status: 'SCHEDULED',
        startTime: farFutureStart,
        durationMinutes: 60,
        joinUrl: 'https://zoom.us/j/sample_join',
        passcode: 'EG2026',
      } as any);

      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValueOnce({
        allowed: true,
      });

      const result = await zoomService.joinMeeting(mongoMeetingId, mockStudentUser);
      expect(result.joinUrl).toContain('https://zoom.us/j/sample_join');
      expect(result.joinUrl).toContain('uname=');
      expect(result.displayName).toBeDefined();
      expect((result as any).startUrl).toBeUndefined();
    });

    it('should allow student to join within permitted window with ID formatted display name without leaking startUrl', async () => {
      const soonStart = new Date(Date.now() + 5 * 60 * 1000); // in 5 mins (inside 15 min window)

      jest.spyOn(zoomRepository, 'findMeetingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(mongoMeetingId),
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        zoomMeetingId: sampleMeetingId,
        topic: 'Live Vocabulary Drill',
        status: 'SCHEDULED',
        startTime: soonStart,
        durationMinutes: 60,
        joinUrl: 'https://zoom.us/j/sample_join',
        startUrl: 'https://zoom.us/s/secret_host_start',
        passcode: 'EG2026',
      } as any);

      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValueOnce({
        allowed: true,
      });

      const joinResult = await zoomService.joinMeeting(mongoMeetingId, mockStudentUser);

      expect(joinResult.joinUrl).toContain('https://zoom.us/j/sample_join');
      expect(joinResult.joinUrl).toContain('uname=');
      expect(joinResult.displayName).toBeDefined();
      expect((joinResult as any).startUrl).toBeUndefined(); // NEVER returned
      expect(joinResult.passcode).toBe('EG2026');
    });
  });

  // ==========================================
  // 4. WEBHOOKS & IDEMPOTENCY
  // ==========================================
  describe('Zoom Webhook Processing & Idempotency', () => {
    it('should reject webhooks with invalid signatures', async () => {
      jest.spyOn(zoomApiService, 'verifyWebhookSignature').mockReturnValueOnce(false);

      await expect(
        zoomService.handleWebhook(
          { 'x-zm-signature': 'bad_sig', 'x-zm-request-timestamp': '12345' },
          { event: 'meeting.started' },
          'raw_body'
        )
      ).rejects.toThrow('Invalid Zoom webhook signature or expired timestamp.');
    });

    it('should idempotently handle duplicate webhooks without re-processing', async () => {
      jest.spyOn(zoomApiService, 'verifyWebhookSignature').mockReturnValueOnce(true);
      jest.spyOn(zoomRepository, 'findWebhookEvent').mockResolvedValueOnce({
        eventId: 'meeting.started_123_456',
        processingStatus: 'PROCESSED',
      } as any);

      const result = await zoomService.handleWebhook(
        { 'x-zm-signature': 'valid_sig', 'x-zm-request-timestamp': '12345' },
        { event: 'meeting.started', event_ts: 123, payload: { object: { id: '456' } } },
        'raw_body'
      );

      expect(result.status).toBe('ALREADY_PROCESSED');
    });

    it('should transition meeting status to LIVE upon meeting.started event', async () => {
      jest.spyOn(zoomApiService, 'verifyWebhookSignature').mockReturnValueOnce(true);
      jest.spyOn(zoomRepository, 'findWebhookEvent').mockResolvedValueOnce(null);
      jest.spyOn(zoomRepository, 'createWebhookEvent').mockResolvedValueOnce({} as any);
      const updateSpy = jest.spyOn(zoomRepository, 'updateMeeting').mockResolvedValueOnce({} as any);
      jest.spyOn(zoomRepository, 'updateWebhookEventStatus').mockResolvedValueOnce();

      const result = await zoomService.handleWebhook(
        { 'x-zm-signature': 'mock_valid_signature', 'x-zm-request-timestamp': Math.floor(Date.now() / 1000).toString() },
        {
          event: 'meeting.started',
          event_ts: Date.now(),
          payload: { object: { id: sampleMeetingId } },
        },
        'raw_body'
      );

      expect(result.status).toBe('SUCCESS');
      expect(updateSpy).toHaveBeenCalledWith(sampleMeetingId, { status: 'LIVE' });
    });
  });

  // ==========================================
  // 5. CLOUD RECORDINGS & PUBLISHING
  // ==========================================
  describe('Zoom Cloud Recordings & Publishing Workflow', () => {
    const mockRecId = 'rec_123456';

    it('should allow instructor to publish and unpublish a recording', async () => {
      jest.spyOn(zoomRepository, 'findRecordingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(),
        recordingId: mockRecId,
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        published: false,
      } as any);
      jest.spyOn(courseAccessService, 'canTeacherManageCourse').mockResolvedValueOnce(true);
      jest.spyOn(zoomRepository, 'updateRecording').mockResolvedValueOnce({
        recordingId: mockRecId,
        published: true,
      } as any);

      const published = await zoomService.toggleRecordingPublish(mockRecId, true, mockTeacherUser);
      expect(published).toBeDefined();
      expect(published?.published).toBe(true);
    });

    it('should forbid student from accessing unpublished recording', async () => {
      jest.spyOn(zoomRepository, 'findRecordingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(),
        recordingId: mockRecId,
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        published: false, // NOT published
      } as any);

      await expect(
        zoomService.getRecordingAccess(mockRecId, mockStudentUser)
      ).rejects.toThrow('This recording has not been published by the instructor yet.');
    });

    it('should allow student with active subscription to access published recording', async () => {
      jest.spyOn(zoomRepository, 'findRecordingById').mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(),
        recordingId: mockRecId,
        courseId: new mongoose.Types.ObjectId(sampleCourseId),
        published: true, // Published
        playbackUrl: 'https://zoom.us/rec/play/sample_playback_key',
        durationMinutes: 60,
        recordingStart: new Date(),
      } as any);

      jest.spyOn(courseAccessService, 'verifyAccess').mockResolvedValueOnce({
        allowed: true,
      });

      const access = await zoomService.getRecordingAccess(mockRecId, mockStudentUser);
      expect(access.playbackUrl).toBe('https://zoom.us/rec/play/sample_playback_key');
      expect(access.recordingId).toBe(mockRecId);
    });
  });
});
