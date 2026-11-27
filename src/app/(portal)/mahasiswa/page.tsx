import { KrsWorkspace } from '@/components/mahasiswa/KrsWorkspace';
import { requirePortalRole } from '@/lib/auth/guard';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export default async function MahasiswaKrsPage() {
  const session = await requirePortalRole('mahasiswa');
  const snapshot = await getStudentKrsSnapshot(session.nim!);
  return <KrsWorkspace initial={snapshot} />;
}
