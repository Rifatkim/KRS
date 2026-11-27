import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { ReportsDashboard } from '@/components/reports/ReportsDashboard';
import {
  getAdvisorApprovalReport,
  getClassQuotaReport,
  getStudentSksReport,
} from '@/lib/reports/report-queries';

export default async function AdminReportsPage() {
  const [sksRes, kelasRes, advisorRes] = await Promise.all([
    getStudentSksReport({ periode: ACTIVE_PERIODE, page: 1, pageSize: 100 }),
    getClassQuotaReport({ periode: ACTIVE_PERIODE, page: 1, pageSize: 100 }),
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
        studentSks={sksRes.data}
        classQuotas={kelasRes.data}
        advisorApprovals={advisorRes}
      />
    </div>
  );
}
