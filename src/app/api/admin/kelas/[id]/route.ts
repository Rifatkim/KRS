import type { NextRequest } from 'next/server';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import {
  UpdateKelasSchema,
  deleteKelas,
  updateKelas,
} from '@/lib/admin/kelas-service';
import { requireRole } from '@/lib/auth/guard';

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(['admin']);
    const { id } = await ctx.params;
    const idKelas = Number(id);
    if (!Number.isInteger(idKelas) || idKelas <= 0) {
      throw new AppError('BAD_REQUEST', 'ID kelas tidak valid.', 400);
    }
    const body = await request.json().catch(() => null);
    const input = UpdateKelasSchema.parse(body);
    const updated = await updateKelas(idKelas, input);
    return ok({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(['admin']);
    const { id } = await ctx.params;
    const idKelas = Number(id);
    if (!Number.isInteger(idKelas) || idKelas <= 0) {
      throw new AppError('BAD_REQUEST', 'ID kelas tidak valid.', 400);
    }
    await deleteKelas(idKelas);
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
