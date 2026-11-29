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
  password?: string;
  role: UserRole;
  gender?: Gender;
  address?: string;
  birthday?: string;
  profileImage?: string;
  status?: AccountStatus;
  // Role-specific fields
  studentProfile?: {
    isidNumber?: string;
    learningMode?: 'physical' | 'online' | 'hybrid';
    registrationType?: 'ONLINE' | 'PHYSICAL';
    parentName?: string;
    parentPhone?: string;
    guardianName?: string;
    guardianPhone?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
  centerManagerProfile?: {
    centerName?: string;
    branchCode?: string;
    contactNumber?: string;
    address?: string;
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
  address?: string;
  birthday?: string;
  profileImage?: string;
  studentProfile?: {
    isidNumber?: string;
    learningMode?: 'physical' | 'online' | 'hybrid';
    registrationType?: 'ONLINE' | 'PHYSICAL';
    parentName?: string;
    parentPhone?: string;
    guardianName?: string;
    guardianPhone?: string;
  };
  teacherProfile?: {
    specialization?: string[];
    bio?: string;
  };
  centerManagerProfile?: {
    centerName?: string;
    branchCode?: string;
    contactNumber?: string;
    address?: string;
  };
}

export interface UpdateUserStatusDto {
  status: AccountStatus;
  reason?: string;
}
