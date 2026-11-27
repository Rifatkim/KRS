import { redirect } from 'next/navigation';
import { KrsWorkspace } from '@/components/mahasiswa/KrsWorkspace';
import { getSession } from '@/lib/auth/session';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export default async function MahasiswaKrsPage() {
  const session = await getSession();
  if (!session?.nim) redirect('/login');

  const snapshot = await getStudentKrsSnapshot(session.nim);
  return <KrsWorkspace initial={snapshot} />;
}
