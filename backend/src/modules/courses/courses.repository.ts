import { FilterQuery, Types } from 'mongoose';
import { BaseRepository } from '../common/base.repository';
import { escapeRegex } from '../../utils/regex';
import { UserModel } from '../users/users.model';
import {
  ICourseDocument,
  CourseModel,
  ICourseAssignmentDocument,
  CourseAssignmentModel,
  CourseStatus,
} from './courses.model';
import { CourseQueryFilters, CourseStats } from './courses.types';

export class CourseRepository extends BaseRepository<ICourseDocument> {
  constructor() {
    super(CourseModel);
  }

  public async findByCode(code: string): Promise<ICourseDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.findOne({ code: code.toUpperCase().trim() });
  }

  public async findActive(): Promise<ICourseDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.find({ status: 'ACTIVE' });
  }

  public override async findById(id: string): Promise<ICourseDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model
      .findById(id)
      .populate('teacherId', 'firstName lastName email userCode profileImage')
      .populate('createdBy', 'firstName lastName email userCode')
      .exec();
  }

  public async findWithPagination(
    filters: CourseQueryFilters,
    allowedStatuses?: CourseStatus[]
  ): Promise<{
    courses: ICourseDocument[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(filters.limit) || 10));
    const skip = (page - 1) * limit;

    if (this.model.db.readyState !== 1) {
      return { courses: [], total: 0, page, limit, totalPages: 0 };
    }

    const mongoFilter: FilterQuery<ICourseDocument> = {};

    // Role-enforced allowed statuses
    if (allowedStatuses && allowedStatuses.length > 0) {
      if (filters.status && allowedStatuses.includes(filters.status)) {
        mongoFilter.status = filters.status;
      } else {
        mongoFilter.status = { $in: allowedStatuses };
      }
    } else if (filters.status) {
      mongoFilter.status = filters.status;
    }

    // Delivery mode filter
    if (filters.deliveryMode) {
      mongoFilter.deliveryMode = filters.deliveryMode.toUpperCase();
    }

    // Category filter (legacy support)
    if (filters.category) {
      mongoFilter.category = { $regex: new RegExp(`^${escapeRegex(filters.category.trim())}$`, 'i') };
    }

    // Search filter across title, code, and description
    if (filters.search && filters.search.trim()) {
      const searchRegex = new RegExp(escapeRegex(filters.search.trim().slice(0, 100)), 'i');
      mongoFilter.$or = [
        { title: searchRegex },
        { code: searchRegex },
        { description: searchRegex },
      ];
    }

    const allowedSortFields = new Set(['createdAt', 'updatedAt', 'title', 'code', 'feeLKR', 'status', 'deliveryMode']);
    const sortField = filters.sortBy && allowedSortFields.has(filters.sortBy) ? filters.sortBy : 'createdAt';
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;
    const sortOptions: Record<string, 1 | -1> = { [sortField]: sortDirection };

    const [courses, total] = await Promise.all([
      this.model
        .find(mongoFilter)
        .populate('teacherId', 'firstName lastName email userCode profileImage')
        .populate('createdBy', 'firstName lastName email userCode')
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.model.countDocuments(mongoFilter).exec(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      courses,
      total,
      page,
      limit,
      totalPages,
    };
  }

  public async updateStatus(id: string, status: CourseStatus): Promise<ICourseDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model
      .findByIdAndUpdate(
        id,
        {
          status,
          isActive: status === 'ACTIVE',
        },
        { new: true }
      )
      .exec();
  }

  public async getStats(): Promise<CourseStats> {
    if (this.model.db.readyState !== 1) {
      return {
        totalCourses: 0,
        activeCourses: 0,
        draftCourses: 0,
        inactiveCourses: 0,
        archivedCourses: 0,
        totalAssignments: 0,
      };
    }

    const [totalCourses, activeCourses, draftCourses, inactiveCourses, archivedCourses, totalAssignments] =
      await Promise.all([
        this.model.countDocuments().exec(),
        this.model.countDocuments({ status: 'ACTIVE' }).exec(),
        this.model.countDocuments({ status: 'DRAFT' }).exec(),
        this.model.countDocuments({ status: 'INACTIVE' }).exec(),
        this.model.countDocuments({ status: 'ARCHIVED' }).exec(),
        CourseAssignmentModel.countDocuments({ status: 'ACTIVE' }).exec(),
      ]);

    return {
      totalCourses,
      activeCourses,
      draftCourses,
      inactiveCourses,
      archivedCourses,
      totalAssignments,
    };
  }
}

export class CourseAssignmentRepository extends BaseRepository<ICourseAssignmentDocument> {
  constructor() {
    super(CourseAssignmentModel);
  }

  public async findActiveByCourseId(courseId: string): Promise<ICourseAssignmentDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({
        courseId: new Types.ObjectId(courseId),
        status: 'ACTIVE',
      })
      .populate('teacherId', 'firstName lastName email phoneNumber userCode profileImage status')
      .populate('assignedBy', 'firstName lastName userCode')
      .sort({ assignedAt: -1 })
      .exec();
  }

  public async findAllByCourseId(courseId: string): Promise<ICourseAssignmentDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({
        courseId: new Types.ObjectId(courseId),
      })
      .populate('teacherId', 'firstName lastName email phoneNumber userCode profileImage status')
      .populate('assignedBy', 'firstName lastName userCode')
      .populate('removedBy', 'firstName lastName userCode')
      .sort({ assignedAt: -1 })
      .exec();
  }

  public async findActiveAssignment(
    courseId: string,
    teacherId: string
  ): Promise<ICourseAssignmentDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model
      .findOne({
        courseId: new Types.ObjectId(courseId),
        teacherId: new Types.ObjectId(teacherId),
        status: 'ACTIVE',
      })
      .exec();
  }

  public async findActiveCoursesByTeacherId(teacherId: string): Promise<ICourseAssignmentDocument[]> {
    if (this.model.db.readyState !== 1) return [];
    return this.model
      .find({
        teacherId: new Types.ObjectId(teacherId),
        status: 'ACTIVE',
      })
      .populate({
        path: 'courseId',
        populate: {
          path: 'createdBy',
          select: 'firstName lastName userCode',
        },
      })
      .populate('assignedBy', 'firstName lastName userCode')
      .sort({ assignedAt: -1 })
      .exec();
  }

  public async countActiveByCourseId(courseId: string): Promise<number> {
    if (this.model.db.readyState !== 1) return 0;
    return this.model
      .countDocuments({
        courseId: new Types.ObjectId(courseId),
        status: 'ACTIVE',
      })
      .exec();
  }

  public async removeTeacherAssignment(
    courseId: string,
    teacherId: string,
    removedBy: string
  ): Promise<ICourseAssignmentDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    let tObjectId: Types.ObjectId;
    if (Types.ObjectId.isValid(teacherId)) {
      tObjectId = new Types.ObjectId(teacherId);
    } else {
      const user = await UserModel.findOne({ userCode: teacherId.toUpperCase() }).exec();
      if (!user) return null;
      tObjectId = new Types.ObjectId(user._id);
    }
    return this.model
      .findOneAndUpdate(
        {
          courseId: new Types.ObjectId(courseId),
          teacherId: tObjectId,
          status: 'ACTIVE',
        },
        {
          status: 'REMOVED',
          removedAt: new Date(),
          removedBy: new Types.ObjectId(removedBy),
        },
        { new: true }
      )
      .exec();
  }
}

export const courseRepository = new CourseRepository();
export const courseAssignmentRepository = new CourseAssignmentRepository();
