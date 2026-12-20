import mongoose from 'mongoose';
import { Request, Response, NextFunction } from 'express';
import { smsService, formatPhoneForOzone } from '../../services/sms.service';

const ALLOWED_SMS_ROLES = new Set(['ALL', 'STUDENT', 'TEACHER', 'CENTER_MANAGER', 'ADMIN']);
const MAX_SMS_LENGTH = 480;
const SMS_BATCH_SIZE = 15;

async function dispatchSmsInBatches(
  recipients: Array<{ phone: string; name: string }>,
  message: string,
  senderId?: string
): Promise<{ sentCount: number; failedCount: number }> {
  let sentCount = 0;
  let failedCount = 0;
  for (let i = 0; i < recipients.length; i += SMS_BATCH_SIZE) {
    const batch = recipients.slice(i, i + SMS_BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((r) =>
        smsService.sendSms({
          recipientPhone: r.phone,
          message,
          senderId,
        })
      )
    );
    for (const resItem of results) {
      if (resItem.status === 'fulfilled' && resItem.value.success) {
        sentCount++;
      } else {
        failedCount++;
      }
    }
  }
  return { sentCount, failedCount };
}
import { isValidSriLankanPhone } from '../../utils/phone';
import { UserModel } from '../users/users.model';
import { StudentModel } from '../students/students.model';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { AuditLogModel } from '../audit-logs/audit-logs.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { ApiError } from '../../utils/apiError';

export class SmsController {
  /**
   * GET /api/v1/sms/status
   * Returns current gateway configuration status (safe/masked)
   */
  public getStatus = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const status = smsService.getStatus();
      res.status(200).json({
        success: true,
        data: status,
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/v1/sms/send-test
   * Dispatches a test SMS to verify oZoneSender API credentials
   */
  public sendTestSms = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { recipientPhone, message } = req.body;

      if (!recipientPhone) {
        res.status(400).json({
          success: false,
          error: 'Recipient phone number is required (e.g. 0771234567 or +94771234567)',
        });
        return;
      }

      const formatted = formatPhoneForOzone(recipientPhone);
      if (!formatted || formatted.length < 11) {
        res.status(400).json({
          success: false,
          error: 'Please provide a valid Sri Lankan mobile phone number (e.g. 077 123 4567 or +94771234567)',
        });
        return;
      }

      const testMessage =
        message?.trim() ||
        'EnglishGate LMS - This is a test message from oZoneSender SMS integration. If you received this, your SMS gateway is operational!';

      const result = await smsService.sendSms({
        recipientPhone,
        message: testMessage,
      });

      res.status(result.success ? 200 : 400).json({
        success: result.success,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/v1/sms/audience-count
   * Returns count of target users and valid mobile phone numbers
   */
  public getAudienceCount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const role = (req.query.role as string)?.trim().toUpperCase();
      const query: Record<string, any> = {
        status: { $nin: ['DELETED', 'SUSPENDED'] },
      };

      if (role && role !== 'ALL') {
        query.role = role;
      }

      const users = await UserModel.find(query).select('phoneNumber role').lean().exec();

      let validPhonesCount = 0;
      const phoneSet = new Set<string>();

      for (const u of users) {
        if (u.phoneNumber) {
          const formatted = formatPhoneForOzone(u.phoneNumber);
          if (formatted && formatted.length >= 11 && !phoneSet.has(formatted)) {
            phoneSet.add(formatted);
            validPhonesCount++;
          }
        }
      }

      res.status(200).json({
        success: true,
        data: {
          totalUsers: users.length,
          validPhonesCount,
          role: role || 'ALL',
        },
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/v1/sms/history
   * Returns recent bulk SMS broadcast events from audit trail
   */
  public getBroadcastHistory = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const logs = await AuditLogModel.find({
        action: 'ADMIN_ACTION',
        'metadata.type': { $in: ['BULK_SMS_BROADCAST', 'COURSE_BULK_SMS'] },
      })
        .populate('actorId', 'firstName lastName email role')
        .sort({ timestamp: -1 })
        .limit(20)
        .lean()
        .exec();

      const mapped = logs.map((log: any) => ({
        id: log._id?.toString() || log.id,
        timestamp: log.timestamp,
        type: log.metadata?.type,
        targetRole: log.metadata?.targetRole,
        courseTitle: log.metadata?.courseTitle,
        courseCode: log.metadata?.courseCode,
        messagePreview: log.metadata?.messagePreview,
        totalTargeted: log.metadata?.totalTargeted ?? 0,
        sentCount: log.metadata?.sentCount ?? 0,
        failedCount: log.metadata?.failedCount ?? 0,
        sender: log.actorId
          ? {
              name: `${log.actorId.firstName || ''} ${log.actorId.lastName || ''}`.trim() || 'Staff',
              role: log.actorId.role,
              email: log.actorId.email,
            }
          : { name: log.metadata?.senderName || 'Staff' },
      }));

      res.status(200).json({
        success: true,
        data: mapped,
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/v1/sms/broadcast
   * Dispatches a bulk custom SMS to all users or filtered by role (Admin & Center Manager)
   */
  public broadcastToUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const actorUser = (req as any).user;
      const { message, targetRole, senderId } = req.body;

      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        throw ApiError.badRequest('SMS message content is required.');
      }
      if (message.trim().length > MAX_SMS_LENGTH) {
        throw ApiError.badRequest(`SMS message cannot exceed ${MAX_SMS_LENGTH} characters.`);
      }

      const roleFilter = targetRole ? String(targetRole).trim().toUpperCase() : 'ALL';
      if (!ALLOWED_SMS_ROLES.has(roleFilter)) {
        throw ApiError.badRequest('Invalid targetRole filter.');
      }
      const userQuery: Record<string, any> = {
        status: 'ACTIVE',
      };

      if (roleFilter !== 'ALL') {
        userQuery.role = roleFilter;
      }

      const users = await UserModel.find(userQuery).select('firstName lastName phoneNumber role').lean().exec();

      if (users.length === 0) {
        throw ApiError.badRequest(`No users found matching audience criteria (${roleFilter}).`);
      }

      // Collect unique recipient phone numbers
      const phoneToUser = new Map<string, { phone: string; name: string }>();
      for (const u of users) {
        if (u.phoneNumber) {
          const formatted = formatPhoneForOzone(u.phoneNumber);
          if (formatted && formatted.length >= 11 && !phoneToUser.has(formatted)) {
            phoneToUser.set(formatted, {
              phone: formatted,
              name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User',
            });
          }
        }
      }

      const recipients = Array.from(phoneToUser.values());

      if (recipients.length === 0) {
        throw ApiError.badRequest(`No valid Sri Lankan mobile numbers found for audience (${roleFilter}).`);
      }

      // Concurrently dispatch SMS to recipients in bounded batches
      const safeSenderId = typeof senderId === 'string' ? senderId.trim().slice(0, 11) || undefined : undefined;
      const { sentCount, failedCount } = await dispatchSmsInBatches(recipients, message.trim(), safeSenderId);

      // Log to audit trail
      await auditLogService.log({
        actorId: actorUser.id,
        action: 'ADMIN_ACTION',
        metadata: {
          type: 'BULK_SMS_BROADCAST',
          targetRole: roleFilter,
          messagePreview: message.trim().slice(0, 100),
          totalTargeted: recipients.length,
          sentCount,
          failedCount,
          senderName: `${actorUser.firstName || ''} ${actorUser.lastName || ''}`.trim() || 'Admin',
        },
      });

      res.status(200).json({
        success: true,
        message: `Bulk SMS broadcast sent to ${sentCount} recipients (${failedCount} failed).`,
        data: {
          totalTargeted: recipients.length,
          sentCount,
          failedCount,
          targetRole: roleFilter,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/v1/sms/courses/:courseId/broadcast
   * Dispatches a bulk custom SMS inside a course ONLY to enrolled students
   * Permitted roles: ADMIN, CENTER_MANAGER, TEACHER (if assigned to course)
   */
  public broadcastToCourseStudents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const actorUser = (req as any).user;
      const { courseId } = req.params;
      const { message, senderId } = req.body;

      if (!courseId || !mongoose.Types.ObjectId.isValid(String(courseId))) {
        throw ApiError.badRequest('Invalid course ID format.');
      }

      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        throw ApiError.badRequest('SMS message content is required.');
      }
      if (message.trim().length > MAX_SMS_LENGTH) {
        throw ApiError.badRequest(`SMS message cannot exceed ${MAX_SMS_LENGTH} characters.`);
      }

      // 1. Verify course exists
      const course = await CourseModel.findById(courseId);
      if (!course) {
        throw ApiError.notFound('Course not found');
      }

      // 2. Permission check: If TEACHER, verify ACTIVE assignment
      if (actorUser.role === 'TEACHER') {
        const isAssigned =
          course.teacherId?.toString() === actorUser.id ||
          (await CourseAssignmentModel.exists({
            courseId: course._id,
            teacherId: actorUser.id,
            status: 'ACTIVE',
          }));

        if (!isAssigned) {
          throw ApiError.forbidden('You are not authorized to broadcast SMS for this course.');
        }
      }

      // 3. Find all active enrollments for this course
      const enrollments = await EnrollmentModel.find({
        courseId: course._id,
        status: 'active',
      })
        .populate('studentId')
        .lean()
        .exec();

      if (enrollments.length === 0) {
        throw ApiError.badRequest('No active students are currently enrolled in this course.');
      }

      // 4. Resolve student phone numbers
      const studentUserIds: any[] = [];
      const studentDocMap = new Map<string, any>();

      for (const e of enrollments) {
        const sDoc = e.studentId as any;
        if (sDoc) {
          if (sDoc.userId) {
            studentUserIds.push(sDoc.userId);
            studentDocMap.set(sDoc.userId.toString(), sDoc);
          }
        }
      }

      const users = await UserModel.find({
        _id: { $in: studentUserIds },
        status: 'ACTIVE',
      })
        .select('firstName lastName phoneNumber')
        .lean()
        .exec();

      // Collect unique recipient numbers (prefer student mobile, fallback to parent/guardian phone)
      const phoneToStudent = new Map<string, { phone: string; name: string }>();

      for (const u of users) {
        let rawPhone = u.phoneNumber;
        const sDoc = studentDocMap.get(u._id.toString());

        if (!rawPhone && sDoc) {
          rawPhone = sDoc.guardianPhone || sDoc.parentPhone;
        }

        if (rawPhone) {
          const formatted = formatPhoneForOzone(rawPhone);
          if (formatted && formatted.length >= 11 && !phoneToStudent.has(formatted)) {
            phoneToStudent.set(formatted, {
              phone: formatted,
              name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Student',
            });
          }
        }
      }

      const recipients = Array.from(phoneToStudent.values());

      if (recipients.length === 0) {
        throw ApiError.badRequest('None of the enrolled students have a valid registered mobile number.');
      }

      // 5. Dispatch SMS in bounded batches
      const formattedMessage = message.trim();
      const safeSenderId = typeof senderId === 'string' ? senderId.trim().slice(0, 11) || undefined : undefined;
      const { sentCount, failedCount } = await dispatchSmsInBatches(recipients, formattedMessage, safeSenderId);

      // 6. Record audit log
      await auditLogService.log({
        actorId: actorUser.id,
        action: 'ADMIN_ACTION',
        metadata: {
          type: 'COURSE_BULK_SMS',
          courseId: course._id.toString(),
          courseCode: course.code,
          courseTitle: course.title,
          messagePreview: formattedMessage.slice(0, 100),
          totalTargeted: recipients.length,
          sentCount,
          failedCount,
          senderName: `${actorUser.firstName || ''} ${actorUser.lastName || ''}`.trim(),
        },
      });

      res.status(200).json({
        success: true,
        message: `Bulk SMS sent to ${sentCount} enrolled students of "${course.title}".`,
        data: {
          courseId: course._id,
          courseTitle: course.title,
          totalEnrolled: enrollments.length,
          totalTargeted: recipients.length,
          sentCount,
          failedCount,
        },
      });
    } catch (err) {
      next(err);
    }
  };
}

export const smsController = new SmsController();
