import { CourseModel } from '../courses/courses.model';
import { UserModel } from '../users/users.model';
import { ContactInquiryModel } from './public.model';
import { ApiError } from '../../utils/apiError';

export interface PublicCourseFilter {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  level?: string;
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
      const searchRegex = new RegExp(filter.search.trim(), 'i');
      query.$or = [{ title: searchRegex }, { code: searchRegex }, { description: searchRegex }];
    }

    if (filter.category) {
      query.category = filter.category;
    }

    if (filter.level) {
      query.level = filter.level.toUpperCase();
    }

    if (filter.deliveryMode) {
      query.deliveryMode = filter.deliveryMode.toUpperCase();
    }

    const [coursesDocs, total] = await Promise.all([
      CourseModel.find(query)
        .select('title code description category thumbnailUrl duration durationWeeks level deliveryMode feeLKR status createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CourseModel.countDocuments(query),
    ]);

    const courses = coursesDocs.map((c: any) => ({
      ...c,
      id: c._id ? c._id.toString() : undefined,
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
    const course = await CourseModel.findOne({ _id: courseId, status: 'ACTIVE' })
      .select('title code description category thumbnailUrl duration durationWeeks level deliveryMode feeLKR status createdAt')
      .lean();

    if (!course) {
      throw ApiError.notFound('Course not found or is currently not active');
    }

    return {
      ...course,
      id: (course as any)._id ? (course as any)._id.toString() : undefined,
    };
  }

  /**
   * Fetch verified public institute statistics and info
   */
  public async getInstituteInfo() {
    const [activeCoursesCount, activeTeachersCount] = await Promise.all([
      CourseModel.countDocuments({ status: 'ACTIVE' }),
      UserModel.countDocuments({ role: 'TEACHER', status: 'ACTIVE' }),
    ]);

    return {
      activeCourses: activeCoursesCount,
      activeTeachers: activeTeachersCount,
      branchesCount: 3,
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
