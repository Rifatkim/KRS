import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { submitStudentKrs } from '@/lib/krs/krs-transaction';

const SubmitSchema = z.object({
  periode: z.string().trim().min(4).max(10).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireRole(['mahasiswa']);
    if (!session.nim) {
      throw new AppError('FORBIDDEN', 'NPM mahasiswa tidak ditemukan di sesi.', 403);
    }
    const raw = await request.json().catch(() => ({}));
    const { periode } = SubmitSchema.parse(raw ?? {});
    if (periode && periode !== ACTIVE_PERIODE) {
      throw new AppError('BAD_REQUEST', 'Periode KRS tidak aktif.', 400);
    }
    const snapshot = await submitStudentKrs(session.nim, ACTIVE_PERIODE);
    return ok(snapshot);
  } catch (err) {
    return handleApiError(err);
  }
}
