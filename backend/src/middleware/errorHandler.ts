import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/apiError';
import { config } from '../config/env';

export const errorHandler = (
  err: Error | ApiError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: unknown = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors ?? null;
  } else if (err.name === 'ValidationError') {
    // Mongoose validation error
    statusCode = 400;
    const mongooseErrors = (err as any).errors;
    if (mongooseErrors && typeof mongooseErrors === 'object') {
      const messages = Object.values(mongooseErrors)
        .map((e: any) => e.message)
        .filter(Boolean);
      message = messages.join('. ') || 'Database validation error';
      errors = messages;
    } else {
      message = err.message || 'Database validation error';
      errors = err.message;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format';
  } else if ((err as unknown as { code?: number }).code === 11000) {
    statusCode = 409;
    const keyVal = (err as any).keyValue;
    if (keyVal && typeof keyVal === 'object') {
      const field = Object.keys(keyVal)[0];
      const val = keyVal[field];
      if (field === 'email') {
        message = `An account with email address '${val}' already exists.`;
      } else if (field === 'phoneNumber') {
        message = `An account with mobile number '${val}' already exists.`;
      } else if (field === 'code') {
        message = `A course with code '${val}' already exists.`;
      } else if (field === 'userCode' || field === 'studentIdNumber' || field === 'teacherIdNumber') {
        message = `A record with code '${val}' already exists in the system.`;
      } else {
        message = `A record with this ${field} ('${val}') already exists.`;
      }
    } else {
      message = 'Duplicate value entered. A record with this unique attribute already exists.';
    }
  } else if (
    err.name === 'JsonWebTokenError' ||
    err.name === 'TokenExpiredError' ||
    err.name === 'NotBeforeError'
  ) {
    statusCode = 401;
    message = 'Invalid or expired authentication token. Please sign in again.';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.message || 'File upload error';
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body';
  } else if (
    err.name === 'MongooseServerSelectionError' ||
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNetworkTimeoutError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoTimeoutError' ||
    (err as any).code === 'ETIMEDOUT'
  ) {
    statusCode = 503;
    message = 'Database service temporarily unavailable. Please try again shortly.';
  } else if (config.NODE_ENV !== 'production' && err.message) {
    message = err.message;
  }

  // Log non-operational (internal 500) errors
  if (statusCode === 500) {
    console.error('💥 Unhandled Exception:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    ...(config.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

