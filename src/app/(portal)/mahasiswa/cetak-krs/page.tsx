import { redirect } from 'next/navigation';
import { PrintKrsButton } from '@/components/mahasiswa/PrintKrsButton';
import { getSession } from '@/lib/auth/session';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export default async function CetakKrsPage() {
  const session = await getSession();
  if (!session?.nim) redirect('/login');

  const snapshot = await getStudentKrsSnapshot(session.nim);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">Kartu Rencana Studi (Output #2)</h1>
          <p className="text-sm text-muted-foreground">
            Gunakan tombol cetak untuk mencetak atau menyimpan sebagai PDF.
          </p>
        </div>
        <PrintKrsButton />
      </div>

      <article className="rounded-lg border bg-white p-6 text-black print:border-0 print:p-0">
        <div className="border-b-2 border-black pb-3 text-center">
          <h2 className="text-lg font-bold uppercase">Kartu Rencana Studi (KRS)</h2>
          <p className="text-sm">Periode Akademik {snapshot.periode}</p>
        </div>

        <dl className="my-4 grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="font-medium">NPM / NIM</dt>
            <dd className="font-mono">{snapshot.mahasiswa.nim}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium">Program Studi</dt>
            <dd>{snapshot.mahasiswa.prodi}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium">Nama Mahasiswa</dt>
            <dd>{snapshot.mahasiswa.nama}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium">Semester / IPS</dt>
            <dd>
              Smt {snapshot.mahasiswa.smt} / IPS {snapshot.mahasiswa.ips}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium">Dosen Wali</dt>
            <dd>{snapshot.mahasiswa.dosenWaliNama}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-medium">Status KRS</dt>
            <dd className="uppercase font-semibold">{snapshot.krs.status}</dd>
          </div>
        </dl>

        <table className="w-full border-collapse border border-black text-sm">
          <thead>
            <tr className="bg-neutral-100">
              <th className="border border-black px-2 py-1 text-left">No</th>
              <th className="border border-black px-2 py-1 text-left">Kode MK</th>
              <th className="border border-black px-2 py-1 text-left">Mata Kuliah</th>
              <th className="border border-black px-2 py-1 text-center">SKS</th>
              <th className="border border-black px-2 py-1 text-left">Jadwal & Ruang</th>
              <th className="border border-black px-2 py-1 text-left">Dosen</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.activeItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="border border-black px-2 py-3 text-center">
                  Belum ada mata kuliah diambil.
                </td>
              </tr>
            ) : (
              snapshot.activeItems.map((item, idx) => (
                <tr key={item.idKelas}>
                  <td className="border border-black px-2 py-1">{idx + 1}</td>
                  <td className="border border-black px-2 py-1 font-mono">{item.kdMk}</td>
                  <td className="border border-black px-2 py-1">{item.nmMk}</td>
                  <td className="border border-black px-2 py-1 text-center">{item.sks}</td>
                  <td className="border border-black px-2 py-1">
                    {item.hari}, {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)} ({item.ruang})
                  </td>
                  <td className="border border-black px-2 py-1">{item.dosenNama}</td>
                </tr>
              ))
            )}
            <tr className="font-semibold">
              <td colSpan={3} className="border border-black px-2 py-1 text-right">
                Total SKS Diambil (Maks: {snapshot.mahasiswa.maxSks} SKS)
              </td>
              <td className="border border-black px-2 py-1 text-center">
                {snapshot.krs.totSks}
              </td>
              <td colSpan={2} className="border border-black px-2 py-1" />
            </tr>
          </tbody>
        </table>

        <div className="mt-10 grid grid-cols-2 gap-8 text-center text-sm">
          <div>
            <p>Mengetahui,</p>
            <p>Dosen Wali</p>
            <div className="h-16" />
            <p className="font-medium underline">{snapshot.mahasiswa.dosenWaliNama}</p>
            <p className="text-xs">NIDN: {snapshot.mahasiswa.dosenWaliNidn}</p>
          </div>
          <div>
            <p>Tanggal Cetak: {snapshot.krs.tgl ?? new Date().toISOString().slice(0, 10)}</p>
            <p>Mahasiswa</p>
            <div className="h-16" />
            <p className="font-medium underline">{snapshot.mahasiswa.nama}</p>
            <p className="text-xs">NPM: {snapshot.mahasiswa.nim}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
