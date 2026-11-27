import type { NextRequest } from 'next/server';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { MutateKrsItemSchema, mutateKrsItem } from '@/lib/krs/krs-transaction';

export async function POST(request: NextRequest) {
  try {
    const session = await requireRole(['mahasiswa']);
    if (!session.nim) {
      throw new AppError('FORBIDDEN', 'NPM mahasiswa tidak ditemukan di sesi.', 403);
    }
    const body = await request.json().catch(() => null);
    const input = MutateKrsItemSchema.parse(body);
    const snapshot = await mutateKrsItem({
      nim: session.nim,
      idKelas: input.idKelas,
      action: input.action,
      periode: input.periode,
    });
    return ok(snapshot);
  } catch (err) {
    return handleApiError(err);
  }
}
