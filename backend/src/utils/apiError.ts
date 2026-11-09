export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: unknown;

  constructor(statusCode: number, message: string, isOperational = true, errors?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  public static badRequest(message: string, errors?: unknown): ApiError {
    return new ApiError(400, message, true, errors);
  }

  public static unauthorized(message = 'Unauthorized access'): ApiError {
    return new ApiError(401, message);
  }

  public static forbidden(message = 'Forbidden resource'): ApiError {
    return new ApiError(403, message);
  }

  public static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, message);
  }

  public static conflict(message: string): ApiError {
    return new ApiError(409, message);
  }

  public static internal(message = 'Internal server error'): ApiError {
    return new ApiError(500, message, false);
  }
}

