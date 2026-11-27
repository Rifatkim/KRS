import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { ReportsDashboard } from '@/components/reports/ReportsDashboard';
import { parsePaginationParams } from '@/lib/api-response';
import { requirePortalRole } from '@/lib/auth/guard';
import {
  getAdvisorApprovalReport,
  getStudentSksReport,
} from '@/lib/reports/report-queries';

export default async function DosenReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const session = await requirePortalRole('dosen');
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const { page, pageSize } = parsePaginationParams(sp.page, 25, 25);

  const [sksRes, advisorRes] = await Promise.all([
    getStudentSksReport({
      periode: ACTIVE_PERIODE,
      page,
      pageSize,
      q: query || undefined,
      idDosenFilter: session.idDosen!,
    }),
    getAdvisorApprovalReport({
      periode: ACTIVE_PERIODE,
      idDosenFilter: session.idDosen!,
    }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Laporan Bimbingan Dosen Wali</h1>
        <p className="text-sm text-muted-foreground">
          Periode {ACTIVE_PERIODE} — Rekap KRS & SKS mahasiswa bimbingan Anda.
        </p>
      </div>
      <ReportsDashboard
        periode={ACTIVE_PERIODE}
        query={query}
        studentSks={sksRes}
        classQuotas={{
          data: [],
          pagination: { page: 1, pageSize: 25, totalItems: 0, totalPages: 1 },
        }}
        advisorApprovals={advisorRes}
        showClassQuota={false}
      />
    </div>
  );
}
