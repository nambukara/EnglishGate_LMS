import { enrollmentRepository } from './enrollments.repository';
import { CreateEnrollmentDto } from './enrollments.types';
import { EnrollmentModel } from './enrollments.model';
import { CourseModel, CourseAssignmentModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { smsService } from '../../services/sms.service';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class EnrollmentService {
  private enrollmentRepo = enrollmentRepository;

  public async getAllEnrollments() {
    return this.enrollmentRepo.find();
  }

  public async getEnrollmentById(id: string) {
    const enrollment = await this.enrollmentRepo.findById(id);
    if (!enrollment) {
      throw ApiError.notFound('Enrollment not found');
    }
    return enrollment;
  }

  /**
   * Center Manager & Admin: Enroll a student into a course
   */
  public async enrollStudent(dto: CreateEnrollmentDto, actorUser: AuthenticatedUser) {
    // 1. Verify Course exists
    const course = await CourseModel.findById(dto.courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // 2. Resolve Student Record
    const targetId = dto.studentId || dto.userId;
    if (!targetId) {
      throw ApiError.badRequest('Either studentId or userId must be specified');
    }

    let studentDoc = await StudentModel.findById(targetId);
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({ userId: targetId });
    }

    // If still not found, check if targetId is a User with STUDENT role
    if (!studentDoc) {
      const user = await UserModel.findById(targetId);
      if (user && user.role === 'STUDENT') {
        studentDoc = await StudentModel.create({
          userId: user._id,
          studentIdNumber: user.userCode || `STU-${Date.now()}`,
          learningMode: dto.learningMode || 'hybrid',
        });
      }
    }

    if (!studentDoc) {
      throw ApiError.notFound('Student profile not found for the given ID');
    }

    // 3. Check for existing enrollment record
    const existing = await this.enrollmentRepo.findExisting(
      course._id.toString(),
      studentDoc._id.toString()
    );

    if (existing) {
      if (existing.status === 'active') {
        throw ApiError.conflict('Student is already actively enrolled in this course');
      }

      // Reactivate cancelled or suspended enrollment
      existing.status = 'active';
      existing.learningMode = dto.learningMode || existing.learningMode || 'hybrid';
      existing.enrolledAt = new Date();
      existing.enrolledBy = actorUser.id as any;
      if (dto.notes) existing.notes = dto.notes;
      if (!existing.userId && studentDoc.userId) existing.userId = studentDoc.userId;

      await existing.save();

      await auditLogService.log({
        actorId: actorUser.id,
        action: 'ENROLLMENT_CREATED',
        metadata: {
          courseId: course._id.toString(),
          studentId: studentDoc._id.toString(),
          reactivation: true,
        },
      });

      return existing;
    }

    // 4. Create new enrollment
    const newEnrollment = await EnrollmentModel.create({
      courseId: course._id,
      studentId: studentDoc._id,
      userId: studentDoc.userId,
      learningMode: dto.learningMode || 'hybrid',
      status: 'active',
      enrolledAt: new Date(),
      enrolledBy: actorUser.id as any,
      notes: dto.notes,
    });

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'ENROLLMENT_CREATED',
      metadata: {
        courseId: course._id.toString(),
        studentId: studentDoc._id.toString(),
      },
    });

    // Notify student via SMS if phone number exists
    try {
      const studentUser = await UserModel.findById(studentDoc.userId);
      const phone = studentUser?.phoneNumber || studentDoc.guardianPhone || studentDoc.parentPhone;
      if (phone) {
        smsService.sendEnrollmentConfirmationSms({
          recipientPhone: phone,
          studentName: `${studentUser?.firstName || ''} ${studentUser?.lastName || ''}`.trim() || 'Student',
          courseName: course.title,
          deliveryMode: course.deliveryMode,
        }).catch((err) => console.error('[Enrollment SMS Error]', err));
      }
    } catch (err) {
      console.warn('[Enrollment SMS lookup warning]', err);
    }

    return newEnrollment;
  }

  /**
   * Student Self-Enrollment for ONLINE and HYBRID courses
   */
  public async selfEnroll(courseId: string, actorUser: AuthenticatedUser) {
    if (actorUser.role !== 'STUDENT') {
      throw ApiError.forbidden('Only students can self-enroll in courses');
    }

    const course = await CourseModel.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    if (course.deliveryMode === 'PHYSICAL') {
      throw ApiError.badRequest(
        'Self-enrollment is available only for online and hybrid courses. For physical classroom attendance, please register at our center.'
      );
    }

    if (course.status !== 'ACTIVE' || !course.isActive) {
      throw ApiError.badRequest('This course is not currently open for enrollment');
    }

    let studentDoc = await StudentModel.findOne({ userId: actorUser.id });
    if (!studentDoc) {
      const user = await UserModel.findById(actorUser.id);
      studentDoc = await StudentModel.create({
        userId: actorUser.id,
        studentIdNumber: user?.userCode || `STU-${Date.now()}`,
        learningMode: course.deliveryMode === 'ONLINE' ? 'online' : 'hybrid',
        registrationType: 'ONLINE',
      });
    }

    const existing = await this.enrollmentRepo.findExisting(
      course._id.toString(),
      studentDoc._id.toString()
    );

    if (existing) {
      if (existing.status === 'active') {
        throw ApiError.conflict('You are already actively enrolled in this course');
      }
      if (existing.status === 'suspended') {
        throw ApiError.forbidden(
          'Your enrollment in this course has been suspended. Please contact EnglishGate administration.'
        );
      }

      existing.status = 'active';
      existing.learningMode = course.deliveryMode === 'ONLINE' ? 'online' : 'hybrid';
      existing.enrolledAt = new Date();
      existing.enrolledBy = actorUser.id as any;
      if (!existing.userId && studentDoc.userId) existing.userId = studentDoc.userId;
      await existing.save();

      const user = await UserModel.findById(actorUser.id);
      const phone = user?.phoneNumber || studentDoc.guardianPhone || studentDoc.parentPhone;
      if (phone) {
        smsService.sendEnrollmentConfirmationSms({
          recipientPhone: phone,
          studentName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Student',
          courseName: course.title,
          deliveryMode: course.deliveryMode,
        }).catch((err) => console.error('[Self-Enroll SMS Error]', err));
      }

      return existing;
    }

    const newEnrollment = await EnrollmentModel.create({
      courseId: course._id,
      studentId: studentDoc._id,
      userId: studentDoc.userId,
      learningMode: course.deliveryMode === 'ONLINE' ? 'online' : 'hybrid',
      status: 'active',
      enrolledAt: new Date(),
      enrolledBy: actorUser.id as any,
      notes: 'Self-enrolled online course',
    });

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'ENROLLMENT_CREATED',
      metadata: {
        type: 'SELF_ENROLLMENT',
        courseId: course._id.toString(),
        studentId: studentDoc._id.toString(),
        deliveryMode: course.deliveryMode,
      },
    });

    const user = await UserModel.findById(actorUser.id);
    const phone = user?.phoneNumber || studentDoc.guardianPhone || studentDoc.parentPhone;
    if (phone) {
      smsService.sendEnrollmentConfirmationSms({
        recipientPhone: phone,
        studentName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Student',
        courseName: course.title,
        deliveryMode: course.deliveryMode,
      }).catch((err) => console.error('[Self-Enroll SMS Error]', err));
    }

    return newEnrollment;
  }

  /**
   * Admin, Center Manager, and assigned Teacher: View enrolled students in course
   */
  public async getCourseEnrolledStudents(courseId: string, actorUser: AuthenticatedUser) {
    const course = await CourseModel.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // RBAC Check: Admins and Center Managers have full access
    if (actorUser.role === 'TEACHER') {
      const isAssignedDirectly =
        course.teacherId && course.teacherId.toString() === actorUser.id;
      const isAssignedInHistory = await CourseAssignmentModel.findOne({
        courseId: course._id,
        teacherId: actorUser.id,
        status: 'ACTIVE',
      });

      if (!isAssignedDirectly && !isAssignedInHistory) {
        throw ApiError.forbidden(
          'You are not authorized to view students enrolled in this course'
        );
      }
    } else if (actorUser.role !== 'ADMIN' && actorUser.role !== 'CENTER_MANAGER') {
      throw ApiError.forbidden('Access denied');
    }

    const enrollments = await this.enrollmentRepo.findByCourse(courseId);

    const students = enrollments.map((e) => {
      const studentObj = e.studentId as any;
      const userObj = (studentObj?.userId as any) || (e.userId as any);
      const enrolledByObj = e.enrolledBy as any;

      return {
        enrollmentId: e._id ? e._id.toString() : (e as any).id,
        enrolledAt: e.enrolledAt,
        status: e.status,
        learningMode: e.learningMode,
        notes: e.notes,
        student: {
          studentRecordId: studentObj?._id ? studentObj._id.toString() : '',
          userId: userObj?._id ? userObj._id.toString() : userObj?.id || '',
          userCode: userObj?.userCode || studentObj?.studentIdNumber || 'N/A',
          firstName: userObj?.firstName || 'Student',
          lastName: userObj?.lastName || '',
          email: userObj?.email || '',
          phoneNumber: userObj?.phoneNumber || '',
          profileImage: userObj?.profileImage || '',
          status: userObj?.status || 'ACTIVE',
        },
        enrolledBy: enrolledByObj
          ? {
              id: enrolledByObj._id ? enrolledByObj._id.toString() : enrolledByObj.id,
              firstName: enrolledByObj.firstName || '',
              lastName: enrolledByObj.lastName || '',
              userCode: enrolledByObj.userCode,
            }
          : undefined,
      };
    });

    return {
      course: {
        id: course._id.toString(),
        title: course.title,
        code: course.code,
        deliveryMode: course.deliveryMode,
        feeLKR: course.feeLKR,
      },
      enrollments: students,
      totalEnrolled: students.filter((s) => s.status === 'active').length,
    };
  }

  /**
   * Student: Get active enrolled courses (merging records matched by userId or studentId)
   */
  public async getMyEnrolledCourses(studentUserId: string) {
    const student = await StudentModel.findOne({ userId: studentUserId });

    const [byUser, byStudent] = await Promise.all([
      this.enrollmentRepo.findByUser(studentUserId),
      student ? this.enrollmentRepo.findByStudentIdActive(student._id.toString()) : Promise.resolve([]),
    ]);

    const seenIds = new Set<string>();
    const enrollments = [...(byUser || []), ...(byStudent || [])].filter((e) => {
      const idStr = e._id ? e._id.toString() : String((e as any).id || '');
      if (!idStr || seenIds.has(idStr)) return false;
      seenIds.add(idStr);
      return true;
    });

    const results = (enrollments || [])
      .filter((e) => e.courseId)
      .map((e) => {
        const course = (e.courseId as any).toJSON ? (e.courseId as any).toJSON() : e.courseId;
        return {
          enrollment: {
            id: e._id ? e._id.toString() : (e as any).id,
            status: e.status,
            learningMode: e.learningMode,
            enrolledAt: e.enrolledAt,
          },
          course: {
            ...course,
            id: course._id ? course._id.toString() : course.id,
          },
        };
      });

    return results;
  }

  /**
   * Center Manager & Admin: Cancel/Unenroll
   */
  public async cancelEnrollment(enrollmentId: string, actorUser: AuthenticatedUser) {
    const enrollment = await this.enrollmentRepo.findById(enrollmentId);
    if (!enrollment) {
      throw ApiError.notFound('Enrollment not found');
    }

    enrollment.status = 'cancelled';
    await enrollment.save();

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'ENROLLMENT_CANCELLED',
      metadata: {
        enrollmentId,
        courseId: enrollment.courseId.toString(),
        studentId: enrollment.studentId.toString(),
      },
    });

    return enrollment;
  }

  /**
   * Foundation test compatibility
   */
  public async createEnrollment(dto: CreateEnrollmentDto) {
    return this.enrollmentRepo.create(dto as unknown as Parameters<typeof this.enrollmentRepo.create>[0]);
  }
}

export const enrollmentService = new EnrollmentService();
