import type { NextRequest } from 'next/server';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { listAdviseeKrs } from '@/lib/dosen/validation-service';

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(['dosen']);
    if (!session.idDosen) {
      throw new AppError('FORBIDDEN', 'ID dosen tidak ditemukan di sesi.', 403);
    }
    const periode = request.nextUrl.searchParams.get('periode') ?? ACTIVE_PERIODE;
    const data = await listAdviseeKrs(session.idDosen, periode);
    return ok({ data });
  } catch (err) {
    return handleApiError(err);
  }
}
