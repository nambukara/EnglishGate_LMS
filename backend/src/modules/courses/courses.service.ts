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
import { CourseStatus } from './courses.model';
import { UserModel } from '../users/users.model';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class CourseService {
  private courseRepo = courseRepository;
  private assignmentRepo = courseAssignmentRepository;

  /**
   * Create a new course (Admin only).
   */
  public async createCourse(dto: CreateCourseDto, adminUserId: string): Promise<ICourse> {
    const cleanCode = dto.code.toUpperCase().trim();
    const existing = await this.courseRepo.findByCode(cleanCode);
    if (existing) {
      throw ApiError.conflict(`A course with code '${cleanCode}' already exists`);
    }

    const level = (dto.level || 'BEGINNER').toUpperCase() as any;
    const deliveryMode = (dto.deliveryMode || 'HYBRID').toUpperCase() as any;
    const status = (dto.status || 'DRAFT') as CourseStatus;

    const courseDoc = await this.courseRepo.create({
      title: dto.title.trim(),
      code: cleanCode,
      description: dto.description.trim(),
      category: dto.category.trim(),
      thumbnailUrl: dto.thumbnailUrl?.trim() || undefined,
      duration: dto.duration.trim(),
      durationWeeks: dto.durationWeeks,
      level,
      deliveryMode,
      feeLKR: dto.feeLKR ?? 0,
      status,
      isActive: status === 'ACTIVE',
      createdBy: new Types.ObjectId(adminUserId),
    } as any);

    return (courseDoc.toJSON ? courseDoc.toJSON() : courseDoc) as unknown as ICourse;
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
      const courses = assignments
        .filter((a) => a.courseId)
        .map((a) => {
          const c = (a.courseId as any).toJSON ? (a.courseId as any).toJSON() : a.courseId;
          return c as unknown as ICourse;
        });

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

    // Attach active teacher count for admin and center manager visibility
    const coursesWithTeachers = await Promise.all(
      result.courses.map(async (doc) => {
        const item = (doc.toJSON ? doc.toJSON() : doc) as unknown as ICourse;
        if (user.role === 'ADMIN' || user.role === 'CENTER_MANAGER') {
          item.assignedTeachersCount = await this.assignmentRepo.countActiveByCourseId(item.id);
        }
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
    courseObj.assignedTeachersCount = await this.assignmentRepo.countActiveByCourseId(id);

    return courseObj;
  }

  /**
   * Update course details (Admin only).
   */
  public async updateCourse(
    id: string,
    dto: UpdateCourseDto,
    _adminUserId: string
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

    if (dto.title !== undefined) course.title = dto.title.trim();
    if (dto.description !== undefined) course.description = dto.description.trim();
    if (dto.category !== undefined) course.category = dto.category.trim();
    if (dto.thumbnailUrl !== undefined) course.thumbnailUrl = dto.thumbnailUrl.trim() || undefined;
    if (dto.duration !== undefined) course.duration = dto.duration.trim();
    if (dto.durationWeeks !== undefined) course.durationWeeks = dto.durationWeeks;
    if (dto.level !== undefined) course.level = dto.level.toUpperCase() as any;
    if (dto.deliveryMode !== undefined) course.deliveryMode = dto.deliveryMode.toUpperCase() as any;
    if (dto.feeLKR !== undefined) course.feeLKR = dto.feeLKR;
    if (dto.status !== undefined) {
      course.status = dto.status;
      course.isActive = dto.status === 'ACTIVE';
    }

    const updated = await course.save();
    return (updated.toJSON ? updated.toJSON() : updated) as unknown as ICourse;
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

    // Check if course has active teacher assignments
    const activeAssignments = await this.assignmentRepo.countActiveByCourseId(id);
    if (activeAssignments > 0) {
      throw ApiError.badRequest(
        `Cannot delete course: There are ${activeAssignments} active teacher assignment(s). Please remove teacher assignments or archive the course instead.`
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
    const assignmentDoc = await this.assignmentRepo.create({
      courseId: new Types.ObjectId(courseId),
      teacherId: new Types.ObjectId(teacherUser.id),
      assignedBy: new Types.ObjectId(adminUserId),
      assignedAt: new Date(),
      status: 'ACTIVE',
      notes: notes?.trim() || undefined,
    } as any);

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

    // Non-admins only see active teachers
    if (includeHistory && user.role === 'ADMIN') {
      return this.assignmentRepo.findAllByCourseId(courseId);
    }

    return this.assignmentRepo.findActiveByCourseId(courseId);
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
    const courses = result.courses.map((doc) => ((doc.toJSON ? doc.toJSON() : doc) as unknown as ICourse));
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
