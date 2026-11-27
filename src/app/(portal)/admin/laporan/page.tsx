import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { ReportsDashboard } from '@/components/reports/ReportsDashboard';
import { parsePaginationParams } from '@/lib/api-response';
import { requirePortalRole } from '@/lib/auth/guard';
import {
  getAdvisorApprovalReport,
  getClassQuotaReport,
  getStudentSksReport,
} from '@/lib/reports/report-queries';

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requirePortalRole('admin');
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const { page, pageSize } = parsePaginationParams(sp.page, 25, 25);

  const [sksRes, kelasRes, advisorRes] = await Promise.all([
    getStudentSksReport({
      periode: ACTIVE_PERIODE,
      page,
      pageSize,
      q: query || undefined,
    }),
    getClassQuotaReport({
      periode: ACTIVE_PERIODE,
      page,
      pageSize,
      q: query || undefined,
    }),
    getAdvisorApprovalReport({ periode: ACTIVE_PERIODE }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Laporan Akademik KRS (Proses 6.0)</h1>
        <p className="text-sm text-muted-foreground">
          Periode {ACTIVE_PERIODE} — Rekap SKS mahasiswa, kuota kelas, dan persetujuan dosen wali.
        </p>
      </div>
      <ReportsDashboard
        periode={ACTIVE_PERIODE}
        query={query}
        studentSks={sksRes}
        classQuotas={kelasRes}
        advisorApprovals={advisorRes}
      />
    </div>
  );
}
