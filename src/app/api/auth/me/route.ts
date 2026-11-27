import { handleApiError, ok } from '@/lib/api-response';
import { requireSession } from '@/lib/auth/guard';

export async function GET() {
  try {
    const session = await requireSession();
    return ok({ user: session });
  } catch (err) {
    return handleApiError(err);
  }
}
