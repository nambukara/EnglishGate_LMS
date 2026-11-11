import { UserRole, AccountStatus, Gender } from '../../types';

export interface IUser {
  id: string;
  userCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: Date;
  status: AccountStatus;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserDto {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  role: UserRole;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: string | Date;
  status?: AccountStatus;
  // Role-specific fields if creating with profile
  studentProfile?: {
    isidNumber?: string;
    gradeLevel?: string;
    learningMode?: 'physical' | 'online' | 'hybrid';
    centerLocation?: string;
    guardianName?: string;
    guardianPhone?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
    hourlyRateLKR?: number;
  };
  centerManagerProfile?: {
    branchCode?: string;
    centerName?: string;
    contactNumber?: string;
    address?: string;
  };
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: string | Date;
}

export interface UpdateUserStatusDto {
  status: AccountStatus;
  reason?: string;
}
