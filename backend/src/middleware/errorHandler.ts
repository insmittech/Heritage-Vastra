import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response<ApiErrorPayload>): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API endpoint does not exist.',
    },
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorPayload>,
  _next: NextFunction
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: err.flatten().fieldErrors,
      },
    });
    return;
  }

  if (err instanceof Error && err.message.includes('Unsupported file type')) {
    res.status(400).json({
      error: {
        code: 'INVALID_FILE_TYPE',
        message: err.message,
      },
    });
    return;
  }

  const message = err instanceof Error ? err.message : '';
  if (
    message.includes('Environment variable not found: DATABASE_URL') ||
    message.includes("Can't reach database server")
  ) {
    res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message:
          'PostgreSQL database is not configured or unreachable. Set DATABASE_URL in backend/.env and run migrations.',
      },
    });
    return;
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}
