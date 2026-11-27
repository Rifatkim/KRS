import { redirect } from 'next/navigation';
import { ValidationQueue } from '@/components/dosen/ValidationQueue';
import { getSession } from '@/lib/auth/session';
import { listAdviseeKrs } from '@/lib/dosen/validation-service';

export default async function DosenValidationPage() {
  const session = await getSession();
  if (!session?.idDosen) redirect('/login');

  const advisees = await listAdviseeKrs(session.idDosen);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Validasi KRS Bimbingan (Proses 4.0)</h1>
        <p className="text-sm text-muted-foreground">
          Tinjau dan setujui atau tolak pengajuan KRS mahasiswa perwalian Anda.
        </p>
      </div>
      <ValidationQueue initial={advisees} />
    </div>
  );
}
