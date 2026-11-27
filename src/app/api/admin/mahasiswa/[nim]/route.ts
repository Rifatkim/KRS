import type { NextRequest } from 'next/server';
import { handleApiError, ok } from '@/lib/api-response';
import {
  UpdateMahasiswaSchema,
  deleteMasterRecord,
  updateMahasiswa,
} from '@/lib/admin/master-service';
import { requireRole } from '@/lib/auth/guard';

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ nim: string }> }
) {
  try {
    await requireRole(['admin']);
    const { nim } = await ctx.params;
    const body = await request.json().catch(() => null);
    const input = UpdateMahasiswaSchema.parse(body);
    const updated = await updateMahasiswa(decodeURIComponent(nim), input);
    return ok({ data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: { params: Promise<{ nim: string }> }
) {
  try {
    await requireRole(['admin']);
    const { nim } = await ctx.params;
    await deleteMasterRecord('mahasiswa', decodeURIComponent(nim));
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
