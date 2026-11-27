import type { NextRequest } from 'next/server';
import { handleApiError, ok, parsePaginationParams } from '@/lib/api-response';
import {
  CreateMahasiswaSchema,
  createMahasiswaWithAccount,
  listMahasiswa,
} from '@/lib/admin/master-service';
import { requireRole } from '@/lib/auth/guard';

export async function GET(request: NextRequest) {
  try {
    await requireRole(['admin']);
    const sp = request.nextUrl.searchParams;
    const { page, pageSize } = parsePaginationParams(sp.get('page'), sp.get('pageSize'));
    const result = await listMahasiswa({
      page,
      pageSize,
      q: sp.get('q') ?? undefined,
    });
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireRole(['admin']);
    const body = await request.json().catch(() => null);
    const input = CreateMahasiswaSchema.parse(body);
    const created = await createMahasiswaWithAccount(input);
    return ok({ data: created }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
