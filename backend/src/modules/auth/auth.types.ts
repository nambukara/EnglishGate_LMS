export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'student' | 'teacher' | 'center_manager' | 'admin';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

