import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { UserRole, AccountStatus } from '../types';

export interface TokenPayload {
  userId: string;
  userCode?: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  iat?: number;
  exp?: number;
}

export interface MfaTokenPayload {
  userId: string;
  purpose: 'MFA_VERIFICATION';
  iat?: number;
  exp?: number;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function generateMfaToken(userId: string): string {
  return jwt.sign({ userId, purpose: 'MFA_VERIFICATION' }, config.JWT_SECRET, {
    expiresIn: '5m',
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, config.JWT_SECRET) as TokenPayload;
}

export function verifyRefreshToken(token: string): TokenPayload {
  return jwt.verify(token, config.JWT_REFRESH_SECRET) as TokenPayload;
}

export function verifyMfaToken(token: string): MfaTokenPayload {
  const decoded = jwt.verify(token, config.JWT_SECRET) as MfaTokenPayload;
  if (decoded.purpose !== 'MFA_VERIFICATION') {
    throw new Error('Invalid MFA token purpose');
  }
  return decoded;
}
