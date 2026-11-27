import type { NextRequest } from 'next/server';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import {
  LoginInputSchema,
  authenticateUser,
  getRedirectPathByRole,
} from '@/lib/auth/login-service';
import {
  checkLoginRateLimit,
  resetLoginRateLimit,
} from '@/lib/auth/rate-limit';
import { setSessionCookie, signSessionToken } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = LoginInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { identifier, password } = parsed.data;
    const forwarded = request.headers.get('x-forwarded-for');
    const ip =
      forwarded?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'local';
    const rateKey = `${ip}:${identifier}`;

    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      throw new AppError(
        'RATE_LIMITED',
        `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        429,
        { retryAfterSec: rate.retryAfterSec }
      );
    }

    const session = await authenticateUser(identifier, password);
    resetLoginRateLimit(rateKey);

    const token = await signSessionToken(session);
    await setSessionCookie(token);

    return ok({
      user: session,
      redirectTo: getRedirectPathByRole(session.role),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
