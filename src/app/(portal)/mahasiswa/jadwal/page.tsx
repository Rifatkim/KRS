import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getSession } from '@/lib/auth/session';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';
import { HARI_ORDER, toMinutes } from '@/lib/krs/schedule-utils';

export default async function MahasiswaJadwalPage() {
  const session = await getSession();
  if (!session?.nim) redirect('/login');

  const snapshot = await getStudentKrsSnapshot(session.nim);
  const sorted = [...snapshot.activeItems].sort((a, b) => {
    const dayDiff = (HARI_ORDER[a.hari] ?? 99) - (HARI_ORDER[b.hari] ?? 99);
    if (dayDiff !== 0) return dayDiff;
    return toMinutes(a.jamMul) - toMinutes(b.jamMul);
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Jadwal Kuliah Mahasiswa (Output #3)</h1>
          <p className="text-sm text-muted-foreground">
            {snapshot.mahasiswa.nama} ({snapshot.mahasiswa.nim}) · Periode {snapshot.periode}
          </p>
        </div>
        <Badge className="uppercase">Status KRS: {snapshot.krs.status}</Badge>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Hari</TableHead>
            <TableHead>Waktu</TableHead>
            <TableHead>Ruang</TableHead>
            <TableHead>Kode MK</TableHead>
            <TableHead>Mata Kuliah</TableHead>
            <TableHead>SKS</TableHead>
            <TableHead>Dosen Pengampu</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                Belum ada mata kuliah pada KRS periode ini.
              </TableCell>
            </TableRow>
          ) : (
            sorted.map((item) => (
              <TableRow key={item.idKelas}>
                <TableCell className="font-medium">{item.hari}</TableCell>
                <TableCell className="font-mono">
                  {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)}
                </TableCell>
                <TableCell>{item.ruang}</TableCell>
                <TableCell className="font-mono">{item.kdMk}</TableCell>
                <TableCell>{item.nmMk}</TableCell>
                <TableCell>{item.sks}</TableCell>
                <TableCell>{item.dosenNama}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
