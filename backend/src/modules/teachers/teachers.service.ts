import { Types } from 'mongoose';
import { teacherRepository } from './teachers.repository';
import {
  CreateTeacherDto,
  UpdateTeacherProfileInput,
  PublicTeacherSummary,
} from './teachers.types';
import { TeacherModel, ITeacherDocument } from './teachers.model';
import { UserModel } from '../users/users.model';
import { CourseModel } from '../courses/courses.model';
import { CourseAssignmentModel } from '../courses/courses.model';
import { courseAssignmentRepository } from '../courses/courses.repository';
import { ApiError } from '../../utils/apiError';
import { escapeRegex } from '../../utils/regex';
import { AuthenticatedUser } from '../../types';

export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class TeacherService {
  private teacherRepo = teacherRepository;

  /**
   * Helper to ensure unique profile slug across all teachers
   */
  public async ensureUniqueSlug(baseSlug: string, currentTeacherId?: string): Promise<string> {
    const cleanBase = generateSlug(baseSlug) || 'teacher';
    let candidate = cleanBase;
    let suffix = 1;

    while (true) {
      const existing = await TeacherModel.findOne({ slug: candidate }).exec();
      if (!existing) {
        return candidate;
      }
      const existingId = existing._id?.toString() || existing.id;
      if (currentTeacherId && existingId === currentTeacherId.toString()) {
        return candidate;
      }
      suffix += 1;
      candidate = `${cleanBase}-${suffix}`;
    }
  }

  /**
   * Helper to resolve teacher document and user document from various identifiers
   * (teacher._id, teacher.userId, user._id, or user.userCode)
   */
  public async resolveTeacherAndUser(identifier: string): Promise<{ teacher: ITeacherDocument; user: any }> {
    if (!identifier || !identifier.trim()) {
      throw ApiError.badRequest('Teacher identifier is required');
    }

    const cleanId = identifier.trim();
    let teacherDoc: ITeacherDocument | null = null;
    let userDoc: any = null;

    if (Types.ObjectId.isValid(cleanId)) {
      const objId = new Types.ObjectId(cleanId);
      // Check if identifier is Teacher._id
      teacherDoc = await TeacherModel.findById(objId).exec();
      if (teacherDoc) {
        userDoc = await UserModel.findById(teacherDoc.userId).exec();
      } else {
        // Check if identifier is User._id
        userDoc = await UserModel.findById(objId).exec();
        if (userDoc && userDoc.role === 'TEACHER') {
          teacherDoc = await TeacherModel.findOne({ userId: userDoc._id }).exec();
        }
      }
    }

    // Check by userCode or teacherIdNumber
    if (!userDoc) {
      userDoc = await UserModel.findOne({
        userCode: cleanId.toUpperCase(),
        role: 'TEACHER',
      }).exec();
      if (userDoc) {
        teacherDoc = await TeacherModel.findOne({ userId: userDoc._id }).exec();
      }
    }

    if (!userDoc) {
      // Check by slug
      teacherDoc = await TeacherModel.findOne({ slug: cleanId.toLowerCase() }).exec();
      if (teacherDoc) {
        userDoc = await UserModel.findById(teacherDoc.userId).exec();
      }
    }

    if (!userDoc || userDoc.role !== 'TEACHER') {
      throw ApiError.notFound(`Teacher account not found for identifier "${identifier}"`);
    }

    // Auto-create teacher profile record if missing (only for verified TEACHER accounts)
    if (!teacherDoc) {
      const defaultSlug = await this.ensureUniqueSlug(
        `${userDoc.firstName || 'teacher'}-${userDoc.lastName || ''}`
      );
      teacherDoc = await TeacherModel.create({
        userId: userDoc._id,
        teacherIdNumber: userDoc.userCode || `TCH-${Date.now().toString().slice(-4)}`,
        specialization: [],
        slug: defaultSlug,
        isPublic: false,
        isFeatured: false,
      });
    }

    return { teacher: teacherDoc, user: userDoc };
  }

  /**
   * Count active assigned courses for a given teacher's userId
   */
  public async countTeacherActiveCourses(userId: Types.ObjectId | string): Promise<number> {
    const userObjectId = new Types.ObjectId(userId.toString());

    // 1. Direct course.teacherId assignments
    const directCourseIds = await CourseModel.find({
      teacherId: userObjectId,
      status: 'ACTIVE',
      isActive: true,
    })
      .distinct('_id')
      .exec();

    // 2. Active assignments in CourseAssignmentModel
    const assignedCourseIds = await CourseAssignmentModel.find({
      teacherId: userObjectId,
      status: 'ACTIVE',
    })
      .distinct('courseId')
      .exec();

    // 3. Check which assignedCourseIds are ACTIVE courses
    const activeAssignedIds = await CourseModel.find({
      _id: { $in: assignedCourseIds },
      status: 'ACTIVE',
      isActive: true,
    })
      .distinct('_id')
      .exec();

    const uniqueIds = new Set([
      ...directCourseIds.map((id) => id.toString()),
      ...activeAssignedIds.map((id) => id.toString()),
    ]);

    return uniqueIds.size;
  }

  /**
   * Format teacher document into safe public summary DTO
   */
  public formatPublicTeacher(teacherDoc: ITeacherDocument, userDoc: any, coursesCount = 0): PublicTeacherSummary {
    const fullName = `${userDoc.firstName || ''} ${userDoc.lastName || ''}`.trim() || 'Faculty Teacher';
    const slug =
      teacherDoc.slug ||
      generateSlug(`${userDoc.firstName || 'teacher'}-${userDoc.lastName || ''}`) ||
      teacherDoc._id?.toString() ||
      teacherDoc.id;

    const profileImage =
      teacherDoc.profileImage ||
      userDoc.profileImage ||
      '';

    return {
      id: teacherDoc._id ? teacherDoc._id.toString() : teacherDoc.id,
      userId: userDoc._id ? userDoc._id.toString() : userDoc.id,
      userCode: userDoc.userCode,
      slug,
      name: fullName,
      firstName: userDoc.firstName || '',
      lastName: userDoc.lastName || '',
      specialization: teacherDoc.specialization || [],
      bio: teacherDoc.bio || '',
      qualifications: teacherDoc.qualifications || [],
      experienceYears: teacherDoc.experienceYears || 0,
      profileImage,
      phoneNumber: teacherDoc.showContactNumber
        ? teacherDoc.publicContactNumber || userDoc.phoneNumber
        : undefined,
      showContactNumber: !!teacherDoc.showContactNumber,
      socialLinks: teacherDoc.socialLinks || {},
      isFeatured: !!teacherDoc.isFeatured,
      activeCoursesCount: coursesCount,
    };
  }

  // =========================================================================
  // PUBLIC ENDPOINTS SERVICE METHODS
  // =========================================================================

  /**
   * Fetch active, publicly accessible teachers with search, specialization filters and pagination
   */
  public async getPublicTeachers(params: {
    page?: number | string;
    limit?: number | string;
    search?: string;
    specialization?: string;
    featured?: boolean | string;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(params.limit) || 12));
    const skip = (page - 1) * limit;

    const teacherQuery: any = { isPublic: true };

    if (params.featured === true || params.featured === 'true') {
      teacherQuery.isFeatured = true;
    }

    if (params.specialization && params.specialization.trim() && params.specialization !== 'ALL') {
      teacherQuery.specialization = {
        $in: [new RegExp(escapeRegex(params.specialization.trim().slice(0, 100)), 'i')],
      };
    }

    // Populate user to filter only active teacher accounts
    const allMatchingTeachers = await TeacherModel.find(teacherQuery)
      .populate('userId', 'firstName lastName email phoneNumber userCode status profileImage')
      .sort({ isFeatured: -1, createdAt: -1 })
      .exec();

    // Filter by active user status and search keyword
    const searchFilter = params.search ? params.search.trim().toLowerCase() : null;

    const filtered = allMatchingTeachers.filter((t) => {
      const u = t.userId as any;
      if (!u || u.status !== 'ACTIVE') return false;

      if (searchFilter) {
        const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
        const bio = (t.bio || '').toLowerCase();
        const specs = (t.specialization || []).join(' ').toLowerCase();
        const matchesSearch =
          name.includes(searchFilter) ||
          bio.includes(searchFilter) ||
          specs.includes(searchFilter);
        if (!matchesSearch) return false;
      }

      return true;
    });

    const total = filtered.length;
    const paginatedDocs = filtered.slice(skip, skip + limit);

    // Enrich with active courses count
    const enrichedTeachers = await Promise.all(
      paginatedDocs.map(async (t) => {
        const u = t.userId as any;
        const count = await this.countTeacherActiveCourses(u._id || u.id);
        return this.formatPublicTeacher(t, u, count);
      })
    );

    return {
      teachers: enrichedTeachers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Fetch featured active teachers for landing page (up to limit, backfilling with active public teachers)
   */
  public async getFeaturedPublicTeachers(limit = 3): Promise<PublicTeacherSummary[]> {
    const safeLimit = Math.max(1, Math.min(20, Number.isFinite(Number(limit)) ? Math.floor(Number(limit)) : 3));
    const featuredDocs = await TeacherModel.find({ isPublic: true, isFeatured: true })
      .populate('userId', 'firstName lastName phoneNumber userCode status profileImage')
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .exec();

    let validDocs = featuredDocs.filter((t) => {
      const u = t.userId as any;
      return u && u.status === 'ACTIVE';
    });

    // If fewer than requested, backfill with other active public teachers
    if (validDocs.length < safeLimit) {
      const existingIds = validDocs.map((d) => d._id);
      const backfill = await TeacherModel.find({
        isPublic: true,
        _id: { $nin: existingIds },
      })
        .populate('userId', 'firstName lastName phoneNumber userCode status profileImage')
        .sort({ createdAt: -1 })
        .limit(safeLimit - validDocs.length)
        .exec();

      const validBackfill = backfill.filter((t) => {
        const u = t.userId as any;
        return u && u.status === 'ACTIVE';
      });

      validDocs = [...validDocs, ...validBackfill];
    }

    return Promise.all(
      validDocs.map(async (t) => {
        const u = t.userId as any;
        const count = await this.countTeacherActiveCourses(u._id || u.id);
        return this.formatPublicTeacher(t, u, count);
      })
    );
  }

  /**
   * Fetch a single teacher public profile by slug or ID (strictly read-only, no DB writes)
   */
  public async getPublicTeacherBySlug(slugOrId: string) {
    const cleanId = (slugOrId || '').trim();
    if (!cleanId) {
      throw ApiError.notFound('Teacher profile not found');
    }

    let teacher: ITeacherDocument | null = await TeacherModel.findOne({
      slug: cleanId.toLowerCase(),
      isPublic: true,
    }).exec();

    if (!teacher && Types.ObjectId.isValid(cleanId)) {
      const objId = new Types.ObjectId(cleanId);
      teacher = await TeacherModel.findOne({
        $or: [{ _id: objId }, { userId: objId }],
        isPublic: true,
      }).exec();
    }

    if (!teacher) {
      throw ApiError.notFound('Teacher profile not found');
    }

    const user = await UserModel.findOne({
      _id: teacher.userId,
      role: 'TEACHER',
      status: 'ACTIVE',
    })
      .select('firstName lastName phoneNumber userCode status profileImage')
      .exec();

    if (!user) {
      throw ApiError.notFound('Teacher profile not found');
    }

    const userObjectId = new Types.ObjectId(user._id || user.id);

    // Retrieve Active Courses assigned to this teacher
    // 1. Course.teacherId
    const directCourses = await CourseModel.find({
      teacherId: userObjectId,
      status: 'ACTIVE',
      isActive: true,
    })
      .select('title code description category thumbnailUrl duration durationWeeks deliveryMode feeLKR status createdAt')
      .lean()
      .exec();

    // 2. CourseAssignmentModel
    const activeAssignments = await CourseAssignmentModel.find({
      teacherId: userObjectId,
      status: 'ACTIVE',
    })
      .distinct('courseId')
      .exec();

    const assignedCourses = await CourseModel.find({
      _id: { $in: activeAssignments },
      status: 'ACTIVE',
      isActive: true,
    })
      .select('title code description category thumbnailUrl duration durationWeeks deliveryMode feeLKR status createdAt')
      .lean()
      .exec();

    // Merge unique courses
    const courseMap = new Map<string, any>();
    for (const c of [...directCourses, ...assignedCourses]) {
      const cId = c._id ? c._id.toString() : c.id;
      if (cId && !courseMap.has(cId)) {
        courseMap.set(cId, {
          id: cId,
          title: c.title,
          code: c.code,
          description: c.description,
          category: c.category || 'General English',
          thumbnailUrl: c.thumbnailUrl || '',
          duration: c.duration || (c.durationWeeks ? `${c.durationWeeks} Weeks` : 'Flexible'),
          deliveryMode: c.deliveryMode || 'PHYSICAL',
          feeLKR: c.feeLKR || 0,
        });
      }
    }

    const activeCoursesList = Array.from(courseMap.values());

    // Fetch related teachers sharing same specialization (excluding current teacher)
    let relatedTeachers: PublicTeacherSummary[] = [];
    if (teacher.specialization && teacher.specialization.length > 0) {
      const relatedDocs = await TeacherModel.find({
        isPublic: true,
        _id: { $ne: teacher._id },
        specialization: { $in: teacher.specialization },
      })
        .populate('userId', 'firstName lastName email phoneNumber userCode status profileImage')
        .limit(3)
        .exec();

      const validRelated = relatedDocs.filter((t) => {
        const u = t.userId as any;
        return u && u.status === 'ACTIVE';
      });

      relatedTeachers = await Promise.all(
        validRelated.map(async (t) => {
          const u = t.userId as any;
          const count = await this.countTeacherActiveCourses(u._id || u.id);
          return this.formatPublicTeacher(t, u, count);
        })
      );
    }

    const publicProfile = this.formatPublicTeacher(teacher, user, activeCoursesList.length);

    return {
      teacher: publicProfile,
      courses: activeCoursesList,
      relatedTeachers,
    };
  }

  // =========================================================================
  // ADMIN PROFILE MANAGEMENT METHODS
  // =========================================================================

  /**
   * Admin: Get all teachers with profile details, public status and course counts
   */
  public async getAdminTeacherProfiles(params: {
    search?: string;
    isPublic?: boolean | string;
    isFeatured?: boolean | string;
  }) {
    const userQuery: any = { role: 'TEACHER' };
    if (params.search && params.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(params.search.trim().slice(0, 100)), 'i');
      userQuery.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { userCode: searchRegex },
        { phoneNumber: searchRegex },
      ];
    }

    const teacherUsers = await UserModel.find(userQuery)
      .select('firstName lastName email phoneNumber userCode status profileImage createdAt')
      .sort({ firstName: 1, lastName: 1 })
      .lean()
      .exec();

    const teacherUserIds = teacherUsers.map((u) => u._id);
    const teacherProfiles = await TeacherModel.find({
      userId: { $in: teacherUserIds },
    }).exec();

    const profileMap = new Map<string, ITeacherDocument>(
      teacherProfiles.map((p) => [p.userId.toString(), p])
    );

    const enriched = await Promise.all(
      teacherUsers.map(async (u) => {
        const uId = u._id.toString();
        let p = profileMap.get(uId);

        if (!p) {
          const slug = await this.ensureUniqueSlug(`${u.firstName || 'teacher'}-${u.lastName || ''}`);
          p = await TeacherModel.create({
            userId: u._id,
            teacherIdNumber: u.userCode || `TCH-${Date.now().toString().slice(-4)}`,
            specialization: [],
            slug,
            isPublic: false,
            isFeatured: false,
          });
        }

        const activeCourses = await this.countTeacherActiveCourses(u._id);

        return {
          id: p._id ? p._id.toString() : p.id,
          userId: uId,
          userCode: u.userCode,
          firstName: u.firstName,
          lastName: u.lastName,
          fullName: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
          email: u.email,
          phoneNumber: u.phoneNumber,
          status: u.status,
          profileImage: p.profileImage || u.profileImage || '',
          specialization: p.specialization || [],
          bio: p.bio || '',
          qualifications: p.qualifications || [],
          experienceYears: p.experienceYears || 0,
          isPublic: !!p.isPublic,
          isFeatured: !!p.isFeatured,
          slug: p.slug,
          showContactNumber: !!p.showContactNumber,
          publicContactNumber: p.publicContactNumber || '',
          socialLinks: p.socialLinks || {},
          activeCoursesCount: activeCourses,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        };
      })
    );

    // Apply isPublic or isFeatured filters if passed
    let filtered = enriched;
    if (params.isPublic !== undefined && params.isPublic !== '') {
      const pubBool = params.isPublic === true || params.isPublic === 'true';
      filtered = filtered.filter((t) => t.isPublic === pubBool);
    }
    if (params.isFeatured !== undefined && params.isFeatured !== '') {
      const featBool = params.isFeatured === true || params.isFeatured === 'true';
      filtered = filtered.filter((t) => t.isFeatured === featBool);
    }

    return filtered;
  }

  /**
   * Admin: Get single teacher profile by identifier
   */
  public async getTeacherProfileForAdmin(identifier: string) {
    const { teacher, user } = await this.resolveTeacherAndUser(identifier);
    const activeCourses = await this.countTeacherActiveCourses(user._id);

    return {
      id: teacher._id ? teacher._id.toString() : teacher.id,
      userId: user._id.toString(),
      userCode: user.userCode,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      email: user.email,
      phoneNumber: user.phoneNumber,
      status: user.status,
      profileImage: teacher.profileImage || user.profileImage || '',
      specialization: teacher.specialization || [],
      bio: teacher.bio || '',
      qualifications: teacher.qualifications || [],
      experienceYears: teacher.experienceYears || 0,
      isPublic: !!teacher.isPublic,
      isFeatured: !!teacher.isFeatured,
      slug: teacher.slug,
      showContactNumber: !!teacher.showContactNumber,
      publicContactNumber: teacher.publicContactNumber || '',
      socialLinks: teacher.socialLinks || {},
      activeCoursesCount: activeCourses,
      createdAt: teacher.createdAt,
      updatedAt: teacher.updatedAt,
    };
  }

  /**
   * Admin: Update or create teacher public profile
   */
  public async updateTeacherProfile(identifier: string, input: UpdateTeacherProfileInput) {
    const { teacher, user } = await this.resolveTeacherAndUser(identifier);

    // Handle slug uniqueness
    let finalSlug = teacher.slug;
    if (input.slug !== undefined) {
      if (input.slug.trim()) {
        finalSlug = await this.ensureUniqueSlug(input.slug.trim(), teacher._id.toString());
      } else {
        finalSlug = await this.ensureUniqueSlug(
          `${user.firstName || 'teacher'}-${user.lastName || ''}`,
          teacher._id.toString()
        );
      }
    } else if (!finalSlug) {
      finalSlug = await this.ensureUniqueSlug(
        `${user.firstName || 'teacher'}-${user.lastName || ''}`,
        teacher._id.toString()
      );
    }

    const updates: Partial<ITeacherDocument> = {
      slug: finalSlug,
    };

    if (input.isPublic !== undefined) updates.isPublic = input.isPublic;
    if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured;
    if (input.bio !== undefined) updates.bio = input.bio.trim();
    if (input.specialization !== undefined) updates.specialization = input.specialization;
    if (input.qualifications !== undefined) updates.qualifications = input.qualifications;
    if (input.experienceYears !== undefined) updates.experienceYears = input.experienceYears;
    if (input.showContactNumber !== undefined) updates.showContactNumber = input.showContactNumber;
    if (input.publicContactNumber !== undefined) updates.publicContactNumber = input.publicContactNumber.trim();
    if (input.socialLinks !== undefined) updates.socialLinks = input.socialLinks;

    if (input.profileImage !== undefined) {
      updates.profileImage = input.profileImage;
      // Also synchronize with User model so the image reflects everywhere in LMS
      await UserModel.findByIdAndUpdate(user._id, { profileImage: input.profileImage }).exec();
    }

    const updated = await TeacherModel.findByIdAndUpdate(
      teacher._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).exec();

    if (!updated) {
      throw ApiError.internal('Failed to update teacher profile');
    }

    return this.getTeacherProfileForAdmin(updated._id.toString());
  }

  /**
   * Admin: Fast toggle profile visibility
   */
  public async toggleTeacherVisibility(identifier: string, isPublic: boolean) {
    const { teacher } = await this.resolveTeacherAndUser(identifier);
    teacher.isPublic = isPublic;
    await teacher.save();
    return { id: teacher.id, isPublic: teacher.isPublic };
  }

  /**
   * Admin: Fast toggle featured status
   */
  public async toggleTeacherFeatured(identifier: string, isFeatured: boolean) {
    const { teacher } = await this.resolveTeacherAndUser(identifier);
    teacher.isFeatured = isFeatured;
    await teacher.save();
    return { id: teacher.id, isFeatured: teacher.isFeatured };
  }

  /**
   * Admin: Remove profile image
   */
  public async removeTeacherProfileImage(identifier: string) {
    const { teacher, user } = await this.resolveTeacherAndUser(identifier);
    teacher.profileImage = '';
    await teacher.save();
    await UserModel.findByIdAndUpdate(user._id, { profileImage: '' }).exec();
    return { id: teacher.id, profileImage: '' };
  }

  // =========================================================================
  // EXISTING METHODS (BACKWARD COMPATIBLE)
  // =========================================================================

  public async getAllTeachers(search?: string) {
    const query: any = { role: 'TEACHER' };

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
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

  public async getTeacherById(id: string, actor?: AuthenticatedUser) {
    const teacher = await this.teacherRepo.findById(id);
    if (!teacher) {
      throw ApiError.notFound('Teacher profile not found');
    }
    if (actor?.role === 'TEACHER' && teacher.userId.toString() !== actor.id) {
      throw ApiError.forbidden('You can only access your own teacher profile');
    }
    if (actor && actor.role !== 'ADMIN') {
      const obj = (teacher.toJSON ? teacher.toJSON() : { ...teacher }) as any;
      delete obj.hourlyRateLKR;
      return obj;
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

  public async getTeacherAssignedCourses(teacherId: string, user: AuthenticatedUser) {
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
