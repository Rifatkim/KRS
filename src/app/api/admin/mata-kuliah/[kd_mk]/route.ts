import type { NextRequest } from 'next/server';
import { handleApiError, ok } from '@/lib/api-response';
import {
  UpdateMataKuliahSchema,
  deleteMasterRecord,
  updateMataKuliah,
} from '@/lib/admin/master-service';
import { requireRole } from '@/lib/auth/guard';

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ kd_mk: string }> }
) {
  try {
    await requireRole(['admin']);
    const { kd_mk } = await ctx.params;
    const body = await request.json().catch(() => null);
    const input = UpdateMataKuliahSchema.parse(body);
    const updated = await updateMataKuliah(decodeURIComponent(kd_mk), input);
    return ok({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ kd_mk: string }> }
) {
  try {
    await requireRole(['admin']);
    const { kd_mk } = await ctx.params;
    await deleteMasterRecord('mata_kuliah', decodeURIComponent(kd_mk));
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
