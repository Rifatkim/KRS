import type { NextRequest } from 'next/server';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import {
  ValidateKrsSchema,
  validateAdviseeKrs,
} from '@/lib/dosen/validation-service';

export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ id_krs: string }> }
) {
  try {
    const session = await requireRole(['dosen']);
    if (!session.idDosen) {
      throw new AppError('FORBIDDEN', 'ID dosen tidak ditemukan di sesi.', 403);
    }
    const { id_krs } = await ctx.params;
    const idKrs = Number(id_krs);
    if (!Number.isInteger(idKrs) || idKrs <= 0) {
      throw new AppError('BAD_REQUEST', 'ID KRS tidak valid.', 400);
    }

    const body = await request.json().catch(() => null);
    const { decision } = ValidateKrsSchema.parse(body);

    const updated = await validateAdviseeKrs({
      idDosen: session.idDosen,
      idKrs,
      decision,
    });
    return ok({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
