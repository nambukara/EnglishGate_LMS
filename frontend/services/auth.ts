import { ApiResponse, User } from '../types';
import { fetchWithCredentials } from './http-client';

export interface StudentRegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  address?: string;
  birthday: string;
  isidNumber?: string;
  learningMode?: 'online' | 'physical' | 'hybrid';
  parentName?: string;
  parentPhone?: string;
  password: string;
  confirmPassword: string;
  otp?: string;
}

export interface SendRegistrationOtpData {
  email: string;
  phoneNumber: string;
  firstName?: string;
}

export interface VerifyRegistrationOtpData {
  email: string;
  phoneNumber: string;
  otp: string;
}

export interface LoginCredentials {
  identifier: string; // Email or phone number
  password: string;
}

export const authApi = {
  sendRegistrationOtp: (data: SendRegistrationOtpData) =>
    fetchWithCredentials<{ message: string; expiresInSeconds: number; devOtp?: string }>('/auth/register/send-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyRegistrationOtp: (data: VerifyRegistrationOtpData) =>
    fetchWithCredentials<{ verified: boolean; message: string }>('/auth/register/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  registerStudent: (data: StudentRegistrationData) =>
    fetchWithCredentials<{ user: User; accessToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (credentials: LoginCredentials) =>
    fetchWithCredentials<{ user: User; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: () =>
    fetchWithCredentials<null>('/auth/logout', {
      method: 'POST',
    }),

  getMe: () => fetchWithCredentials<User>('/auth/me'),

  forgotPassword: (phoneNumber: string) =>
    fetchWithCredentials<{
      message: string;
      maskedPhone?: string;
      phoneNumber?: string;
      identifier?: string;
      expiresInSeconds?: number;
    }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, identifier: phoneNumber }),
    }),

  resetPasswordWithOtp: (payload: {
    phoneNumber?: string;
    identifier?: string;
    otp: string;
    password: string;
    confirmPassword?: string;
  }) =>
    fetchWithCredentials<null>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        phoneNumber: payload.phoneNumber || payload.identifier,
        identifier: payload.phoneNumber || payload.identifier,
        otp: payload.otp,
        password: payload.password,
        confirmPassword: payload.confirmPassword,
      }),
    }),

  resetPassword: (token: string, password: string, confirmPassword: string) =>
    fetchWithCredentials<null>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password, confirmPassword }),
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    fetchWithCredentials<null>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProfilePicture: (profileImage: string) =>
    fetchWithCredentials<User>('/auth/profile-picture', {
      method: 'PATCH',
      body: JSON.stringify({ profileImage }),
    }),
};

