import { userRepository, UserQueryFilters } from './users.repository';
import { CreateUserDto, UpdateUserDto } from './users.types';
import { ApiError } from '../../utils/apiError';
import { hashPassword } from '../../utils/password';
import { normalizeSriLankanPhone } from '../../utils/phone';
import { generateUniqueUserCode } from '../../utils/userCode';
import { StudentModel } from '../students/students.model';
import { TeacherModel } from '../teachers/teachers.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { AccountStatus } from '../../types';

export class UserService {
  private userRepo = userRepository;

  public async getUsers(filters: UserQueryFilters) {
    return this.userRepo.findWithPagination(filters);
  }

  public async getUserById(id: string) {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    let profile: unknown = null;
    if (user.role === 'STUDENT') {
      profile = await StudentModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'TEACHER') {
      profile = await TeacherModel.findOne({ userId: user._id }).exec();
    } else if (user.role === 'CENTER_MANAGER') {
      profile = await CenterManagerModel.findOne({ userId: user._id }).exec();
    }

    return {
      ...user.toJSON(),
      profile,
    };
  }

  public async createUser(data: CreateUserDto, actorId?: string) {
    const email = data.email.toLowerCase().trim();
    const normalizedPhone = normalizeSriLankanPhone(data.phoneNumber);

    // Check duplicate email
    const existingEmail = await this.userRepo.findByEmail(email);
    if (existingEmail) {
      throw ApiError.conflict('An account with this email address already exists');
    }

    // Check duplicate phone number
    const existingPhone = await this.userRepo.findByPhone(normalizedPhone);
    if (existingPhone) {
      throw ApiError.conflict('An account with this phone number already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Generate unique user code identifying role
    const userCode = await generateUniqueUserCode(data.role);

    // Create user
    const newUser = await this.userRepo.create({
      userCode,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      phoneNumber: normalizedPhone,
      passwordHash,
      role: data.role,
      gender: data.gender,
      address: data.address,
      birthday: data.birthday ? new Date(data.birthday) : undefined,
      profileImage: data.profileImage || '',
      status: data.status || 'ACTIVE',
    });

    let profile: unknown = null;

    // Create corresponding profile model
    if (data.role === 'STUDENT') {
      const studentIdNumber = newUser.userCode;
      profile = await StudentModel.create({
        userId: newUser._id,
        studentIdNumber,
        isidNumber: data.studentProfile?.isidNumber,
        gradeLevel: data.studentProfile?.gradeLevel,
        learningMode: data.studentProfile?.learningMode || 'hybrid',
        centerLocation: data.studentProfile?.centerLocation,
        guardianName: data.studentProfile?.guardianName,
        guardianPhone: data.studentProfile?.guardianPhone,
      });
    } else if (data.role === 'TEACHER') {
      const teacherIdNumber = newUser.userCode;
      profile = await TeacherModel.create({
        userId: newUser._id,
        teacherIdNumber,
        specialization: data.teacherProfile?.specialization || ['English Language'],
        bio: data.teacherProfile?.bio,
        hourlyRateLKR: data.teacherProfile?.hourlyRateLKR || 0,
      });
    } else if (data.role === 'CENTER_MANAGER') {
      const branchCode = data.centerManagerProfile?.branchCode || `EG-BR-${Date.now().toString().slice(-4)}`;
      profile = await CenterManagerModel.create({
        userId: newUser._id,
        branchCode,
        centerName: data.centerManagerProfile?.centerName || 'EnglishGate Regional Center',
        contactNumber: data.centerManagerProfile?.contactNumber || normalizedPhone,
        address: data.centerManagerProfile?.address,
      });
    }

    // Record audit log
    await auditLogService.log({
      actorId,
      action: 'USER_CREATED',
      targetUserId: newUser.id,
      metadata: { role: newUser.role, email: newUser.email },
    });

    return {
      ...newUser.toJSON(),
      profile,
    };
  }

  public async updateUser(id: string, data: UpdateUserDto, actorId?: string) {
    if (data.phoneNumber) {
      const normalizedPhone = normalizeSriLankanPhone(data.phoneNumber);
      const existing = await this.userRepo.findByPhone(normalizedPhone);
      if (existing && existing.id !== id) {
        throw ApiError.conflict('Another user already has this phone number');
      }
      data.phoneNumber = normalizedPhone;
    }

    const updated = await this.userRepo.update(id, {
      ...data,
      ...(data.birthday && { birthday: new Date(data.birthday) }),
    });

    if (!updated) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    await auditLogService.log({
      actorId,
      action: 'USER_UPDATED',
      targetUserId: id,
      metadata: { updatedFields: Object.keys(data) },
    });

    return updated.toJSON();
  }

  public async updateUserStatus(
    id: string,
    status: AccountStatus,
    actorId?: string,
    reason?: string
  ) {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    const previousStatus = user.status;
    const updated = await this.userRepo.updateStatus(id, status);

    await auditLogService.log({
      actorId,
      action: 'STATUS_UPDATED',
      targetUserId: id,
      metadata: { previousStatus, newStatus: status, reason },
    });

    return updated ? updated.toJSON() : null;
  }
}

export const userService = new UserService();
