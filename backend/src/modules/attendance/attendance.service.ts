import { Types } from 'mongoose';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { EnrollmentRepository } from '../enrollments/enrollments.repository';
import { AttendanceModel, IAttendanceDocument } from './attendance.model';
import { PaymentModel } from '../payments/payments.model';
import { SubscriptionModel } from '../subscriptions/subscriptions.model';
import {
  MarkCourseAttendanceDto,
  QuickScanAttendanceDto,
  CourseAttendanceSheetResponse,
  StudentAttendanceSheetItem,
  AttendanceStats,
  AttendanceHistorySessionSummary,
  StudentPaymentStatus,
  StudentPaymentDetails,
} from './attendance.types';
import { AuthenticatedUser } from '../../types';
import { ApiError } from '../../utils/apiError';
import { escapeRegex } from '../../utils/regex';
import { smsService } from '../../services/sms.service';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { isUnder18 } from '../../utils/age';

export class AttendanceService {
  private enrollmentRepo: EnrollmentRepository;

  constructor() {
    this.enrollmentRepo = new EnrollmentRepository();
  }

  /**
   * Helper: Sends attendance SMS notification to parent/guardian if student is under 18 and parent phone exists.
   */
  private async notifyParentAttendanceIfMinor(params: {
    studentDoc: any;
    userDoc: any;
    courseTitle: string;
    status: string;
    date: string;
  }): Promise<void> {
    const { studentDoc, userDoc, courseTitle, status, date } = params;

    // 1. Check if Parent / Guardian phone exists
    const rawParentPhone = studentDoc?.parentPhone || studentDoc?.guardianPhone;
    if (!rawParentPhone || typeof rawParentPhone !== 'string' || rawParentPhone.trim().length === 0) {
      return; // No parent phone registered
    }

    // 2. Check if student is a minor (age < 18)
    if (!userDoc?.birthday || !isUnder18(userDoc.birthday)) {
      return; // Adult student (18+) or no birthday recorded
    }

    const parentName = studentDoc.parentName || studentDoc.guardianName || 'Parent / Guardian';
    const studentName = `${userDoc.firstName || ''} ${userDoc.lastName || ''}`.trim() || 'Student';
    const studentCode = userDoc.userCode || studentDoc.studentIdNumber || '';

    // Asynchronously dispatch parent attendance SMS via oZoneSender gateway
    smsService
      .sendParentAttendanceSms({
        recipientPhone: rawParentPhone,
        parentName,
        studentName,
        studentCode,
        courseName: courseTitle,
        status,
        date,
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch parent attendance SMS notification:', err);
      });
  }

  /**
   * Helper: verify user permissions on the given course.
   * Teachers must be assigned to the course.
   * Center Managers and Admins have institute-wide access.
   */
  public async validateCourseAccess(courseId: string, actorUser: AuthenticatedUser) {
    if (!Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID format');
    }

    const course = await CourseModel.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    if (actorUser.role === 'TEACHER') {
      const isDirectTeacher =
        course.teacherId && course.teacherId.toString() === actorUser.id;
      let isHistoryTeacher = false;
      if (!isDirectTeacher) {
        const historyDoc = await CourseAssignmentModel.findOne({
          courseId: course._id,
          teacherId: actorUser.id,
          status: 'ACTIVE',
        });
        isHistoryTeacher = !!historyDoc;
      }

      if (!isDirectTeacher && !isHistoryTeacher) {
        throw ApiError.forbidden(
          'You are not authorized to manage attendance for this course'
        );
      }
    } else if (actorUser.role !== 'ADMIN' && actorUser.role !== 'CENTER_MANAGER') {
      throw ApiError.forbidden('Access denied');
    }

    return course;
  }

  /**
   * Bulk/Sheet Attendance Marking:
   * Marks or updates attendance for multiple enrolled students in a course on a specific date.
   */
  public async markCourseAttendance(
    dto: MarkCourseAttendanceDto,
    actorUser: AuthenticatedUser
  ) {
    const course = await this.validateCourseAccess(dto.courseId, actorUser);
    const dateNormalized = dto.date.trim();
    const today = new Date().toISOString().split('T')[0];

    // Enforce past-date guard for teachers BEFORE any DB writes or SMS notifications
    if (actorUser.role === 'TEACHER' && dateNormalized < today) {
      throw ApiError.forbidden('Only Admin and Center Manager can modify past attendance records');
    }

    const sessionType = dto.sessionType || 'PHYSICAL';

    // Load active enrollments for this course so teachers cannot mark attendance for unenrolled students
    const activeEnrolledStudentIds = new Set<string>();
    const activeEnrolledUserIds = new Set<string>();
    if (EnrollmentModel.db.readyState === 1) {
      const courseEnrollments = await EnrollmentModel.find({
        courseId: course._id,
        status: 'active',
      })
        .select('studentId userId')
        .lean()
        .exec();

      for (const e of courseEnrollments) {
        if (e.studentId) activeEnrolledStudentIds.add(e.studentId.toString());
        if (e.userId) activeEnrolledUserIds.add(e.userId.toString());
      }
    }

    // Query existing attendance for the session to detect newly marked/changed status
    const studentIds = dto.records
      .map((r) => r.studentId)
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    const existingMap = new Map<string, string>();
    if (AttendanceModel.db.readyState === 1 && studentIds.length > 0) {
      const existingAttendance = await AttendanceModel.find({
        courseId: course._id,
        date: dateNormalized,
        $or: [
          { studentId: { $in: studentIds } },
          { userId: { $in: studentIds } },
        ],
      }).exec();

      existingAttendance.forEach((rec) => {
        existingMap.set(rec.studentId.toString(), rec.status);
        if (rec.userId) {
          existingMap.set(rec.userId.toString(), rec.status);
        }
      });
    }

    const bulkOps = [];
    const recordedStudentIds: string[] = [];

    for (const item of dto.records) {
      let studentDoc: any = null;

      if (Types.ObjectId.isValid(item.studentId)) {
        // Try Student collection by _id first, then by userId
        studentDoc = await StudentModel.findById(item.studentId);
        if (!studentDoc) {
          studentDoc = await StudentModel.findOne({ userId: item.studentId });
        }
      }

      if (!studentDoc) {
        continue;
      }

      // Skip any student not actively enrolled in this course
      if (
        EnrollmentModel.db.readyState === 1 &&
        !activeEnrolledStudentIds.has(studentDoc._id.toString()) &&
        !(studentDoc.userId && activeEnrolledUserIds.has(studentDoc.userId.toString()))
      ) {
        continue;
      }

      recordedStudentIds.push(studentDoc._id.toString());

      bulkOps.push({
        updateOne: {
          filter: {
            courseId: course._id,
            studentId: studentDoc._id,
            date: dateNormalized,
          },
          update: {
            $set: {
              userId: studentDoc.userId,
              status: item.status,
              sessionType,
              markedBy: new Types.ObjectId(actorUser.id),
              markedByRole: actorUser.role,
              notes: (item.notes || '').trim(),
            },
          },
          upsert: true,
        },
      });

      // Notify parent if minor student and status changed or newly marked
      const prevStatus = existingMap.get(studentDoc._id.toString());
      if (prevStatus !== item.status) {
        UserModel.findById(studentDoc.userId)
          .then((userDoc) => {
            if (userDoc) {
              this.notifyParentAttendanceIfMinor({
                studentDoc,
                userDoc,
                courseTitle: course.title,
                status: item.status,
                date: dateNormalized,
              });
            }
          })
          .catch((err) => {
            console.error('❌ Failed to fetch user doc for parent attendance notification:', err);
          });
      }
    }

    if (bulkOps.length > 0) {
      await AttendanceModel.bulkWrite(bulkOps);
    }

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'ATTENDANCE_MARKED',
      metadata: {
        type: 'COURSE_ATTENDANCE_SHEET',
        courseId: dto.courseId,
        date: dateNormalized,
        sessionType,
        recordsCount: dto.records.length,
      },
    });

    // Return the updated sheet for immediate feedback
    return this.getCourseAttendanceSheet(dto.courseId, dateNormalized, actorUser);
  }

  /**
   * Helper: Resolve student fee payment status for a course on the attendance date
   */
  private resolveStudentPaymentStatus(
    studentIdStr: string,
    userIdStr: string,
    courseFee: number,
    sessionMonth: string,
    studentPayments: any[],
    studentSubscriptions: any[]
  ): {
    isPaid: boolean;
    paymentStatus: StudentPaymentStatus;
    paymentDetails?: StudentPaymentDetails;
  } {
    // 1. Free / Included courses (0 fee)
    if (!courseFee || courseFee <= 0) {
      return {
        isPaid: true,
        paymentStatus: 'FREE',
      };
    }

    // 2. Filter payments and subscriptions for this student
    const payments = (studentPayments || []).filter((p) => {
      const pStudent = p.studentId?._id?.toString() || p.studentId?.toString();
      const pUser = p.userId?._id?.toString() || p.userId?.toString();
      return (
        (studentIdStr && pStudent === studentIdStr) ||
        (userIdStr && pUser === userIdStr) ||
        (studentIdStr && pUser === studentIdStr) ||
        (userIdStr && pStudent === userIdStr)
      );
    });

    const subscriptions = (studentSubscriptions || []).filter((s) => {
      const sStudent = s.studentId?._id?.toString() || s.studentId?.toString();
      const sUser = s.userId?._id?.toString() || s.userId?.toString();
      return (
        (studentIdStr && sStudent === studentIdStr) ||
        (userIdStr && sUser === userIdStr) ||
        (studentIdStr && sUser === studentIdStr) ||
        (userIdStr && sStudent === userIdStr)
      );
    });

    // 3. Check for active, non-expired subscription covering the session date
    const nowOrSession = new Date();
    const activeSub = subscriptions.find((s) => {
      if (s.status !== 'active') return false;
      const start = s.startDate ? new Date(s.startDate) : null;
      const end = s.endDate ? new Date(s.endDate) : null;
      if (start && !isNaN(start.getTime()) && nowOrSession < start) return false;
      if (end && !isNaN(end.getTime()) && nowOrSession > end) return false;
      return true;
    });

    // 4. Check for verified payment for the matching billing month (never credit historical months forever)
    const verifiedPaymentForMonth = payments.find(
      (p) => p.status === 'verified' && p.billingMonth?.toLowerCase() === sessionMonth.toLowerCase()
    );

    if (activeSub || verifiedPaymentForMonth) {
      const p = verifiedPaymentForMonth;
      return {
        isPaid: true,
        paymentStatus: 'PAID',
        paymentDetails: {
          receiptNumber: p?.receiptNumber,
          billingMonth: p?.billingMonth || activeSub?.billingMonth || sessionMonth,
          amountLKR: p?.amountLKR,
          paymentMethod: p?.paymentMethod,
        },
      };
    }

    // 5. Check for pending payment (e.g. bank slip awaiting verification)
    const pendingPayment = payments.find((p) => p.status === 'pending');
    if (pendingPayment) {
      return {
        isPaid: false,
        paymentStatus: 'PENDING',
        paymentDetails: {
          receiptNumber: pendingPayment.receiptNumber,
          billingMonth: pendingPayment.billingMonth || sessionMonth,
          amountLKR: pendingPayment.amountLKR,
          paymentMethod: pendingPayment.paymentMethod,
        },
      };
    }

    // 6. Otherwise: Unpaid
    return {
      isPaid: false,
      paymentStatus: 'NOT_PAID',
    };
  }

  /**
   * Barcode / QR / ID Fast Scanning:
   * Instantly marks an individual student present by scanning their User Code, ISID Number, or ID.
   */
  public async quickScanAttendance(
    dto: QuickScanAttendanceDto,
    actorUser: AuthenticatedUser
  ) {
    const course = await this.validateCourseAccess(dto.courseId, actorUser);
    const dateNormalized = dto.date
      ? dto.date.trim()
      : new Date().toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    // Enforce past-date guard for teachers before modifying attendance
    if (actorUser.role === 'TEACHER' && dateNormalized < today) {
      throw ApiError.forbidden('Only Admin and Center Manager can modify past attendance records');
    }

    const sessionType = dto.sessionType || 'PHYSICAL';
    const status = dto.status || 'PRESENT';
    const identifier = dto.studentIdentifier.trim();
    const safeIdentifierRegex = new RegExp(`^${escapeRegex(identifier)}$`, 'i');

    // 1. Locate student across various identifier formats
    let studentDoc: any = null;
    let userDoc: any = null;

    // Check by User Code (case-insensitive, escaped regex)
    userDoc = await UserModel.findOne({
      userCode: { $regex: safeIdentifierRegex },
    });

    if (userDoc) {
      studentDoc = await StudentModel.findOne({ userId: userDoc._id });
    }

    // Check by ISID number
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({
        isidNumber: { $regex: safeIdentifierRegex },
      });
      if (studentDoc) {
        userDoc = await UserModel.findById(studentDoc.userId);
      }
    }

    // Check by studentIdNumber
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({
        studentIdNumber: { $regex: safeIdentifierRegex },
      });
      if (studentDoc) {
        userDoc = await UserModel.findById(studentDoc.userId);
      }
    }

    // Check by ObjectId if valid
    if (!studentDoc && Types.ObjectId.isValid(identifier)) {
      studentDoc = await StudentModel.findById(identifier);
      if (studentDoc) {
        userDoc = await UserModel.findById(studentDoc.userId);
      } else {
        userDoc = await UserModel.findById(identifier);
        if (userDoc) {
          studentDoc = await StudentModel.findOne({ userId: userDoc._id });
        }
      }
    }

    if (!studentDoc || !userDoc) {
      throw ApiError.notFound(
        `No student found matching identifier: "${identifier}". Please verify student ID or QR code.`
      );
    }

    // 2. Verify active enrollment in this course
    const enrollment = await EnrollmentModel.findOne({
      courseId: course._id,
      $or: [{ studentId: studentDoc._id }, { userId: userDoc._id }],
      status: 'active',
    });

    if (!enrollment) {
      throw ApiError.badRequest(
        `Student ${userDoc.firstName} ${userDoc.lastName} (${userDoc.userCode || identifier}) is not actively enrolled in this course (${course.code}).`
      );
    }

    // 3. Check previous attendance record for status change
    let prevStatus: string | undefined = undefined;
    if (AttendanceModel.db.readyState === 1) {
      const prevRecord = await AttendanceModel.findOne({
        courseId: course._id,
        studentId: studentDoc._id,
        date: dateNormalized,
      });
      prevStatus = prevRecord?.status;
    }

    // 4. Upsert attendance record
    const attendanceRecord = await AttendanceModel.findOneAndUpdate(
      {
        courseId: course._id,
        studentId: studentDoc._id,
        date: dateNormalized,
      },
      {
        $set: {
          userId: userDoc._id,
          status,
          sessionType,
          markedBy: new Types.ObjectId(actorUser.id),
          markedByRole: actorUser.role,
          notes: (dto.notes || 'Scanned ID verification').trim(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'ATTENDANCE_MARKED',
      targetUserId: userDoc._id.toString(),
      metadata: {
        type: 'QUICK_SCAN',
        courseId: course._id.toString(),
        studentId: studentDoc._id.toString(),
        status,
        date: dateNormalized,
        sessionType,
      },
    });

    // 5. Notify parent if minor student and status changed or newly marked
    if (prevStatus !== status) {
      this.notifyParentAttendanceIfMinor({
        studentDoc,
        userDoc,
        courseTitle: course.title,
        status,
        date: dateNormalized,
      });
    }

    // 6. Resolve student's fee payment status for this course
    const courseFee = course.feeLKR || 0;
    const sessionDate = new Date(dateNormalized);
    const sessionMonth = isNaN(sessionDate.getTime())
      ? new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
      : sessionDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    let paymentInfo: {
      isPaid: boolean;
      paymentStatus: StudentPaymentStatus;
      paymentDetails?: StudentPaymentDetails;
    } = { isPaid: true, paymentStatus: 'FREE' };

    if (PaymentModel.db.readyState === 1) {
      try {
        const [studentPayments, studentSubscriptions] = await Promise.all([
          PaymentModel.find({
            courseId: course._id,
            $or: [{ studentId: studentDoc._id }, { userId: userDoc._id }],
          })
            .sort({ createdAt: -1 })
            .exec(),
          SubscriptionModel.find({
            courseId: course._id,
            $or: [{ studentId: studentDoc._id }, { userId: userDoc._id }],
          })
            .sort({ createdAt: -1 })
            .exec(),
        ]);

        paymentInfo = this.resolveStudentPaymentStatus(
          studentDoc._id.toString(),
          userDoc._id.toString(),
          courseFee,
          sessionMonth,
          studentPayments,
          studentSubscriptions
        );
      } catch {
        // Graceful fallback
      }
    }

    return {
      message: `Attendance marked ${status} for ${userDoc.firstName} ${userDoc.lastName}`,
      student: {
        id: studentDoc._id.toString(),
        userId: userDoc._id.toString(),
        userCode: userDoc.userCode || studentDoc.studentIdNumber,
        isidNumber: studentDoc.isidNumber,
        fullName: `${userDoc.firstName} ${userDoc.lastName}`,
        email: userDoc.email,
        profileImage: userDoc.profileImage,
        isPaid: paymentInfo.isPaid,
        paymentStatus: paymentInfo.paymentStatus,
        paymentDetails: paymentInfo.paymentDetails,
      },
      attendance: {
        id: attendanceRecord._id.toString(),
        date: attendanceRecord.date,
        status: attendanceRecord.status,
        sessionType: attendanceRecord.sessionType,
        markedAt: attendanceRecord.updatedAt,
        notes: attendanceRecord.notes,
      },
    };
  }

  /**
   * Retrieves full attendance sheet for a course on a specified date.
   * Merges all enrolled students with any existing attendance records.
   */
  public async getCourseAttendanceSheet(
    courseId: string,
    date: string,
    actorUser: AuthenticatedUser
  ): Promise<CourseAttendanceSheetResponse> {
    const course = await this.validateCourseAccess(courseId, actorUser);
    const dateNormalized = date.trim();
    const today = new Date().toISOString().split('T')[0];

    // Only Admin and Center Manager can view past attendance
    if (actorUser.role === 'TEACHER' && dateNormalized < today) {
      throw ApiError.forbidden('Only Admin and Center Manager can view past attendance');
    }

    // Fetch active enrollments
    const enrollments = await this.enrollmentRepo.findByCourse(courseId);
    const activeEnrollments = enrollments.filter((e) => e.status === 'active');

    // Fetch existing attendance records for this date
    const attendanceRecords = await AttendanceModel.find({
      courseId: course._id,
      date: dateNormalized,
    })
      .populate('markedBy', 'firstName lastName role userCode')
      .exec();

    // Map by studentId (both Student _id and User _id)
    const attendanceMap = new Map<string, IAttendanceDocument>();
    attendanceRecords.forEach((record) => {
      attendanceMap.set(record.studentId.toString(), record);
      if (record.userId) {
        attendanceMap.set(record.userId.toString(), record);
      }
    });

    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    // Fetch payments & subscriptions for course to determine fee payment status
    const courseFee = course.feeLKR || 0;
    const sessionDate = new Date(dateNormalized);
    const sessionMonth = isNaN(sessionDate.getTime())
      ? new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })
      : sessionDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    let coursePayments: any[] = [];
    let courseSubscriptions: any[] = [];
    try {
      [coursePayments, courseSubscriptions] = await Promise.all([
        PaymentModel.find({ courseId: course._id }).sort({ createdAt: -1 }).exec(),
        SubscriptionModel.find({ courseId: course._id }).sort({ createdAt: -1 }).exec(),
      ]);
    } catch {
      // Fallback
    }

    const students: StudentAttendanceSheetItem[] = activeEnrollments.map((e) => {
      const studentObj = e.studentId as any;
      const userObj = (studentObj?.userId as any) || (e.userId as any);
      const studentRecordId = studentObj?._id ? studentObj._id.toString() : '';
      const userRecordId = userObj?._id ? userObj._id.toString() : '';

      const record =
        attendanceMap.get(studentRecordId) ||
        (userRecordId ? attendanceMap.get(userRecordId) : undefined);

      let status: StudentAttendanceSheetItem['status'] = 'NOT_MARKED';
      let notes = '';
      let sessionType = (course.deliveryMode === 'ONLINE' ? 'ONLINE' : 'PHYSICAL') as any;
      let markedAt: Date | undefined = undefined;
      let markedBy: StudentAttendanceSheetItem['markedBy'] = undefined;

      if (record) {
        status = record.status;
        notes = record.notes || '';
        sessionType = record.sessionType;
        markedAt = record.updatedAt || record.createdAt;
        if (record.markedBy) {
          const m = record.markedBy as any;
          markedBy = {
            id: m._id ? m._id.toString() : m.id,
            firstName: m.firstName || '',
            lastName: m.lastName || '',
            role: m.role || record.markedByRole,
          };
        }

        if (status === 'PRESENT') presentCount++;
        else if (status === 'ABSENT') absentCount++;
        else if (status === 'LATE') lateCount++;
        else if (status === 'EXCUSED') excusedCount++;
      }

      // Resolve fee payment status
      const paymentInfo = this.resolveStudentPaymentStatus(
        studentRecordId,
        userRecordId,
        courseFee,
        sessionMonth,
        coursePayments,
        courseSubscriptions
      );

      if (paymentInfo.isPaid) {
        paidCount++;
      } else {
        unpaidCount++;
      }

      return {
        enrollmentId: e._id ? e._id.toString() : (e as any).id,
        studentId: studentRecordId,
        userId: userRecordId,
        userCode: userObj?.userCode || studentObj?.studentIdNumber || 'N/A',
        isidNumber: studentObj?.isidNumber || '',
        firstName: userObj?.firstName || 'Student',
        lastName: userObj?.lastName || '',
        email: userObj?.email || '',
        phoneNumber: userObj?.phoneNumber || '',
        profileImage: userObj?.profileImage || '',
        attendanceId: record?._id ? record._id.toString() : undefined,
        status,
        notes,
        sessionType,
        markedAt,
        markedBy,
        isPaid: paymentInfo.isPaid,
        paymentStatus: paymentInfo.paymentStatus,
        paymentDetails: paymentInfo.paymentDetails,
      };
    });

    const totalEnrolled = activeEnrollments.length;
    const totalMarked = presentCount + absentCount + lateCount + excusedCount;
    // Rate calculates percentage of present or late out of total marked (or total enrolled if marked)
    const effectivePresent = presentCount + lateCount;
    const attendanceRate =
      totalMarked > 0 ? Math.round((effectivePresent / totalMarked) * 100) : 0;

    const stats: AttendanceStats = {
      totalEnrolled,
      totalMarked,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate,
      paidCount,
      unpaidCount,
    };

    return {
      course: {
        id: course._id.toString(),
        title: course.title,
        code: course.code,
        deliveryMode: course.deliveryMode,
      },
      date: dateNormalized,
      sessionType: course.deliveryMode === 'ONLINE' ? 'ONLINE' : 'PHYSICAL',
      stats,
      students,
    };
  }

  /**
   * Retrieves past attendance history aggregated by session date for a course.
   */
  public async getCourseAttendanceHistory(
    courseId: string,
    actorUser: AuthenticatedUser
  ): Promise<AttendanceHistorySessionSummary[]> {
    if (actorUser.role !== 'ADMIN' && actorUser.role !== 'CENTER_MANAGER') {
      throw ApiError.forbidden('Only Admin and Center Manager can view past attendance history');
    }

    const course = await this.validateCourseAccess(courseId, actorUser);

    const enrollments = await this.enrollmentRepo.findByCourse(courseId);
    const totalEnrolled = enrollments.filter((e) => e.status === 'active').length;

    // Aggregate records grouped by date
    const history = await AttendanceModel.aggregate([
      { $match: { courseId: course._id } },
      {
        $group: {
          _id: '$date',
          sessionType: { $first: '$sessionType' },
          presentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] },
          },
          absentCount: {
            $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] },
          },
          lateCount: {
            $sum: { $cond: [{ $eq: ['$status', 'LATE'] }, 1, 0] },
          },
          excusedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'EXCUSED'] }, 1, 0] },
          },
          totalMarked: { $sum: 1 },
          lastMarkedBy: { $last: '$markedBy' },
          lastMarkedAt: { $max: '$updatedAt' },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    // Populate user info for lastMarkedBy
    const userIds = history
      .map((h) => h.lastMarkedBy)
      .filter((id) => id && Types.ObjectId.isValid(id));
    const users = await UserModel.find({ _id: { $in: userIds } }).select(
      'firstName lastName role'
    );
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    return history.map((item) => {
      const u = item.lastMarkedBy ? userMap.get(item.lastMarkedBy.toString()) : null;
      const effectivePresent = item.presentCount + item.lateCount;
      const rate =
        item.totalMarked > 0
          ? Math.round((effectivePresent / item.totalMarked) * 100)
          : 0;

      return {
        date: item._id,
        sessionType: item.sessionType || 'PHYSICAL',
        totalEnrolled,
        presentCount: item.presentCount,
        absentCount: item.absentCount,
        lateCount: item.lateCount,
        excusedCount: item.excusedCount,
        attendanceRate: rate,
        lastMarkedBy: u
          ? {
              id: u._id.toString(),
              firstName: u.firstName,
              lastName: u.lastName,
              role: u.role,
            }
          : undefined,
        lastMarkedAt: item.lastMarkedAt,
      };
    });
  }

  /**
   * Student View: Student retrieves their personal attendance history.
   */
  public async getStudentAttendance(studentUserId: string, courseId?: string) {
    if (!Types.ObjectId.isValid(studentUserId)) {
      throw ApiError.badRequest('Invalid student user ID');
    }

    const query: any = { userId: new Types.ObjectId(studentUserId) };
    if (courseId && Types.ObjectId.isValid(courseId)) {
      query.courseId = new Types.ObjectId(courseId);
    }

    const records = await AttendanceModel.find(query)
      .populate('courseId', 'title code deliveryMode')
      .sort({ date: -1 })
      .exec();

    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;

    records.forEach((r) => {
      if (r.status === 'PRESENT') present++;
      else if (r.status === 'LATE') late++;
      else if (r.status === 'ABSENT') absent++;
      else if (r.status === 'EXCUSED') excused++;
    });

    const totalSessions = records.length;
    const rate =
      totalSessions > 0
        ? Math.round(((present + late) / totalSessions) * 100)
        : 100;

    return {
      summary: {
        totalSessions,
        presentCount: present,
        lateCount: late,
        absentCount: absent,
        excusedCount: excused,
        attendanceRate: rate,
      },
      records: records.map((r) => ({
        id: r._id ? r._id.toString() : (r as any).id?.toString() || '',
        courseId: (r.courseId as any)?._id?.toString() || (r.courseId ? r.courseId.toString() : ''),
        courseTitle: (r.courseId as any)?.title || 'Course',
        courseCode: (r.courseId as any)?.code || '',
        date: r.date,
        status: r.status,
        sessionType: r.sessionType,
        notes: r.notes,
        markedAt: r.updatedAt,
      })),
    };
  }
}

export const attendanceService = new AttendanceService();
