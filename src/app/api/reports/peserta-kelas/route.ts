import { NextResponse, type NextRequest } from 'next/server';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { handleApiError, ok, parsePaginationParams } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { getClassQuotaReport, toCsv } from '@/lib/reports/report-queries';

export async function GET(request: NextRequest) {
  try {
    await requireRole(['admin']);
    const sp = request.nextUrl.searchParams;
    const periode = sp.get('periode') ?? ACTIVE_PERIODE;
    const format = sp.get('format');
    const { page, pageSize } = parsePaginationParams(
      sp.get('page'),
      sp.get('pageSize'),
      format === 'csv' ? 1000 : 50,
      format === 'csv' ? 2000 : 200
    );
    const result = await getClassQuotaReport({
      periode,
      page,
      pageSize,
      q: sp.get('q') ?? undefined,
    });

    if (format === 'csv') {
      const csv = toCsv(
        ['ID Kelas', 'Kode MK', 'Mata Kuliah', 'SKS', 'Dosen', 'Jadwal', 'Ruang', 'Kuota', 'Terisi', 'Sisa Kuota'],
        result.data.map((r) => [
          r.idKelas,
          r.kdMk,
          r.nmMk,
          r.sks,
          r.dosenNama,
          `${r.hari} ${r.jamMul.slice(0, 5)}-${r.jamSel.slice(0, 5)}`,
          r.ruang,
          r.kuota,
          r.terisi,
          r.sisaKuota,
        ])
      );
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="peserta-kuota-kelas-${periode.replace('/', '-')}.csv"`,
        },
      });
    }

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
