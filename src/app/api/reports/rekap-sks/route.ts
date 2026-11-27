import { NextResponse, type NextRequest } from 'next/server';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { AppError, handleApiError, ok, parsePaginationParams } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import { getStudentSksReport, toCsv } from '@/lib/reports/report-queries';

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(['admin', 'dosen']);
    if (session.role === 'dosen' && !session.idDosen) {
      throw new AppError('FORBIDDEN', 'ID dosen tidak ditemukan di sesi.', 403);
    }
    const sp = request.nextUrl.searchParams;
    const periode = sp.get('periode') ?? ACTIVE_PERIODE;
    const format = sp.get('format');
    const { page, pageSize } = parsePaginationParams(
      sp.get('page'),
      sp.get('pageSize'),
      format === 'csv' ? 1000 : 50,
      format === 'csv' ? 2000 : 200
    );
    const result = await getStudentSksReport({
      periode,
      page,
      pageSize,
      q: sp.get('q') ?? undefined,
      idDosenFilter: session.role === 'dosen' ? session.idDosen : undefined,
    });

    if (format === 'csv') {
      const csv = toCsv(
        ['NPM', 'Nama', 'Prodi', 'Semester', 'IPS', 'Batas SKS', 'Total SKS', 'Status KRS', 'Dosen Wali'],
        result.data.map((r) => [
          r.nim,
          r.nama,
          r.prodi,
          r.smt,
          r.ips,
          r.maxSks,
          r.totSks,
          r.status,
          r.dosenWaliNama,
        ])
      );
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="rekap-krs-${periode.replace('/', '-')}.csv"`,
        },
      });
    }

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
