import { userRepository, UserQueryFilters } from './users.repository';
import { CreateUserDto, UpdateUserDto } from './users.types';
import { ApiError } from '../../utils/apiError';
import { hashPassword } from '../../utils/password';
import { normalizeSriLankanPhone } from '../../utils/phone';
import { generateUniqueUserCode } from '../../utils/userCode';
import { StudentModel } from '../students/students.model';
import { TeacherModel } from '../teachers/teachers.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { smsService } from '../../services/sms.service';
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

    const birthdayDate = data.birthday ? new Date(data.birthday) : undefined;

    // Create user with only strictly required attributes
    const newUser = await this.userRepo.create({
      userCode,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      phoneNumber: normalizedPhone,
      passwordHash,
      role: data.role,
      gender: data.gender,
      birthday: birthdayDate,
      profileImage: data.profileImage?.trim() || '',
      status: data.status || 'ACTIVE',
    });

    let profile: unknown = null;

    // Create corresponding profile model
    if (data.role === 'STUDENT') {
      const studentIdNumber = newUser.userCode;
      const parentName = data.studentProfile?.parentName?.trim() || data.studentProfile?.guardianName?.trim() || undefined;
      const parentPhoneRaw = data.studentProfile?.parentPhone?.trim() || data.studentProfile?.guardianPhone?.trim();
      const parentPhone = parentPhoneRaw ? normalizeSriLankanPhone(parentPhoneRaw) : undefined;

      profile = await StudentModel.create({
        userId: newUser._id,
        studentIdNumber,
        isidNumber: data.studentProfile?.isidNumber?.trim(),
        learningMode: (data.studentProfile as any)?.learningMode || 'physical',
        registrationType: 'PHYSICAL',
        parentName,
        parentPhone,
        guardianName: parentName,
        guardianPhone: parentPhone,
      });
    } else if (data.role === 'TEACHER') {
      const teacherIdNumber = newUser.userCode;
      profile = await TeacherModel.create({
        userId: newUser._id,
        teacherIdNumber,
        specialization: data.teacherProfile?.specialization || [],
        bio: data.teacherProfile?.bio?.trim(),
      });
    }

    // Record audit log
    await auditLogService.log({
      actorId,
      action: 'USER_CREATED',
      targetUserId: newUser.id,
      metadata: { role: newUser.role, email: newUser.email },
    });

    // Dispatch Account Registration SMS via oZoneSender (Non-blocking)
    smsService
      .sendRegistrationSuccessSms({
        recipientPhone: newUser.phoneNumber,
        recipientName: newUser.firstName,
        userCode: newUser.userCode,
        role: newUser.role,
      })
      .catch((err) => {
        console.error('❌ Failed to dispatch user account creation SMS:', err);
      });

    if (data.role === 'STUDENT' && data.studentProfile?.parentPhone) {
      const parentPhone = normalizeSriLankanPhone(data.studentProfile.parentPhone);
      smsService
        .sendParentRegistrationSms({
          parentPhone,
          parentName: data.studentProfile.parentName?.trim() || 'Parent / Guardian',
          studentName: `${newUser.firstName} ${newUser.lastName}`,
          studentCode: newUser.userCode,
        })
        .catch((err) => {
          console.error('❌ Failed to dispatch parent registration SMS:', err);
        });
    }

    return {
      ...newUser.toJSON(),
      profile,
    };
  }

  public async updateUser(id: string, data: UpdateUserDto, actorId?: string) {
    if (data.email) {
      const normalizedEmail = data.email.toLowerCase().trim();
      const existingEmail = await this.userRepo.findByEmail(normalizedEmail);
      const existingEmailId = (existingEmail?._id || existingEmail?.id)?.toString();
      if (existingEmail && existingEmailId !== id.toString()) {
        throw ApiError.conflict(`An account with email address '${normalizedEmail}' already exists`);
      }
      data.email = normalizedEmail;
    }

    if (data.phoneNumber) {
      const normalizedPhone = normalizeSriLankanPhone(data.phoneNumber);
      const existing = await this.userRepo.findByPhone(normalizedPhone);
      const existingPhoneId = (existing?._id || existing?.id)?.toString();
      if (existing && existingPhoneId !== id.toString()) {
        throw ApiError.conflict(`An account with mobile number '${normalizedPhone}' already exists`);
      }
      data.phoneNumber = normalizedPhone;
    }

    // Separate profile fields from base user fields
    const { studentProfile, teacherProfile, birthday, ...baseUserData } = data;
    const updatePayload: Record<string, any> = { ...baseUserData };
    if (birthday !== undefined) {
      updatePayload.birthday = birthday ? new Date(birthday) : undefined;
    }

    const updated = await this.userRepo.update(id, updatePayload);

    if (!updated) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    // Update role-specific profile documents
    if (studentProfile && (updated.role === 'STUDENT' || data.role === 'STUDENT')) {
      const studentUpdate: Record<string, any> = {};
      if (studentProfile.isidNumber !== undefined) {
        studentUpdate.isidNumber = studentProfile.isidNumber.trim();
      }
      if (studentProfile.parentName !== undefined || studentProfile.guardianName !== undefined) {
        const pName = (studentProfile.parentName || studentProfile.guardianName || '').trim();
        studentUpdate.parentName = pName || undefined;
        studentUpdate.guardianName = pName || undefined;
      }
      if (studentProfile.parentPhone !== undefined || studentProfile.guardianPhone !== undefined) {
        const rawPhone = (studentProfile.parentPhone || studentProfile.guardianPhone || '').trim();
        const normPhone = rawPhone ? normalizeSriLankanPhone(rawPhone) : undefined;
        studentUpdate.parentPhone = normPhone;
        studentUpdate.guardianPhone = normPhone;
      }
      await StudentModel.findOneAndUpdate(
        { userId: id },
        {
          $set: studentUpdate,
          $setOnInsert: { studentIdNumber: updated.userCode, userId: id },
        },
        { upsert: true, new: true }
      );
    }

    if (teacherProfile && (updated.role === 'TEACHER' || data.role === 'TEACHER')) {
      const teacherUpdate: Record<string, any> = {};
      if (teacherProfile.specialization !== undefined) {
        teacherUpdate.specialization = teacherProfile.specialization;
      }
      if (teacherProfile.bio !== undefined) {
        teacherUpdate.bio = teacherProfile.bio.trim();
      }
      await TeacherModel.findOneAndUpdate(
        { userId: id },
        {
          $set: teacherUpdate,
          $setOnInsert: { teacherIdNumber: updated.userCode, userId: id },
        },
        { upsert: true, new: true }
      );
    }

    await auditLogService.log({
      actorId,
      action: 'USER_UPDATED',
      targetUserId: id,
      metadata: { updatedFields: Object.keys(data) },
    });

    return this.getUserById(id);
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
