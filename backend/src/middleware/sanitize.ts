import { Request, Response, NextFunction } from 'express';

/**
 * Recursively sanitizes an object or array to prevent NoSQL injection attacks.
 * Strips any property keys starting with '$' or containing '.' (MongoDB operators).
 */
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeObject<T>(obj: T): T {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item)) as unknown as T;
  }

  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    // Drop MongoDB operator keys ('$'), dot-path traversal keys ('.'), and prototype pollution keys
    if (key.startsWith('$') || key.includes('.') || BLOCKED_KEYS.has(key)) {
      continue;
    }

    if (value !== null && typeof value === 'object') {
      clean[key] = sanitizeObject(value);
    } else {
      clean[key] = value;
    }
  }

  return clean as T;
}

/**
 * Express middleware that removes Mongo operator injection vectors from body, query, and params.
 */
export const sanitizeNoSql = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
};
