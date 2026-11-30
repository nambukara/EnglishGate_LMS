import { Gender, UserRole, AccountStatus } from '../../types';

export interface StudentRegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  gender: Gender;
  address?: string;
  birthday: string;
  isidNumber?: string;
  learningMode?: 'online' | 'physical' | 'hybrid';
  parentName?: string;
  parentPhone?: string;
  password: string;
  confirmPassword?: string;
  otp?: string;
}

export interface SendRegistrationOtpPayload {
  email: string;
  phoneNumber: string;
  firstName?: string;
}

export interface VerifyRegistrationOtpPayload {
  email: string;
  phoneNumber: string;
  otp: string;
}

export interface LoginPayload {
  identifier: string; // Email or phone number
  password: string;
}

export interface ForgotPasswordPayload {
  phoneNumber?: string;
  identifier?: string;
  email?: string;
}

export interface ResetPasswordPayload {
  token?: string;
  phoneNumber?: string;
  identifier?: string;
  otp?: string;
  password: string;
  confirmPassword?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface UserAuthProfile {
  id: string;
  userCode?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  status: AccountStatus;
  profileImage?: string;
  gender?: Gender;
  address?: string;
  birthday?: Date;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  profile?: unknown;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: UserAuthProfile;
  tokens: AuthTokens;
}

export interface MfaVerifyPayload {
  mfaToken: string;
  otp: string;
}

export interface MfaChallengeResult {
  mfaRequired: true;
  mfaToken: string;
  message: string;
  maskedDestination: string;
}

export type LoginResult = AuthResult | MfaChallengeResult;
