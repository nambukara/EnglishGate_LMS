import { Types } from 'mongoose';
import { courseRepository, courseAssignmentRepository } from './courses.repository';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseQueryFilters,
  CourseStats,
  ICourse,
  ICourseAssignment,
} from './courses.types';
import { CourseStatus, CourseModel, CourseAssignmentModel } from './courses.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { UserModel } from '../users/users.model';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';
import { generateUniqueCourseCode } from '../../utils/courseCode';

export class CourseService {
  private courseRepo = courseRepository;
  private assignmentRepo = courseAssignmentRepository;

  /**
   * Create a new course (Admin only).
   */
  public async createCourse(dto: CreateCourseDto, adminUserId: string): Promise<ICourse> {
    const cleanCode = dto.code && dto.code.trim()
      ? dto.code.toUpperCase().trim()
      : await generateUniqueCourseCode();

    const existing = await this.courseRepo.findByCode(cleanCode);
    if (existing) {
      throw ApiError.conflict(`A course with code '${cleanCode}' already exists`);
    }

    if (dto.thumbnailUrl && dto.thumbnailUrl.startsWith('data:image/')) {
      if (!dto.thumbnailUrl.startsWith('data:image/png;base64,')) {
        throw ApiError.badRequest('Course thumbnail must be a valid PNG image (.png)');
      }
    }

    let deliveryMode = (dto.deliveryMode || 'PHYSICAL').toUpperCase() as any;
    if (!['ONLINE', 'PHYSICAL', 'HYBRID'].includes(deliveryMode)) {
      deliveryMode = 'PHYSICAL';
    }

    const status = (dto.status || 'DRAFT') as CourseStatus;

    // Validate assigned teacher if provided
    let assignedTeacherDoc: any = null;
    let teacherObjectId: Types.ObjectId | undefined = undefined;
    if (dto.teacherId && dto.teacherId.trim()) {
      const cleanTeacherId = dto.teacherId.trim();
      if (/^[0-9a-fA-F]{24}$/.test(cleanTeacherId)) {
        assignedTeacherDoc = await UserModel.findById(cleanTeacherId).exec();
      } else {
        assignedTeacherDoc = await UserModel.findOne({ userCode: cleanTeacherId.toUpperCase() }).exec();
      }

      if (!assignedTeacherDoc || assignedTeacherDoc.role !== 'TEACHER') {
        throw ApiError.badRequest('Selected user is not a valid registered teacher.');
      }
      if (assignedTeacherDoc.status !== 'ACTIVE') {
        throw ApiError.badRequest(
          `Cannot assign teacher ${assignedTeacherDoc.firstName} ${assignedTeacherDoc.lastName}: Account status is '${assignedTeacherDoc.status}'. Only ACTIVE teachers can be assigned.`
        );
      }
      teacherObjectId = new Types.ObjectId(assignedTeacherDoc._id || assignedTeacherDoc.id);
    }

    const whatIsIncluded = Array.isArray(dto.whatIsIncluded)
      ? dto.whatIsIncluded.map((s) => s.trim()).filter(Boolean)
      : [];

    const classDate = dto.classDate ? dto.classDate.trim() : '';
    const classTime = ((dto.classTime || dto.time || '') as string).trim();

    const courseDoc = await this.courseRepo.create({
      title: dto.title.trim(),
      code: cleanCode,
      description: dto.description.trim(),
      category: dto.category?.trim() || '',
      duration: dto.duration?.trim() || '',
      durationWeeks: dto.durationWeeks,
      deliveryMode,
      feeLKR: dto.feeLKR ?? 0,
      thumbnailUrl: dto.thumbnailUrl?.trim() || undefined,
      classDate,
      classTime,
      status,
      isActive: status === 'ACTIVE',
      teacherId: teacherObjectId,
      createdBy: new Types.ObjectId(adminUserId),
      whatIsIncluded,
    } as any);

    // If teacher was assigned during course creation, record assignment
    if (teacherObjectId && assignedTeacherDoc) {
      await this.assignmentRepo.create({
        courseId: new Types.ObjectId(courseDoc.id),
        teacherId: teacherObjectId,
        assignedBy: new Types.ObjectId(adminUserId),
        assignedAt: new Date(),
        status: 'ACTIVE',
        notes: 'Assigned during course setup',
      });
    }

    const courseObj = (courseDoc.toJSON ? courseDoc.toJSON() : courseDoc) as unknown as ICourse;
    if (assignedTeacherDoc) {
      courseObj.assignedTeacher = {
        id: assignedTeacherDoc.id,
        userCode: assignedTeacherDoc.userCode,
        firstName: assignedTeacherDoc.firstName,
        lastName: assignedTeacherDoc.lastName,
        email: assignedTeacherDoc.email,
        profileImage: assignedTeacherDoc.profileImage,
      };
      courseObj.assignedTeachersCount = 1;
    }

    return courseObj;
  }

  /**
   * Get courses with pagination, search, category, status filters and RBAC enforcement.
   */
  public async getCourses(
    user: AuthenticatedUser,
    query: CourseQueryFilters
  ): Promise<{
    courses: ICourse[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    // If a teacher specifically requests their own courses or accesses the teacher portal
    if (user.role === 'TEACHER' && (query.myCourses === 'true' || query.myCourses === true)) {
      const assignments = await this.assignmentRepo.findActiveCoursesByTeacherId(user.id);
      const assignmentCourses = assignments
        .filter((a) => a.courseId)
        .map((a) => {
          const c = (a.courseId as any).toJSON ? (a.courseId as any).toJSON() : a.courseId;
          return c as unknown as ICourse;
        });

      let directCourses: ICourse[] = [];
      if (CourseModel.db?.readyState === 1 && Types.ObjectId.isValid(user.id)) {
        const directDocs = await CourseModel.find({
          teacherId: new Types.ObjectId(user.id),
        })
          .populate('createdBy', 'firstName lastName userCode')
          .exec();

        directCourses = directDocs.map((doc) => {
          return (doc.toJSON ? doc.toJSON() : doc) as unknown as ICourse;
        });
      }

      const courseMap = new Map<string, ICourse>();
      for (const c of directCourses) {
        if (c.id) courseMap.set(c.id.toString(), c);
      }
      for (const c of assignmentCourses) {
        if (c.id) courseMap.set(c.id.toString(), c);
      }
      const courses = Array.from(courseMap.values());

      return {
        courses,
        pagination: {
          total: courses.length,
          page: 1,
          limit: courses.length || 10,
          totalPages: 1,
        },
      };
    }

    // Role-based status visibility rules
    let allowedStatuses: CourseStatus[] | undefined;
    if (user.role === 'STUDENT') {
      // Students can only discover ACTIVE courses
      allowedStatuses = ['ACTIVE'];
    } else if (user.role === 'CENTER_MANAGER') {
      // Center managers can view ACTIVE, INACTIVE, and ARCHIVED institute courses, but not draft courses
      allowedStatuses = ['ACTIVE', 'INACTIVE', 'ARCHIVED'];
    } else if (user.role === 'TEACHER') {
      // When viewing general directory, teachers see ACTIVE courses
      allowedStatuses = ['ACTIVE'];
    } else if (user.role === 'ADMIN') {
      // Administrators have full visibility over DRAFT, ACTIVE, INACTIVE, ARCHIVED
      allowedStatuses = undefined;
    }

    const result = await this.courseRepo.findWithPagination(query, allowedStatuses);

    // Attach active teacher count and assignedTeacher details
    const coursesWithTeachers = await Promise.all(
      result.courses.map(async (doc) => {
        const item = (doc.toJSON ? doc.toJSON() : doc) as unknown as ICourse;
        if (doc.teacherId && typeof doc.teacherId === 'object' && (doc.teacherId as any).firstName) {
          const t = doc.teacherId as any;
          item.assignedTeacher = {
            id: t.id || t._id?.toString(),
            userCode: t.userCode,
            firstName: t.firstName,
            lastName: t.lastName,
            email: t.email,
            profileImage: t.profileImage,
          };
        } else if (doc.teacherId && typeof doc.teacherId === 'string' && UserModel.db?.readyState === 1) {
          const teacher = await UserModel.findById(doc.teacherId).select('id userCode firstName lastName email profileImage');
          if (teacher) {
            item.assignedTeacher = {
              id: teacher.id,
              userCode: teacher.userCode,
              firstName: teacher.firstName,
              lastName: teacher.lastName,
              email: teacher.email,
              profileImage: teacher.profileImage,
            };
          }
        } else if (CourseAssignmentModel.db?.readyState === 1) {
          const firstAssign = await CourseAssignmentModel.findOne({ courseId: doc._id, status: 'ACTIVE' })
            .populate('teacherId', 'userCode firstName lastName email profileImage')
            .exec();
          if (firstAssign && firstAssign.teacherId) {
            const t = firstAssign.teacherId as any;
            item.assignedTeacher = {
              id: t.id || t._id,
              userCode: t.userCode,
              firstName: t.firstName,
              lastName: t.lastName,
              email: t.email,
              profileImage: t.profileImage,
            };
          }
        }
        item.assignedTeachersCount = await this.assignmentRepo.countActiveByCourseId(item.id);
        return item;
      })
    );

    return {
      courses: coursesWithTeachers,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }

  /**
   * Get single course details with RBAC authorization check.
   */
  public async getCourseById(id: string, user: AuthenticatedUser): Promise<ICourse> {
    const course = await this.courseRepo.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // RBAC Authorization for viewing this course
    if (user.role === 'STUDENT' && course.status !== 'ACTIVE') {
      throw ApiError.forbidden('This course is currently not accessible to students');
    }

    if (user.role === 'CENTER_MANAGER' && course.status === 'DRAFT') {
      throw ApiError.forbidden('Course is currently in draft preparation by administration');
    }

    if (user.role === 'TEACHER' && course.status !== 'ACTIVE') {
      // Check if teacher is actively assigned to this course
      const assignment = await this.assignmentRepo.findActiveAssignment(id, user.id);
      if (!assignment) {
        throw ApiError.forbidden('You are not authorized to view this unpublished course');
      }
    }

    const courseObj = (course.toJSON ? course.toJSON() : course) as unknown as ICourse;

    if (course.teacherId && typeof course.teacherId === 'object' && (course.teacherId as any).firstName) {
      const t = course.teacherId as any;
      courseObj.assignedTeacher = {
        id: t.id || t._id?.toString(),
        userCode: t.userCode,
        firstName: t.firstName,
        lastName: t.lastName,
        email: t.email,
        profileImage: t.profileImage,
      };
    } else if (course.teacherId && typeof course.teacherId === 'string' && UserModel.db?.readyState === 1) {
      const teacher = await UserModel.findById(course.teacherId).select('id userCode firstName lastName email profileImage');
      if (teacher) {
        courseObj.assignedTeacher = {
          id: teacher.id,
          userCode: teacher.userCode,
          firstName: teacher.firstName,
          lastName: teacher.lastName,
          email: teacher.email,
          profileImage: teacher.profileImage,
        };
      }
    } else if (CourseAssignmentModel.db?.readyState === 1) {
      const firstAssign = await CourseAssignmentModel.findOne({ courseId: course._id, status: 'ACTIVE' })
        .populate('teacherId', 'userCode firstName lastName email profileImage')
        .exec();
      if (firstAssign && firstAssign.teacherId) {
        const t = firstAssign.teacherId as any;
        courseObj.assignedTeacher = {
          id: t.id || t._id,
          userCode: t.userCode,
          firstName: t.firstName,
          lastName: t.lastName,
          email: t.email,
          profileImage: t.profileImage,
        };
      }
    }

    courseObj.assignedTeachersCount = await this.assignmentRepo.countActiveByCourseId(id);

    return courseObj;
  }

  /**
   * Update course details (Admin only).
   */
  public async updateCourse(
    id: string,
    dto: UpdateCourseDto,
    adminUserId: string
  ): Promise<ICourse> {
    const course = await this.courseRepo.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    if (dto.code) {
      const cleanCode = dto.code.toUpperCase().trim();
      if (cleanCode !== course.code) {
        const duplicate = await this.courseRepo.findByCode(cleanCode);
        if (duplicate && duplicate.id !== id) {
          throw ApiError.conflict(`A course with code '${cleanCode}' already exists`);
        }
        course.code = cleanCode;
      }
    }

    if (dto.thumbnailUrl && dto.thumbnailUrl.startsWith('data:image/')) {
      if (!dto.thumbnailUrl.startsWith('data:image/png;base64,')) {
        throw ApiError.badRequest('Course thumbnail must be a valid PNG image (.png)');
      }
    }

    if (dto.title !== undefined) course.title = dto.title.trim();
    if (dto.description !== undefined) course.description = dto.description.trim();
    if (dto.thumbnailUrl !== undefined) course.thumbnailUrl = dto.thumbnailUrl.trim() || undefined;
    if (dto.deliveryMode !== undefined) {
      const mode = dto.deliveryMode.toUpperCase();
      course.deliveryMode = (['ONLINE', 'PHYSICAL', 'HYBRID'].includes(mode) ? mode : 'PHYSICAL') as any;
    }
    if (dto.feeLKR !== undefined) course.feeLKR = dto.feeLKR;
    if (dto.classDate !== undefined) course.classDate = dto.classDate.trim();
    if (dto.classTime !== undefined || dto.time !== undefined) {
      course.classTime = (((dto.classTime !== undefined ? dto.classTime : dto.time) || '') as string).trim();
    }
    if (dto.category !== undefined) course.category = dto.category.trim();
    if (dto.duration !== undefined) course.duration = dto.duration.trim();
    if (dto.durationWeeks !== undefined) course.durationWeeks = dto.durationWeeks;
    if (dto.status !== undefined) {
      course.status = dto.status;
      course.isActive = dto.status === 'ACTIVE';
    }
    if (dto.whatIsIncluded !== undefined) {
      course.whatIsIncluded = Array.isArray(dto.whatIsIncluded)
        ? dto.whatIsIncluded.map((s) => s.trim()).filter(Boolean)
        : [];
    }

    // Assign Teacher Update
    if (dto.teacherId !== undefined) {
      if (dto.teacherId && dto.teacherId.trim()) {
        const cleanTeacherId = dto.teacherId.trim();
        let teacherUser: any = null;
        if (/^[0-9a-fA-F]{24}$/.test(cleanTeacherId)) {
          teacherUser = await UserModel.findById(cleanTeacherId).exec();
        } else {
          teacherUser = await UserModel.findOne({ userCode: cleanTeacherId.toUpperCase() }).exec();
        }

        if (!teacherUser || teacherUser.role !== 'TEACHER') {
          throw ApiError.badRequest('Selected user is not a valid registered teacher.');
        }

        if (teacherUser.status !== 'ACTIVE') {
          throw ApiError.badRequest(
            `Cannot assign teacher ${teacherUser.firstName} ${teacherUser.lastName}: Account status is '${teacherUser.status}'. Only ACTIVE teachers can be assigned.`
          );
        }

        const newTeacherId = new Types.ObjectId(teacherUser._id || teacherUser.id);
        course.teacherId = newTeacherId;

        // Archive any previous active teacher assignments for this course if different
        await CourseAssignmentModel.updateMany(
          {
            courseId: new Types.ObjectId(id),
            teacherId: { $ne: newTeacherId },
            status: 'ACTIVE',
          },
          {
            status: 'REMOVED',
            removedAt: new Date(),
            removedBy: new Types.ObjectId(adminUserId),
            notes: 'Replaced during course teacher update',
          }
        );

        const existing = await this.assignmentRepo.findActiveAssignment(id, teacherUser._id || teacherUser.id);
        if (!existing) {
          await this.assignmentRepo.create({
            courseId: new Types.ObjectId(id),
            teacherId: newTeacherId,
            assignedBy: new Types.ObjectId(adminUserId),
            assignedAt: new Date(),
            status: 'ACTIVE',
            notes: 'Updated through course management',
          });
        }
      } else {
        // Teacher unassigned
        course.teacherId = undefined;
        // Archive all active assignments for this course
        await CourseAssignmentModel.updateMany(
          {
            courseId: new Types.ObjectId(id),
            status: 'ACTIVE',
          },
          {
            status: 'REMOVED',
            removedAt: new Date(),
            removedBy: new Types.ObjectId(adminUserId),
            notes: 'Unassigned by administrator',
          }
        );
      }
    }

    const updated = await course.save();
    const courseObj = (updated.toJSON ? updated.toJSON() : updated) as unknown as ICourse;

    if (course.teacherId) {
      const teacher = await UserModel.findById(course.teacherId).select('id userCode firstName lastName email profileImage');
      if (teacher) {
        courseObj.assignedTeacher = {
          id: teacher.id,
          userCode: teacher.userCode,
          firstName: teacher.firstName,
          lastName: teacher.lastName,
          email: teacher.email,
          profileImage: teacher.profileImage,
        };
      }
    }

    courseObj.assignedTeachersCount = await this.assignmentRepo.countActiveByCourseId(id);
    return courseObj;
  }

  /**
   * Update course status (Admin only).
   */
  public async updateCourseStatus(
    id: string,
    status: CourseStatus,
    _adminUserId: string
  ): Promise<ICourse> {
    const course = await this.courseRepo.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const updated = await this.courseRepo.updateStatus(id, status);
    if (!updated) {
      throw ApiError.internal('Failed to update course status');
    }

    return (updated.toJSON ? updated.toJSON() : updated) as unknown as ICourse;
  }

  /**
   * Delete course (Admin only).
   */
  public async deleteCourse(id: string, _adminUserId: string): Promise<{ id: string; message: string }> {
    const course = await this.courseRepo.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // Check if course has active teacher assignments or active student enrollments
    const [activeAssignments, activeEnrollments] = await Promise.all([
      this.assignmentRepo.countActiveByCourseId(id),
      EnrollmentModel.db?.readyState === 1
        ? EnrollmentModel.countDocuments({ courseId: new Types.ObjectId(id), status: 'active' }).exec()
        : Promise.resolve(0),
    ]);
    if (activeAssignments > 0) {
      throw ApiError.badRequest(
        `Cannot delete course: There are ${activeAssignments} active teacher assignment(s). Please remove teacher assignments or archive the course instead.`
      );
    }
    if (activeEnrollments > 0) {
      throw ApiError.badRequest(
        `Cannot delete course: There are ${activeEnrollments} active student enrollment(s). Please archive the course instead.`
      );
    }

    await this.courseRepo.delete(id);
    return { id, message: 'Course deleted successfully' };
  }

  /**
   * Assign a teacher to a course (Admin only).
   */
  public async assignTeacherToCourse(
    courseId: string,
    teacherIdentifier: string,
    adminUserId: string,
    notes?: string
  ): Promise<ICourseAssignment> {
    const course = await this.courseRepo.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // Look up teacher by ObjectId or userCode
    let teacherUser: any = null;
    const cleanId = teacherIdentifier.trim();

    if (/^[0-9a-fA-F]{24}$/.test(cleanId)) {
      teacherUser = await UserModel.findById(cleanId).exec();
    } else {
      teacherUser = await UserModel.findOne({ userCode: cleanId.toUpperCase() }).exec();
    }

    if (!teacherUser) {
      throw ApiError.notFound(`Teacher account not found for identifier '${cleanId}'`);
    }

    if (teacherUser.role !== 'TEACHER') {
      throw ApiError.badRequest(
        `User ${teacherUser.userCode || teacherUser.email} has role '${teacherUser.role}'. Only registered TEACHERS can be assigned to courses.`
      );
    }

    if (teacherUser.status !== 'ACTIVE') {
      throw ApiError.badRequest(
        `Cannot assign teacher ${teacherUser.firstName} ${teacherUser.lastName}: Account status is '${teacherUser.status}'. Only ACTIVE teachers can be assigned.`
      );
    }

    // Check for existing active assignment
    const existing = await this.assignmentRepo.findActiveAssignment(courseId, teacherUser.id);
    if (existing) {
      throw ApiError.conflict(
        `Teacher ${teacherUser.firstName} ${teacherUser.lastName} (${teacherUser.userCode}) is already assigned to this course.`
      );
    }

    // Create new active assignment
    const teacherObjectId = new Types.ObjectId(teacherUser._id || teacherUser.id);
    const assignmentDoc = await this.assignmentRepo.create({
      courseId: new Types.ObjectId(courseId),
      teacherId: teacherObjectId,
      assignedBy: new Types.ObjectId(adminUserId),
      assignedAt: new Date(),
      status: 'ACTIVE',
      notes: notes?.trim() || undefined,
    } as any);

    // Synchronize Course primary teacherId if valid ObjectId and database is connected
    if (CourseModel.db?.readyState === 1 && Types.ObjectId.isValid(courseId)) {
      await CourseModel.updateOne(
        { _id: new Types.ObjectId(courseId) },
        { $set: { teacherId: teacherObjectId } }
      );
    }

    return {
      id: assignmentDoc.id,
      courseId,
      teacherId: teacherUser.id,
      assignedBy: adminUserId,
      assignedAt: assignmentDoc.assignedAt,
      status: 'ACTIVE',
      notes: assignmentDoc.notes,
      teacher: {
        id: teacherUser.id,
        userCode: teacherUser.userCode,
        firstName: teacherUser.firstName,
        lastName: teacherUser.lastName,
        email: teacherUser.email,
        phoneNumber: teacherUser.phoneNumber,
        profileImage: teacherUser.profileImage,
      },
    };
  }

  /**
   * Remove a teacher assignment from a course (Admin only).
   */
  public async removeTeacherFromCourse(
    courseId: string,
    teacherId: string,
    adminUserId: string
  ): Promise<{ message: string; assignment: any }> {
    const course = await this.courseRepo.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const removed = await this.assignmentRepo.removeTeacherAssignment(courseId, teacherId, adminUserId);
    if (!removed) {
      throw ApiError.notFound('Active teacher assignment not found for this course and teacher');
    }

    // Synchronize Course primary teacherId if valid ObjectId and database is connected
    if (CourseModel.db?.readyState === 1 && Types.ObjectId.isValid(courseId)) {
      const remainingActive = await this.assignmentRepo.findActiveByCourseId(courseId);
      if (remainingActive.length > 0) {
        const nextTeacher = remainingActive[0].teacherId as any;
        const nextId = nextTeacher?._id || nextTeacher?.id || nextTeacher;
        if (nextId && Types.ObjectId.isValid(nextId)) {
          await CourseModel.updateOne(
            { _id: new Types.ObjectId(courseId) },
            { $set: { teacherId: new Types.ObjectId(nextId) } }
          );
        }
      } else {
        await CourseModel.updateOne(
          { _id: new Types.ObjectId(courseId) },
          { $unset: { teacherId: 1 } }
        );
      }
    }

    return {
      message: 'Teacher assignment removed successfully',
      assignment: removed.toJSON(),
    };
  }

  /**
   * Get teachers assigned to a course.
   */
  public async getCourseTeachers(
    courseId: string,
    user: AuthenticatedUser,
    includeHistory = false
  ): Promise<any[]> {
    const course = await this.courseRepo.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // Students cannot inspect draft/inactive/archived courses
    if (user.role === 'STUDENT' && course.status !== 'ACTIVE') {
      throw ApiError.forbidden('Course is not publicly active');
    }

    // Non-admins only see active teachers
    if (includeHistory && user.role === 'ADMIN') {
      return this.assignmentRepo.findAllByCourseId(courseId);
    }

    const activeTeachers = await this.assignmentRepo.findActiveByCourseId(courseId);

    // Strip private staff contact fields (email, phoneNumber, assignedBy) for student callers
    if (user.role === 'STUDENT') {
      return activeTeachers.map((a) => {
        const json = (a.toJSON ? a.toJSON() : { ...a }) as any;
        if (json.teacherId && typeof json.teacherId === 'object') {
          json.teacherId = {
            id: json.teacherId._id?.toString() || json.teacherId.id,
            firstName: json.teacherId.firstName,
            lastName: json.teacherId.lastName,
            userCode: json.teacherId.userCode,
            profileImage: json.teacherId.profileImage,
          };
        }
        delete json.assignedBy;
        return json;
      });
    }

    return activeTeachers;
  }

  /**
   * Get courses assigned to a teacher.
   */
  public async getTeacherAssignedCourses(
    teacherId: string,
    user: AuthenticatedUser
  ): Promise<ICourse[]> {
    // Teachers can only view their own assignments; Admins can view any teacher's assignments
    if (user.role === 'TEACHER' && user.id !== teacherId) {
      throw ApiError.forbidden('Teachers can only view their own assigned courses');
    }

    const assignments = await this.assignmentRepo.findActiveCoursesByTeacherId(teacherId);
    return assignments
      .filter((a) => a.courseId)
      .map((a) => {
        const c = (a.courseId as any).toJSON ? (a.courseId as any).toJSON() : a.courseId;
        return c as ICourse;
      });
  }

  /**
   * Get course statistics (Admin only).
   */
  public async getCourseStats(): Promise<CourseStats> {
    return this.courseRepo.getStats();
  }

  /**
   * Get public active courses without requiring authentication.
   */
  public async getPublicCourses(query: CourseQueryFilters): Promise<{
    courses: ICourse[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const result = await this.courseRepo.findWithPagination(query, ['ACTIVE']);
    const courses = result.courses.map((doc) => {
      const obj = (doc.toJSON ? doc.toJSON() : { ...doc }) as any;
      // Strip private instructor/admin PII (emails, createdBy) on public unauthenticated endpoint
      if (obj.teacherId && typeof obj.teacherId === 'object') {
        obj.teacherId = {
          id: obj.teacherId._id?.toString() || obj.teacherId.id,
          firstName: obj.teacherId.firstName,
          lastName: obj.teacherId.lastName,
          userCode: obj.teacherId.userCode,
          profileImage: obj.teacherId.profileImage,
        };
      }
      delete obj.createdBy;
      return obj as ICourse;
    });
    return {
      courses,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }

  /**
   * Get public course statistics for landing page counter without requiring authentication.
   */
  public async getPublicStats(): Promise<{
    activeCourses: number;
    totalAssignments: number;
  }> {
    const stats = await this.courseRepo.getStats();
    return {
      activeCourses: stats.activeCourses,
      totalAssignments: stats.totalAssignments,
    };
  }
}

export const courseService = new CourseService();
