import { Types } from 'mongoose';
import { teacherRepository } from './teachers.repository';
import { CreateTeacherDto } from './teachers.types';
import { UserModel } from '../users/users.model';
import { CourseModel } from '../courses/courses.model';
import { courseAssignmentRepository } from '../courses/courses.repository';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class TeacherService {
  private teacherRepo = teacherRepository;

  /**
   * Get all registered teachers (Admin only).
   * Supports optional search across firstName, lastName, email, userCode.
   */
  public async getAllTeachers(search?: string) {
    if (UserModel.db?.readyState !== 1) {
      return [];
    }

    const query: any = { role: 'TEACHER' };

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { userCode: searchRegex },
        { phoneNumber: searchRegex },
      ];
    }

    const teachers = await UserModel.find(query)
      .select('firstName lastName email phoneNumber userCode status profileImage gender address createdAt')
      .sort({ firstName: 1, lastName: 1 })
      .lean()
      .exec();

    // Map each teacher with their active assignment count
    const enrichedTeachers = await Promise.all(
      teachers.map(async (t) => {
        const id = (t as any)._id?.toString() || (t as any).id;
        const activeAssignments = await courseAssignmentRepository.count({
          teacherId: (t as any)._id,
          status: 'ACTIVE',
        } as any);
        return {
          id,
          userCode: t.userCode,
          firstName: t.firstName,
          lastName: t.lastName,
          email: t.email,
          phoneNumber: t.phoneNumber,
          status: t.status,
          profileImage: t.profileImage,
          activeAssignmentsCount: activeAssignments,
          createdAt: t.createdAt,
        };
      })
    );

    return enrichedTeachers;
  }

  public async getTeacherById(id: string) {
    const teacher = await this.teacherRepo.findById(id);
    if (!teacher) {
      throw ApiError.notFound('Teacher profile not found');
    }
    return teacher;
  }

  public async createTeacher(dto: CreateTeacherDto) {
    const existing = await this.teacherRepo.findByTeacherIdNumber(dto.teacherIdNumber);
    if (existing) {
      throw ApiError.conflict('Teacher with this ID number already exists');
    }
    return this.teacherRepo.create(dto as unknown as Parameters<typeof this.teacherRepo.create>[0]);
  }

  /**
   * Get courses assigned to a teacher.
   */
  public async getTeacherAssignedCourses(teacherId: string, user: AuthenticatedUser) {
    // Teachers can only view their own courses; Admins can view any teacher's courses
    if (user.role === 'TEACHER' && user.id !== teacherId) {
      throw ApiError.forbidden('Teachers can only view their own course assignments');
    }

    const assignments = await courseAssignmentRepository.findActiveCoursesByTeacherId(teacherId);
    const assignedCoursesList = assignments
      .filter((a) => a.courseId)
      .map((a) => {
        const c = (a.courseId as any).toJSON ? (a.courseId as any).toJSON() : a.courseId;
        return {
          ...c,
          assignedAt: a.assignedAt,
          assignmentId: a.id,
        };
      });

    // Also fetch courses where course.teacherId directly matches teacher
    let directCoursesList: any[] = [];
    if (CourseModel.db?.readyState === 1 && Types.ObjectId.isValid(teacherId)) {
      const directDocs = await CourseModel.find({
        teacherId: new Types.ObjectId(teacherId),
      })
        .populate('createdBy', 'firstName lastName userCode')
        .exec();

      directCoursesList = directDocs.map((doc) => {
        const c = (doc.toJSON ? doc.toJSON() : doc) as any;
        return {
          ...c,
          assignedAt: doc.createdAt,
        };
      });
    }

    // Merge unique by course id
    const courseMap = new Map<string, any>();
    for (const c of directCoursesList) {
      const id = c.id || c._id?.toString();
      if (id) courseMap.set(id.toString(), c);
    }
    for (const c of assignedCoursesList) {
      const id = c.id || c._id?.toString();
      if (id) courseMap.set(id.toString(), c);
    }

    return Array.from(courseMap.values());
  }
}

export const teacherService = new TeacherService();
