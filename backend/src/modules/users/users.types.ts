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
  gender?: Gender;
  profileImage?: string;
  status?: AccountStatus;
  // Role-specific fields strictly permitted
  studentProfile?: {
    isidNumber?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  role?: UserRole;
  status?: AccountStatus;
  gender?: Gender;
  profileImage?: string;
  studentProfile?: {
    isidNumber?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
}

export interface UpdateUserStatusDto {
  status: AccountStatus;
  reason?: string;
}
