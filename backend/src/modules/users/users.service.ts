import crypto from 'crypto';
import { userRepository, UserQueryFilters } from './users.repository';
import { CreateUserDto, UpdateUserDto } from './users.types';
import { ApiError } from '../../utils/apiError';
import { hashPassword } from '../../utils/password';
import { normalizeSriLankanPhone } from '../../utils/phone';
import { generateUniqueUserCode } from '../../utils/userCode';
import { StudentModel } from '../students/students.model';
import { TeacherModel } from '../teachers/teachers.model';
import { CenterManagerModel } from '../center-managers/center-managers.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { AttendanceModel } from '../attendance/attendance.model';
import { SubscriptionModel } from '../subscriptions/subscriptions.model';
import { CourseAssignmentModel, CourseModel } from '../courses/courses.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { authRepository } from '../auth/auth.repository';
import { smsService } from '../../services/sms.service';
import { AccountStatus, UserRole } from '../../types';

function generateTemporaryPassword(): string {
  const randomHex = crypto.randomBytes(4).toString('hex');
  return `Eg@${randomHex.slice(0, 4).toUpperCase()}${randomHex.slice(4)}!`;
}

export class UserService {
  private userRepo = userRepository;

  public async getUsers(
    filters: UserQueryFilters,
    caller?: { id?: string; role?: UserRole }
  ) {
    // RBAC: Center Managers can only list STUDENT accounts (never ADMINs or private teacher payroll)
    const effectiveFilters: UserQueryFilters =
      caller?.role === 'CENTER_MANAGER' ? { ...filters, role: 'STUDENT' } : filters;

    const result = await this.userRepo.findWithPagination(effectiveFilters);

    if (!result.users || result.users.length === 0) {
      return result;
    }

    // Batch enrich with role-specific profile records from database
    const userIds = result.users.map((u) => u._id);

    const [students, teachers, centerManagers] = await Promise.all([
      StudentModel.find({ userId: { $in: userIds } }).exec(),
      TeacherModel.find({ userId: { $in: userIds } }).exec(),
      CenterManagerModel.find({ userId: { $in: userIds } }).exec(),
    ]);

    const studentMap = new Map(students.map((s) => [s.userId.toString(), s]));
    const teacherMap = new Map(teachers.map((t) => [t.userId.toString(), t]));
    const managerMap = new Map(centerManagers.map((m) => [m.userId.toString(), m]));

    const enrichedUsers = result.users.map((user) => {
      const uObj = user.toJSON ? user.toJSON() : user;
      const uId = (user._id || (user as any).id).toString();

      let profile: unknown = null;
      if (user.role === 'STUDENT') {
        profile = studentMap.get(uId) || null;
      } else if (user.role === 'TEACHER') {
        profile = teacherMap.get(uId) || null;
      } else if (user.role === 'CENTER_MANAGER') {
        profile = managerMap.get(uId) || null;
      }

      return {
        ...uObj,
        profile,
      };
    });

    return {
      users: enrichedUsers,
      meta: result.meta,
    };
  }

  public async getUserById(
    id: string,
    caller?: { id?: string; role?: UserRole }
  ) {
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    // RBAC: Center Managers can only view STUDENT accounts or their own profile
    if (caller?.role === 'CENTER_MANAGER' && user.role !== 'STUDENT' && caller.id !== id) {
      throw ApiError.forbidden('Center managers are only permitted to view student accounts.');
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

  public async createUser(
    data: CreateUserDto,
    caller?: { id?: string; role?: UserRole } | string
  ) {
    const actorId = typeof caller === 'object' ? caller?.id : caller;
    const callerRole = typeof caller === 'object' ? caller?.role : undefined;

    if (callerRole === 'CENTER_MANAGER' && data.role !== 'STUDENT') {
      throw ApiError.forbidden('Center managers are only permitted to register student learners');
    }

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

    // Hash password (if omitted, generate a cryptographically random temporary password instead of phone number)
    const plainPassword =
      data.password && data.password.trim().length > 0
        ? data.password.trim()
        : generateTemporaryPassword();
    const passwordHash = await hashPassword(plainPassword);

    // Generate unique user code identifying role
    const userCode = await generateUniqueUserCode(data.role);

    const birthdayDate = data.birthday ? new Date(data.birthday) : undefined;

    // Create user with all attributes
    const newUser = await this.userRepo.create({
      userCode,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      phoneNumber: normalizedPhone,
      passwordHash,
      role: data.role,
      gender: data.gender,
      address: data.address?.trim() || undefined,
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
        isidNumber: data.studentProfile?.isidNumber?.trim() || undefined,
        learningMode: data.studentProfile?.learningMode || (callerRole === 'CENTER_MANAGER' ? 'physical' : 'hybrid'),
        registrationType: data.studentProfile?.registrationType || (callerRole === 'CENTER_MANAGER' ? 'PHYSICAL' : 'ONLINE'),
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
    } else if (data.role === 'CENTER_MANAGER') {
      profile = await CenterManagerModel.create({
        userId: newUser._id,
        centerName: 'EnglishGate Institute',
        branchCode: newUser.userCode,
        contactNumber: normalizedPhone,
        address: data.address?.trim() || undefined,
      });
    }

    // Record audit log
    await auditLogService.log({
      actorId,
      action: 'USER_CREATED',
      targetUserId: newUser.id,
      metadata: { role: newUser.role, email: newUser.email },
    });

    // Dispatch Account Registration SMS via oZoneSender with User ID and Password
    smsService
      .sendRegistrationSuccessSms({
        recipientPhone: newUser.phoneNumber,
        recipientName: newUser.firstName,
        userCode: newUser.userCode,
        role: newUser.role,
        initialPassword: plainPassword,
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

  public async updateUser(
    id: string,
    data: UpdateUserDto,
    caller?: { id?: string; role?: UserRole } | string
  ) {
    const actorId = typeof caller === 'object' ? caller?.id : caller;
    const callerRole = typeof caller === 'object' ? caller?.role : undefined;

    const existingUser = await this.userRepo.findById(id);
    if (!existingUser) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    // RBAC: Center Managers can only edit student records and cannot alter user roles
    if (callerRole === 'CENTER_MANAGER') {
      if (existingUser.role !== 'STUDENT') {
        throw ApiError.forbidden('Center managers are only permitted to edit student data');
      }
      if (data.role && data.role !== 'STUDENT') {
        throw ApiError.forbidden('Center managers cannot change user role');
      }
    }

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
    const { studentProfile, teacherProfile, centerManagerProfile, birthday, address, ...baseUserData } = data;
    const updatePayload: Record<string, any> = { ...baseUserData };
    if (birthday !== undefined) {
      updatePayload.birthday = birthday ? new Date(birthday) : undefined;
    }
    if (address !== undefined) {
      updatePayload.address = address ? address.trim() : undefined;
    }

    // Prevent an Admin from suspending/deactivating or demoting their own account
    if (actorId && actorId.toString() === id.toString()) {
      if (data.status && (data.status === 'SUSPENDED' || data.status === 'INACTIVE')) {
        throw ApiError.badRequest('You cannot suspend or deactivate your own account');
      }
      if (data.role && data.role !== existingUser.role) {
        throw ApiError.badRequest('You cannot change your own role');
      }
    }

    const updated = await this.userRepo.update(id, updatePayload);

    if (!updated) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    // Immediately revoke all sessions if account was suspended or deactivated via PATCH /users/:id
    if (data.status === 'SUSPENDED' || data.status === 'INACTIVE') {
      await authRepository.revokeAllUserTokens(id);
    }

    // Update role-specific profile documents
    if (studentProfile && (updated.role === 'STUDENT' || data.role === 'STUDENT')) {
      const studentUpdate: Record<string, any> = {};
      if (studentProfile.isidNumber !== undefined) {
        studentUpdate.isidNumber = studentProfile.isidNumber.trim();
      }
      if (studentProfile.learningMode !== undefined) {
        studentUpdate.learningMode = studentProfile.learningMode;
      }
      if (studentProfile.registrationType !== undefined) {
        studentUpdate.registrationType = studentProfile.registrationType;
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

    if (centerManagerProfile && (updated.role === 'CENTER_MANAGER' || data.role === 'CENTER_MANAGER')) {
      const managerUpdate: Record<string, any> = {};
      if (centerManagerProfile.centerName !== undefined) {
        managerUpdate.centerName = centerManagerProfile.centerName.trim();
      }
      if (centerManagerProfile.branchCode !== undefined) {
        managerUpdate.branchCode = centerManagerProfile.branchCode.trim().toUpperCase();
      }
      if (centerManagerProfile.contactNumber !== undefined) {
        managerUpdate.contactNumber = centerManagerProfile.contactNumber.trim();
      }
      if (centerManagerProfile.address !== undefined) {
        managerUpdate.address = centerManagerProfile.address.trim();
      }
      await CenterManagerModel.findOneAndUpdate(
        { userId: id },
        {
          $set: managerUpdate,
          $setOnInsert: { branchCode: updated.userCode, userId: id },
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
    caller?: { id?: string; role?: UserRole } | string,
    reason?: string
  ) {
    const actorId = typeof caller === 'object' ? caller?.id : caller;
    const callerRole = typeof caller === 'object' ? caller?.role : undefined;

    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    if (callerRole === 'CENTER_MANAGER' && user.role !== 'STUDENT') {
      throw ApiError.forbidden('Center managers can only update the status of student accounts');
    }

    if (actorId && actorId.toString() === id.toString() && (status === 'SUSPENDED' || status === 'INACTIVE')) {
      throw ApiError.badRequest('You cannot suspend or deactivate your own account');
    }

    const previousStatus = user.status;
    const updated = await this.userRepo.updateStatus(id, status);

    // If account was suspended or deactivated, immediately revoke all active authentication sessions
    if (status === 'SUSPENDED' || status === 'INACTIVE') {
      await authRepository.revokeAllUserTokens(id);
    }

    await auditLogService.log({
      actorId,
      action: 'STATUS_UPDATED',
      targetUserId: id,
      metadata: { previousStatus, newStatus: status, reason },
    });

    return updated ? updated.toJSON() : null;
  }

  public async deleteUser(
    id: string,
    caller?: { id?: string; role?: UserRole } | string
  ) {
    const actorId = typeof caller === 'object' ? caller?.id : caller;
    const callerRole = typeof caller === 'object' ? caller?.role : undefined;

    const user = await this.userRepo.findById(id);
    if (!user) {
      throw ApiError.notFound(`User with id ${id} not found`);
    }

    // Security Rule: Only suspended user accounts can be deleted
    if (user.status !== 'SUSPENDED') {
      throw ApiError.badRequest(
        'Only suspended user accounts can be deleted. Please suspend the account first before deleting.'
      );
    }

    // Prevent deleting own account
    if (actorId && actorId.toString() === id.toString()) {
      throw ApiError.badRequest('You cannot delete your own user account');
    }

    // Role check: Center Managers can only delete Student accounts
    if (callerRole === 'CENTER_MANAGER' && user.role !== 'STUDENT') {
      throw ApiError.forbidden('Center managers are only permitted to delete student accounts');
    }

    // Clean up role-specific profiles and linked operational records (matching both userId and studentId)
    const studentDoc = await StudentModel.findOne({ userId: id }).select('_id').exec();
    const studentOrFilter = studentDoc
      ? { $or: [{ userId: id }, { studentId: studentDoc._id }] }
      : { userId: id };

    await Promise.all([
      StudentModel.deleteMany({ userId: id }).exec(),
      TeacherModel.deleteMany({ userId: id }).exec(),
      CenterManagerModel.deleteMany({ userId: id }).exec(),
      EnrollmentModel.deleteMany(studentOrFilter).exec(),
      AttendanceModel.deleteMany(studentOrFilter).exec(),
      SubscriptionModel.updateMany(studentOrFilter, { $set: { status: 'cancelled' } }).exec(),
      CourseAssignmentModel.updateMany(
        { teacherId: id, status: 'ACTIVE' },
        { $set: { status: 'REMOVED', removedAt: new Date() } }
      ).exec(),
      CourseModel.updateMany({ teacherId: id }, { $unset: { teacherId: 1 } }).exec(),
    ]);

    await authRepository.revokeAllUserTokens(id);

    const deleted = await this.userRepo.delete(id);

    // Record audit log
    await auditLogService.log({
      actorId,
      action: 'USER_DELETED',
      targetUserId: id,
      metadata: {
        role: user.role,
        email: user.email,
        userCode: user.userCode,
        fullName: `${user.firstName} ${user.lastName}`,
      },
    });

    return {
      id,
      userCode: user.userCode,
      deleted: Boolean(deleted),
    };
  }
}

export const userService = new UserService();
