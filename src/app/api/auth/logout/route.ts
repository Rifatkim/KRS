import { handleApiError, ok } from '@/lib/api-response';
import { clearSessionCookie } from '@/lib/auth/session';

export async function POST() {
  try {
    await clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleApiError(err);
  }
}
