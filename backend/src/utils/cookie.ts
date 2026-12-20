import { Response } from 'express';
import { config } from '../config/env';

export const ACCESS_TOKEN_COOKIE = 'eg_access_token';
export const REFRESH_TOKEN_COOKIE = 'eg_refresh_token';

/**
 * Parse duration strings like '15m', '1h', '7d', '30s' into milliseconds.
 */
export function parseDurationToMs(duration: string, fallbackMs: number): number {
  const trimmed = (duration || '').trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(trimmed);
  if (!match) {
    const numeric = Number(trimmed);
    return Number.isFinite(numeric) && numeric > 0 ? numeric * 1000 : fallbackMs;
  }

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * (multipliers[unit] || 1000);
}

const ACCESS_COOKIE_MAX_AGE_MS = parseDurationToMs(config.JWT_EXPIRES_IN, 15 * 60 * 1000);
const REFRESH_COOKIE_MAX_AGE_MS = parseDurationToMs(config.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000);
const REFRESH_COOKIE_PATH = `${config.API_PREFIX}/auth`;

function getSameSitePolicy(): 'lax' | 'strict' | 'none' {
  if (config.COOKIE_SAME_SITE) {
    return config.COOKIE_SAME_SITE;
  }
  // 'lax' protects against CSRF on state-changing POST/PUT/PATCH/DELETE while allowing safe top-level redirects (e.g., PayHere return)
  return 'lax';
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const isProduction = config.NODE_ENV === 'production';
  const sameSite = getSameSitePolicy();
  const secure = isProduction || sameSite === 'none';

  // Set HTTP-only Access Token Cookie
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    path: '/',
  });

  // Set HTTP-only Refresh Token Cookie (scoped strictly to auth endpoints)
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    path: REFRESH_COOKIE_PATH,
  });
}

export function clearAuthCookies(res: Response): void {
  const isProduction = config.NODE_ENV === 'production';
  const sameSite = getSameSitePolicy();
  const secure = isProduction || sameSite === 'none';

  res.clearCookie(ACCESS_TOKEN_COOKIE, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  });

  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure,
    sameSite,
    path: REFRESH_COOKIE_PATH,
  });

  // Also clear any legacy root-scoped refresh cookie from earlier deployments
  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  });
}

