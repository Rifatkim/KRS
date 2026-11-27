import { NextResponse, type NextRequest } from 'next/server';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { AppError, handleApiError, ok } from '@/lib/api-response';
import { requireRole } from '@/lib/auth/guard';
import {
  getAdvisorApprovalReport,
  toCsv,
} from '@/lib/reports/report-queries';

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(['admin', 'dosen']);
    if (session.role === 'dosen' && !session.idDosen) {
      throw new AppError('FORBIDDEN', 'ID dosen tidak ditemukan di sesi.', 403);
    }
    const sp = request.nextUrl.searchParams;
    const periode = sp.get('periode') ?? ACTIVE_PERIODE;
    const format = sp.get('format');
    const data = await getAdvisorApprovalReport({
      periode,
      idDosenFilter: session.role === 'dosen' ? session.idDosen : undefined,
    });

    if (format === 'csv') {
      const csv = toCsv(
        ['NIDN', 'Nama Dosen', 'Total Bimbingan', 'Disetujui', 'Diajukan', 'Ditolak', 'Draft', 'Belum Isi'],
        data.map((r) => [
          r.nidn,
          r.namaDosen,
          r.totalBimbingan,
          r.disetujui,
          r.diajukan,
          r.ditolak,
          r.draft,
          r.belumIsi,
        ])
      );
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="persetujuan-dosen-${periode.replace('/', '-')}.csv"`,
        },
      });
    }

    return ok({ data });
  } catch (err) {
    return handleApiError(err);
  }
}
