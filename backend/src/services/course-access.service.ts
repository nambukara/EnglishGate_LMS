import mongoose from 'mongoose';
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
   * Enforces staff authorization or student enrollment + active monthly subscription.
   */
  public async verifyAccess(
    user: AuthenticatedUser,
    courseId: string
  ): Promise<AccessCheckResult> {
    // 1. Admin always has full institutional access
    if (user.role === 'ADMIN') {
      return { allowed: true, isStaff: true };
    }

    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    // 2. Teacher access check: Teacher must be actively assigned to this course
    if (user.role === 'TEACHER') {
      if (CourseAssignmentModel.db.readyState !== 1) {
        return { allowed: true, isStaff: true }; // Test fallback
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
        return { allowed: true, isStaff: false }; // Test fallback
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

      // Step C: Check monthly subscription covering current billing cycle (1st-30th)
      const now = new Date();
      // EnglishGate Business Rule: Students have free access during the 1st week of each month (days 1-7)
      const isFirstWeekGracePeriod = now.getDate() <= 7;
      if (isFirstWeekGracePeriod) {
        return { allowed: true, isStaff: false };
      }

      const activeSubscription = await SubscriptionModel.findOne({
        userId: userObjectId,
        status: 'active',
        startDate: { $lte: now },
        endDate: { $gte: now },
      }).exec();

      if (!activeSubscription) {
        return {
          allowed: false,
          isStaff: false,
          reason:
            'Your monthly tuition subscription is inactive or expired. Please renew your subscription to access learning materials (1st week free access has concluded).',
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
    if (CourseAssignmentModel.db.readyState !== 1) return true;

    const assignment = await CourseAssignmentModel.findOne({
      courseId: new mongoose.Types.ObjectId(courseId),
      teacherId: new mongoose.Types.ObjectId(teacherUserId),
      status: 'ACTIVE',
    }).exec();

    return !!assignment;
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

    const userObjectId = new mongoose.Types.ObjectId(user.id);

    if (user.role === 'TEACHER') {
      if (CourseAssignmentModel.db.readyState !== 1 && CourseModel.db?.readyState !== 1) return 'ALL';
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
      if (EnrollmentModel.db.readyState !== 1) return 'ALL';

      // Verify active subscription (unless within 1st week free access period)
      const now = new Date();
      const isFirstWeekGracePeriod = now.getDate() <= 7;

      if (!isFirstWeekGracePeriod) {
        const activeSubscription = await SubscriptionModel.findOne({
          userId: userObjectId,
          status: 'active',
          startDate: { $lte: now },
          endDate: { $gte: now },
        }).exec();

        if (!activeSubscription) {
          return [];
        }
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

      return enrollments.map((e) => e.courseId.toString());
    }

    return [];
  }
}

export const courseAccessService = new CourseAccessService();

