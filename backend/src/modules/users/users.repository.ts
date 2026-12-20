import { FilterQuery } from 'mongoose';
import { BaseRepository } from '../common/base.repository';
import { escapeRegex } from '../../utils/regex';
import { IUserDocument, UserModel } from './users.model';
import { UserRole, AccountStatus } from '../../types';

export interface UserQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  status?: AccountStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class UserRepository extends BaseRepository<IUserDocument> {
  constructor() {
    super(UserModel);
  }

  public async findByEmail(email: string, includePassword = false): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    const query = this.model.findOne({ email: email.toLowerCase().trim() });
    if (includePassword) {
      query.select('+passwordHash +failedLoginAttempts +lockoutUntil');
    }
    return query.exec();
  }

  public async findByIdWithPassword(id: string): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model.findById(id).select('+passwordHash').exec();
  }

  public async findByPhone(phoneNumber: string, includePassword = false): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    const query = this.model.findOne({ phoneNumber: phoneNumber.trim() });
    if (includePassword) {
      query.select('+passwordHash +failedLoginAttempts +lockoutUntil');
    }
    return query.exec();
  }

  public async findByUserCode(userCode: string, includePassword = false): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    const query = this.model.findOne({ userCode: userCode.toUpperCase().trim() });
    if (includePassword) {
      query.select('+passwordHash +failedLoginAttempts +lockoutUntil');
    }
    return query.exec();
  }

  public async findByIdentifier(identifier: string, includePassword = false): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    const cleanId = identifier.trim();
    // Primary lookup by unique User Code (e.g. ADM-0001, STU-260001) or Phone Number
    const query = this.model.findOne({
      $or: [
        { userCode: cleanId.toUpperCase() },
        { phoneNumber: cleanId },
      ],
    });
    if (includePassword) {
      query.select('+passwordHash +failedLoginAttempts +lockoutUntil');
    }
    return query.exec();
  }

  public async findByEmailOrPhone(identifier: string, includePassword = false): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    const cleanId = identifier.trim();
    const query = this.model.findOne({
      $or: [
        { userCode: cleanId.toUpperCase() },
        { email: cleanId.toLowerCase() },
        { phoneNumber: cleanId },
      ],
    });
    if (includePassword) {
      query.select('+passwordHash +failedLoginAttempts +lockoutUntil');
    }
    return query.exec();
  }

  public async findByResetToken(hashedToken: string): Promise<IUserDocument | null> {
    if (this.model.db.readyState !== 1) return null;
    return this.model
      .findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
      })
      .select('+passwordResetToken +passwordResetExpires')
      .exec();
  }

  public async findWithPagination(filters: UserQueryFilters) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.max(1, Math.min(100, filters.limit || 10));
    const skip = (page - 1) * limit;

    const mongoFilter: FilterQuery<IUserDocument> = {};

    if (filters.role) {
      mongoFilter.role = filters.role;
    }

    if (filters.status) {
      mongoFilter.status = filters.status;
    }

    if (filters.search) {
      const searchRegex = new RegExp(escapeRegex(filters.search.trim().slice(0, 100)), 'i');
      mongoFilter.$or = [
        { userCode: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phoneNumber: searchRegex },
      ];
    }

    const allowedSortFields = new Set([
      'createdAt',
      'updatedAt',
      'firstName',
      'lastName',
      'userCode',
      'email',
      'role',
      'status',
      'lastLoginAt',
    ]);
    const sortField = filters.sortBy && allowedSortFields.has(filters.sortBy) ? filters.sortBy : 'createdAt';
    const sortDirection = filters.sortOrder === 'asc' ? 1 : -1;

    const [users, total] = await Promise.all([
      this.model
        .find(mongoFilter)
        .sort({ [sortField]: sortDirection })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.model.countDocuments(mongoFilter).exec(),
    ]);

    return {
      users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  public async updateLastLogin(userId: string): Promise<void> {
    await this.model.findByIdAndUpdate(userId, { lastLoginAt: new Date() }).exec();
  }

  public async updateStatus(userId: string, status: AccountStatus): Promise<IUserDocument | null> {
    return this.model.findByIdAndUpdate(userId, { status }, { new: true }).exec();
  }
}

export const userRepository = new UserRepository();
