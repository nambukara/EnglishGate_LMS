import { Response } from 'express';
import { config } from '../config/env';

export const ACCESS_TOKEN_COOKIE = 'eg_access_token';
export const REFRESH_TOKEN_COOKIE = 'eg_refresh_token';

// 15 minutes for access token cookie (matches config.JWT_EXPIRES_IN default)
const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;
// 7 days for refresh token cookie (matches config.JWT_REFRESH_EXPIRES_IN default)
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const isProduction = config.NODE_ENV === 'production';

  // Set HTTP-only Access Token Cookie
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    path: '/',
  });

  // Set HTTP-only Refresh Token Cookie
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    path: '/',
  });
}

export function clearAuthCookies(res: Response): void {
  const isProduction = config.NODE_ENV === 'production';

  res.clearCookie(ACCESS_TOKEN_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });

  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });
}

