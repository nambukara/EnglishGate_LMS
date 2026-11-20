export type AuditAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'USER_REGISTERED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'STATUS_UPDATED'
  | 'ROLE_UPDATED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED'
  | 'COURSE_CREATE'
  | 'COURSE_UPDATE'
  | 'CONTENT_CREATE'
  | 'CONTENT_UPDATE'
  | 'CONTENT_DELETE'
  | 'FILE_ACCESSED'
  | 'ZOOM_MEETING_CREATED'
  | 'ZOOM_MEETING_UPDATED'
  | 'ZOOM_MEETING_CANCELLED'
  | 'ZOOM_MEETING_DELETED'
  | 'ZOOM_MEETING_JOINED'
  | 'ZOOM_RECORDING_PUBLISHED'
  | 'ZOOM_RECORDING_ACCESSED'
  | 'ZOOM_WEBHOOK_PROCESSED'
  | 'ADMIN_ACTION'
  | 'ENROLLMENT_CREATED'
  | 'ENROLLMENT_CANCELLED';

export interface CreateAuditLogParams {
  actorId?: string;
  action: AuditAction;
  targetUserId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

