import { Response } from 'express';

export interface ApiResponsePayload<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
  errors?: unknown;
}

export class ApiResponse {
  public static success<T>(
    res: Response,
    message: string,
    data?: T,
    statusCode = 200,
    meta?: ApiResponsePayload<T>['meta']
  ): Response {
    const payload: ApiResponsePayload<T> = {
      success: true,
      message,
      data: data ?? ({} as T),
    };

    if (meta) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  }

  public static created<T>(res: Response, message: string, data?: T): Response {
    return ApiResponse.success(res, message, data, 201);
  }

  public static paginated<T>(
    res: Response,
    message: string,
    data: T,
    meta?: ApiResponsePayload<T>['meta'],
    statusCode = 200
  ): Response {
    return ApiResponse.success(res, message, data, statusCode, meta);
  }

  public static error(
    res: Response,
    message: string,
    statusCode = 500,
    errors?: unknown
  ): Response {
    return res.status(statusCode).json({
      success: false,
      message,
      errors: errors ?? null,
    });
  }
}

