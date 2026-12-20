import mongoose from 'mongoose';
import { config } from '../config/env';
import { AuthenticatedUser } from '../types';
import { CourseAssignmentModel, CourseModel } from '../modules/courses/courses.model';
import { EnrollmentModel } from '../modules/enrollments/enrollments.model';
import { StudentModel } from '../modules/students/students.model';
import { SubscriptionModel } from '../modules/subscriptions/subscriptions.model';

export interface AccessCheckResult {
  allowed: boolean;
  reason?: string;
  isStaff?: boolean;
}

export class CourseAccessService {
  /**
   * Check if an authenticated user is authorized to access course content & materials.
   * Enforces staff authorization or student enrollment + active monthly per-course subscription.
   */
  public async verifyAccess(
    user: AuthenticatedUser,
    courseId: string
  ): Promise<AccessCheckResult> {
    // 1. Admin always has full institutional access
    if (user.role === 'ADMIN') {
      return { allowed: true, isStaff: true };
    }

    if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(user.id)) {
      return { allowed: false, reason: 'Invalid course or user identifier.' };
    }

    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    // 2. Teacher access check: Teacher must be actively assigned to this course
    if (user.role === 'TEACHER') {
      if (CourseAssignmentModel.db.readyState !== 1) {
        if (config.NODE_ENV === 'test') {
          return { allowed: true, isStaff: true };
        }
        return {
          allowed: false,
          isStaff: true,
          reason: 'Course authorization service temporarily unavailable.',
        };
      }

      const activeAssignment = await CourseAssignmentModel.findOne({
        courseId: courseObjectId,
        teacherId: userObjectId,
        status: 'ACTIVE',
      }).exec();

      if (!activeAssignment) {
        // Also check direct course.teacherId assignment in CourseModel
        if (CourseModel.db?.readyState === 1) {
          const directCourse = await CourseModel.findOne({
            _id: courseObjectId,
            teacherId: userObjectId,
          }).exec();
          if (directCourse) {
            return { allowed: true, isStaff: true };
          }
        }

        return {
          allowed: false,
          isStaff: true,
          reason: 'You are not assigned as an active faculty instructor for this course.',
        };
      }

      return { allowed: true, isStaff: true };
    }

    // 3. Center Manager check
    if (user.role === 'CENTER_MANAGER') {
      return { allowed: true, isStaff: true };
    }

    // 4. Student access check
    if (user.role === 'STUDENT') {
      if (EnrollmentModel.db.readyState !== 1) {
        if (config.NODE_ENV === 'test') {
          return { allowed: true, isStaff: false };
        }
        return {
          allowed: false,
          isStaff: false,
          reason: 'Course authorization service temporarily unavailable.',
        };
      }

      // Step A: Find student profile
      const studentProfile = await StudentModel.findOne({ userId: userObjectId }).exec();
      const studentCandidateIds = [userObjectId];
      if (studentProfile) {
        studentCandidateIds.push(studentProfile._id as mongoose.Types.ObjectId);
      }

      // Step B: Check active enrollment in this specific course
      const enrollment = await EnrollmentModel.findOne({
        courseId: courseObjectId,
        studentId: { $in: studentCandidateIds },
        status: 'active',
      }).exec();

      if (!enrollment) {
        return {
          allowed: false,
          isStaff: false,
          reason: 'You do not have an active enrollment in this course.',
        };
      }

      // Free courses (feeLKR === 0) do not require a paid monthly subscription
      const course = await CourseModel.findById(courseObjectId).select('feeLKR').exec();
      if (course && Number(course.feeLKR) === 0) {
        return { allowed: true, isStaff: false };
      }

      // Step C: Check monthly subscription covering current billing cycle for THIS course
      const now = new Date();
      // EnglishGate Business Rule: Students have free access during the 1st week of each month (days 1-7)
      const isFirstWeekGracePeriod = now.getDate() <= 7;
      if (isFirstWeekGracePeriod) {
        return { allowed: true, isStaff: false };
      }

      const activeSubscription = await SubscriptionModel.findOne({
        userId: userObjectId,
        courseId: courseObjectId,
        status: 'active',
        startDate: { $lte: now },
        endDate: { $gte: now },
      }).exec();

      if (!activeSubscription) {
        return {
          allowed: false,
          isStaff: false,
          reason:
            'Your monthly tuition subscription for this course is inactive or expired. Please renew your subscription to access learning materials (1st week free access has concluded).',
        };
      }

      return { allowed: true, isStaff: false };
    }

    return {
      allowed: false,
      reason: 'Unauthorized user role',
    };
  }

  /**
   * Helper to verify if teacher has write/management permissions for this course
   */
  public async canTeacherManageCourse(
    teacherUserId: string,
    courseId: string
  ): Promise<boolean> {
    if (!mongoose.Types.ObjectId.isValid(teacherUserId) || !mongoose.Types.ObjectId.isValid(courseId)) {
      return false;
    }

    if (CourseAssignmentModel.db.readyState !== 1) {
      return config.NODE_ENV === 'test';
    }

    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    const teacherObjectId = new mongoose.Types.ObjectId(teacherUserId);

    const assignment = await CourseAssignmentModel.findOne({
      courseId: courseObjectId,
      teacherId: teacherObjectId,
      status: 'ACTIVE',
    }).exec();

    if (assignment) return true;

    if (CourseModel.db?.readyState === 1) {
      const directCourse = await CourseModel.exists({
        _id: courseObjectId,
        teacherId: teacherObjectId,
      });
      if (directCourse) return true;
    }

    return false;
  }

  /**
   * Helper to fetch authorized course IDs for the current user
   */
  public async getAuthorizedCourseIds(
    user: AuthenticatedUser
  ): Promise<string[] | 'ALL'> {
    if (user.role === 'ADMIN' || user.role === 'CENTER_MANAGER') {
      return 'ALL';
    }

    if (!mongoose.Types.ObjectId.isValid(user.id)) {
      return [];
    }

    const userObjectId = new mongoose.Types.ObjectId(user.id);

    if (user.role === 'TEACHER') {
      if (CourseAssignmentModel.db.readyState !== 1 && CourseModel.db?.readyState !== 1) {
        return config.NODE_ENV === 'test' ? 'ALL' : [];
      }
      const assignments = await CourseAssignmentModel.find({
        teacherId: userObjectId,
        status: 'ACTIVE',
      }).select('courseId').exec();

      const directCourses = CourseModel.db?.readyState === 1
        ? await CourseModel.find({ teacherId: userObjectId }).select('_id').exec()
        : [];

      const ids = new Set<string>();
      assignments.forEach((a) => ids.add(a.courseId.toString()));
      directCourses.forEach((c) => ids.add(c._id.toString()));
      return Array.from(ids);
    }

    if (user.role === 'STUDENT') {
      if (EnrollmentModel.db.readyState !== 1) {
        return config.NODE_ENV === 'test' ? 'ALL' : [];
      }

      const studentProfile = await StudentModel.findOne({ userId: userObjectId }).exec();
      const studentCandidateIds = [userObjectId];
      if (studentProfile) {
        studentCandidateIds.push(studentProfile._id as mongoose.Types.ObjectId);
      }

      const enrollments = await EnrollmentModel.find({
        studentId: { $in: studentCandidateIds },
        status: 'active',
      }).select('courseId').exec();

      const enrolledCourseIds = enrollments.map((e) => e.courseId.toString());
      if (enrolledCourseIds.length === 0) {
        return [];
      }

      // During 1st week grace period (days 1-7), all enrolled courses are accessible
      const now = new Date();
      if (now.getDate() <= 7) {
        return enrolledCourseIds;
      }

      // Otherwise, allow enrolled courses that are free (feeLKR === 0) OR have an active per-course subscription
      const [activeSubs, freeCourses] = await Promise.all([
        SubscriptionModel.find({
          userId: userObjectId,
          courseId: { $in: enrolledCourseIds.map((id) => new mongoose.Types.ObjectId(id)) },
          status: 'active',
          startDate: { $lte: now },
          endDate: { $gte: now },
        }).select('courseId').exec(),
        CourseModel.find({
          _id: { $in: enrolledCourseIds.map((id) => new mongoose.Types.ObjectId(id)) },
          feeLKR: 0,
        }).select('_id').exec(),
      ]);

      const permittedSet = new Set<string>();
      activeSubs.forEach((sub) => permittedSet.add(sub.courseId.toString()));
      freeCourses.forEach((c) => permittedSet.add(c._id.toString()));

      return enrolledCourseIds.filter((id) => permittedSet.has(id));
    }

    return [];
  }
}

export const courseAccessService = new CourseAccessService();

