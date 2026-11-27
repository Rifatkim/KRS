import { redirect } from 'next/navigation';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { ReportsDashboard } from '@/components/reports/ReportsDashboard';
import { getSession } from '@/lib/auth/session';
import {
  getAdvisorApprovalReport,
  getStudentSksReport,
} from '@/lib/reports/report-queries';

export default async function DosenReportsPage() {
  const session = await getSession();
  if (!session?.idDosen) redirect('/login');

  const [sksRes, advisorRes] = await Promise.all([
    getStudentSksReport({
      periode: ACTIVE_PERIODE,
      page: 1,
      pageSize: 100,
      idDosenFilter: session.idDosen,
    }),
    getAdvisorApprovalReport({
      periode: ACTIVE_PERIODE,
      idDosenFilter: session.idDosen,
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
        studentSks={sksRes.data}
        classQuotas={[]}
        advisorApprovals={advisorRes}
        showClassQuota={false}
      />
    </div>
  );
}
