export type ZoomMeetingStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';

export type ZoomRecordingStatus = 'PROCESSING' | 'COMPLETED' | 'DELETED';

export type ZoomWebhookProcessingStatus = 'PENDING' | 'PROCESSED' | 'FAILED';

export interface IZoomMeeting {
  id: string;
  courseId: string;
  lessonId?: string;
  teacherId: string;
  zoomMeetingId: string;
  topic: string;
  agenda?: string;
  startTime: Date;
  durationMinutes: number;
  timezone: string;
  joinUrl: string;
  startUrl?: string; // Host only
  passcode?: string;
  status: ZoomMeetingStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IZoomRecording {
  id: string;
  zoomMeetingId: string;
  recordingId: string;
  courseId: string;
  lessonId?: string;
  recordingType: string;
  recordingStart: Date;
  recordingEnd: Date;
  durationMinutes: number;
  recordingStatus: ZoomRecordingStatus;
  playbackUrl: string;
  downloadUrl?: string;
  published: boolean;
  fileSizeBytes?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IZoomWebhookEvent {
  id: string;
  eventId: string;
  eventType: string;
  payloadHash: string;
  processingStatus: ZoomWebhookProcessingStatus;
  receivedAt: Date;
  processedAt?: Date;
  errorMessage?: string;
}

export interface CreateZoomMeetingDto {
  courseId: string;
  lessonId?: string;
  topic: string;
  agenda?: string;
  startTime: string; // ISO 8601 string
  durationMinutes: number;
  passcode?: string;
  timezone?: string;
}

export interface UpdateZoomMeetingDto {
  topic?: string;
  agenda?: string;
  startTime?: string;
  durationMinutes?: number;
  passcode?: string;
  status?: ZoomMeetingStatus;
}

export interface JoinMeetingResponse {
  zoomMeetingId: string;
  topic: string;
  agenda?: string;
  joinUrl: string;
  passcode?: string;
  startTime: Date;
  durationMinutes: number;
  status: ZoomMeetingStatus;
  courseId: string;
  displayName?: string;
  studentIdNumber?: string;
}

export interface RecordingAccessResponse {
  recordingId: string;
  topic: string;
  courseId: string;
  lessonId?: string;
  playbackUrl: string;
  durationMinutes: number;
  recordingStart: Date;
}
