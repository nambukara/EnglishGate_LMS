import { Types } from 'mongoose';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { EnrollmentRepository } from '../enrollments/enrollments.repository';
import { AttendanceModel, IAttendanceDocument } from './attendance.model';
import {
  MarkCourseAttendanceDto,
  QuickScanAttendanceDto,
  CourseAttendanceSheetResponse,
  StudentAttendanceSheetItem,
  AttendanceStats,
  AttendanceHistorySessionSummary,
} from './attendance.types';
import { AuthenticatedUser } from '../../types';
import { ApiError } from '../../utils/apiError';

export class AttendanceService {
  private enrollmentRepo: EnrollmentRepository;

  constructor() {
    this.enrollmentRepo = new EnrollmentRepository();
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
    const sessionType = dto.sessionType || 'PHYSICAL';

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
    }

    if (bulkOps.length > 0) {
      await AttendanceModel.bulkWrite(bulkOps);
    }

    // Return the updated sheet for immediate feedback
    return this.getCourseAttendanceSheet(dto.courseId, dateNormalized, actorUser);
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
    const sessionType = dto.sessionType || 'PHYSICAL';
    const status = dto.status || 'PRESENT';
    const identifier = dto.studentIdentifier.trim();

    // 1. Locate student across various identifier formats
    let studentDoc: any = null;
    let userDoc: any = null;

    // Check by User Code (case-insensitive)
    userDoc = await UserModel.findOne({
      userCode: { $regex: new RegExp(`^${identifier}$`, 'i') },
    });

    if (userDoc) {
      studentDoc = await StudentModel.findOne({ userId: userDoc._id });
    }

    // Check by ISID number
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({
        isidNumber: { $regex: new RegExp(`^${identifier}$`, 'i') },
      });
      if (studentDoc) {
        userDoc = await UserModel.findById(studentDoc.userId);
      }
    }

    // Check by studentIdNumber
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({
        studentIdNumber: { $regex: new RegExp(`^${identifier}$`, 'i') },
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

    // 3. Upsert attendance record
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
        id: r._id.toString(),
        courseId: (r.courseId as any)?._id?.toString() || r.courseId.toString(),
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
