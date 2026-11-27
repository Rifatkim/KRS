import type { NextRequest } from 'next/server';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import {
  UpdateDosenSchema,
  deleteMasterRecord,
  updateDosen,
} from '@/lib/admin/master-service';
import { requireRole } from '@/lib/auth/guard';

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(['admin']);
    const { id } = await ctx.params;
    const idDosen = Number(id);
    if (!Number.isInteger(idDosen) || idDosen <= 0) {
      throw new AppError('BAD_REQUEST', 'ID dosen tidak valid.', 400);
    }
    const body = await request.json().catch(() => null);
    const input = UpdateDosenSchema.parse(body);
    const updated = await updateDosen(idDosen, input);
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
    const idDosen = Number(id);
    if (!Number.isInteger(idDosen) || idDosen <= 0) {
      throw new AppError('BAD_REQUEST', 'ID dosen tidak valid.', 400);
    }
    await deleteMasterRecord('dosen', idDosen);
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
