import mongoose from 'mongoose';
import { CourseModel } from '../courses/courses.model';
import { UserModel } from '../users/users.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import { ContactInquiryModel } from './public.model';
import { ApiError } from '../../utils/apiError';

export interface PublicCourseFilter {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  deliveryMode?: string;
}

export class PublicService {
  /**
   * Fetch active, publicly accessible courses with filtering and pagination
   */
  public async getPublicCourses(filter: PublicCourseFilter) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(filter.limit) || 12));
    const skip = (page - 1) * limit;

    const query: any = { status: 'ACTIVE' };

    if (filter.search) {
      const escapedSearch = filter.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(escapedSearch, 'i');
      query.$or = [{ title: searchRegex }, { code: searchRegex }, { description: searchRegex }];
    }

    if (filter.category) {
      query.category = filter.category;
    }

    if (filter.deliveryMode) {
      query.deliveryMode = filter.deliveryMode.toUpperCase();
    }

    const [coursesDocs, total] = await Promise.all([
      CourseModel.find(query)
        .select('title code description category duration durationWeeks classDate classTime thumbnailUrl deliveryMode feeLKR status teacherId whatIsIncluded createdAt')
        .populate('teacherId', 'firstName lastName profileImage userCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CourseModel.countDocuments(query),
    ]);

    const courses = coursesDocs.map((c: any) => ({
      ...c,
      id: c._id ? c._id.toString() : undefined,
      assignedTeacher: c.teacherId && typeof c.teacherId === 'object' ? {
        id: c.teacherId._id ? c.teacherId._id.toString() : undefined,
        firstName: c.teacherId.firstName,
        lastName: c.teacherId.lastName,
        profileImage: c.teacherId.profileImage,
        userCode: c.teacherId.userCode,
      } : undefined,
    }));

    return {
      courses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Fetch a single active course by ID with public fields only
   */
  public async getPublicCourseById(courseId: string) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.notFound('Course not found or is currently not active');
    }
    const course: any = await CourseModel.findOne({ _id: courseId, status: 'ACTIVE' })
      .select('title code description category duration durationWeeks classDate classTime thumbnailUrl deliveryMode feeLKR status teacherId whatIsIncluded createdAt')
      .populate('teacherId', 'firstName lastName profileImage userCode')
      .lean();

    if (!course) {
      throw ApiError.notFound('Course not found or is currently not active');
    }

    return {
      ...course,
      id: course._id ? course._id.toString() : undefined,
      assignedTeacher: course.teacherId && typeof course.teacherId === 'object' ? {
        id: course.teacherId._id ? course.teacherId._id.toString() : undefined,
        firstName: course.teacherId.firstName,
        lastName: course.teacherId.lastName,
        profileImage: course.teacherId.profileImage,
        userCode: course.teacherId.userCode,
      } : undefined,
    };
  }

  /**
   * Fetch verified public institute statistics and info
   */
  public async getInstituteInfo() {
    const [activeCoursesCount, activeTeachersCount, activeStudentsCount, branchCodes, centerManagerCount] =
      await Promise.all([
        CourseModel.countDocuments({ status: 'ACTIVE' }),
        UserModel.countDocuments({ role: 'TEACHER', status: 'ACTIVE' }),
        UserModel.countDocuments({ role: 'STUDENT', status: 'ACTIVE' }),
        CenterManagerModel.distinct('branchCode'),
        CenterManagerModel.countDocuments(),
      ]);

    const distinctBranches = branchCodes.filter(
      (code): code is string => typeof code === 'string' && code.trim().length > 0
    ).length;

    return {
      activeCourses: activeCoursesCount,
      activeTeachers: activeTeachersCount,
      activeStudents: activeStudentsCount,
      branchesCount: distinctBranches > 0 ? distinctBranches : centerManagerCount,
      establishedYear: 2021,
      currency: 'LKR',
      billingCycle: '8th - 7th monthly',
    };
  }

  /**
   * Submit and persist a public contact inquiry
   */
  public async submitContactInquiry(data: {
    fullName: string;
    email: string;
    phoneNumber: string;
    subject: string;
    message: string;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const inquiry = await ContactInquiryModel.create({
      fullName: data.fullName,
      email: data.email,
      phoneNumber: data.phoneNumber,
      subject: data.subject,
      message: data.message,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      status: 'NEW',
    });

    return {
      id: inquiry.id || (inquiry as any)._id?.toString(),
      message: 'Thank you for reaching out to EnglishGate Institute! Our admissions counselor will contact you shortly.',
    };
  }
}

export const publicService = new PublicService();
