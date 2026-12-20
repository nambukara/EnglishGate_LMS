import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { UserRole, AccountStatus } from '../types';

export interface TokenPayload {
  userId: string;
  userCode?: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  tokenType?: 'ACCESS' | 'REFRESH';
  iat?: number;
  exp?: number;
}

export interface MfaTokenPayload {
  userId: string;
  purpose: 'MFA_VERIFICATION';
  tokenType: 'MFA_VERIFICATION';
  iat?: number;
  exp?: number;
}

function getMfaSigningSecret(): string {
  if (config.JWT_MFA_SECRET && config.JWT_MFA_SECRET.length >= 32) {
    return config.JWT_MFA_SECRET;
  }
  // Derive a cryptographically isolated signing key so MFA tokens can never verify as access tokens
  return crypto.createHmac('sha256', config.JWT_SECRET).update('englishgate-mfa-token-key-v1').digest('hex');
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign({ ...payload, tokenType: 'ACCESS' }, config.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign({ ...payload, tokenType: 'REFRESH' }, config.JWT_REFRESH_SECRET, {
    algorithm: 'HS256',
    expiresIn: config.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function generateMfaToken(userId: string): string {
  return jwt.sign(
    { userId, purpose: 'MFA_VERIFICATION', tokenType: 'MFA_VERIFICATION' },
    getMfaSigningSecret(),
    {
      algorithm: 'HS256',
      expiresIn: '5m',
    }
  );
}

export function verifyAccessToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, config.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as TokenPayload & { purpose?: string };

  if (decoded.purpose === 'MFA_VERIFICATION' || (decoded.tokenType && decoded.tokenType !== 'ACCESS')) {
    throw new Error('Invalid access token type');
  }

  return decoded;
}

export function verifyRefreshToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
  }) as TokenPayload & { purpose?: string };

  if (decoded.purpose === 'MFA_VERIFICATION' || (decoded.tokenType && decoded.tokenType !== 'REFRESH')) {
    throw new Error('Invalid refresh token type');
  }

  return decoded;
}

export function verifyMfaToken(token: string): MfaTokenPayload {
  const decoded = jwt.verify(token, getMfaSigningSecret(), {
    algorithms: ['HS256'],
  }) as MfaTokenPayload;

  if (decoded.purpose !== 'MFA_VERIFICATION' || decoded.tokenType !== 'MFA_VERIFICATION') {
    throw new Error('Invalid MFA token purpose');
  }
  return decoded;
}
