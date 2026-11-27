import { NextResponse } from 'next/server';
import { ZodError, z } from 'zod';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'QUOTA_EXCEEDED'
  | 'SCHEDULE_CONFLICT'
  | 'DUPLICATE_COURSE'
  | 'SKS_LIMIT_EXCEEDED'
  | 'KRS_LOCKED'
  | 'INVALID_CREDENTIALS'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

/**
 * Error domain terstruktur agar setiap Route Handler mengembalikan status dan kode error konsisten.
 */
export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function ok<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function fail(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: unknown
): NextResponse<ApiErrorBody> {
  const error: ApiErrorBody['error'] =
    details !== undefined ? { code, message, details } : { code, message };
  return NextResponse.json({ error }, { status });
}

export function handleApiError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) {
    return fail(err.code, err.message, err.status, err.details);
  }

  if (err instanceof ZodError) {
    return fail('VALIDATION_ERROR', 'Data input tidak valid.', 422, z.flattenError(err));
  }

  console.error('[API_INTERNAL_ERROR]', err);
  return fail('INTERNAL_ERROR', 'Terjadi kesalahan internal pada server.', 500);
}
