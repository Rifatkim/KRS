import type { NextRequest } from 'next/server';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(['mahasiswa']);
    if (!session.nim) {
      throw new AppError('FORBIDDEN', 'NPM mahasiswa tidak ditemukan di sesi.', 403);
    }
    const periode = request.nextUrl.searchParams.get('periode') ?? ACTIVE_PERIODE;
    const snapshot = await getStudentKrsSnapshot(session.nim, periode);
    return ok(snapshot);
  } catch (err) {
    return handleApiError(err);
  }
}
