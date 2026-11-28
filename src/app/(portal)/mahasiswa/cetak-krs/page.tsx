import { BrandEmblem } from '@/components/layout/BrandMark';
import { PrintKrsButton } from '@/components/mahasiswa/PrintKrsButton';
import { requirePortalRole } from '@/lib/auth/guard';
import { getStudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export default async function CetakKrsPage() {
  const session = await requirePortalRole('mahasiswa');
  const snapshot = await getStudentKrsSnapshot(session.nim!);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">
            Kartu Rencana Studi (Output #2)
          </h1>
          <p className="text-xs text-zinc-600">
            Pratinjau dokumen resmi A4. Gunakan tombol cetak untuk mencetak atau menyimpan PDF.
          </p>
        </div>
        <PrintKrsButton />
      </div>

      <article className="rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden print:rounded-none print:border-0 print:shadow-none">
        <div className="h-2 bg-[#8C1515] print:bg-[#8C1515]" />
        <div className="p-6 sm:p-10 flex flex-col gap-6 text-zinc-900">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#8C1515] pb-5">
            <div className="flex items-center gap-3.5">
              <BrandEmblem className="h-12 w-12 shrink-0" />
              <div>
                <h2 className="font-serif-brand text-xl font-bold tracking-tight text-[#8C1515] leading-tight">
                  SISTEM KRS KAMPUS
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Biro Administrasi Akademik &amp; Kemahasiswaan (BAAK)
                </p>
              </div>
            </div>
            <div className="sm:text-right text-xs">
              <p className="font-bold uppercase tracking-wider text-zinc-900">
                Kartu Rencana Studi
              </p>
              <p className="text-zinc-700 font-mono mt-0.5">Periode {snapshot.periode}</p>
              <p className="text-zinc-500 font-mono mt-0.5">
                Tanggal: {snapshot.krs.tgl ?? new Date().toISOString().slice(0, 10)}
              </p>
            </div>
          </div>

          <dl className="rounded-lg border border-zinc-200 bg-[#F5F4F0] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-zinc-300/60 pb-1.5">
              <dt className="text-zinc-600">Nama Mahasiswa</dt>
              <dd className="font-bold text-zinc-900 text-right">{snapshot.mahasiswa.nama}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-300/60 pb-1.5">
              <dt className="text-zinc-600">Program Studi</dt>
              <dd className="font-semibold text-zinc-900 text-right">{snapshot.mahasiswa.prodi}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-300/60 pb-1.5">
              <dt className="text-zinc-600">NPM / NIM</dt>
              <dd className="font-mono font-bold text-zinc-900">{snapshot.mahasiswa.nim}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-300/60 pb-1.5">
              <dt className="text-zinc-600">Semester / IPS</dt>
              <dd className="font-mono font-semibold text-zinc-900 tabular-nums">
                Smt {snapshot.mahasiswa.smt} · IPS {snapshot.mahasiswa.ips}
              </dd>
            </div>
            <div className="flex justify-between gap-2 pt-0.5">
              <dt className="text-zinc-600">Status KRS</dt>
              <dd className="rounded-md bg-zinc-200 px-2 py-0.5 text-[11px] font-bold uppercase text-zinc-800">
                {snapshot.krs.status}
              </dd>
            </div>
            <div className="flex justify-between gap-2 pt-0.5">
              <dt className="text-zinc-600">Dosen Wali</dt>
              <dd className="font-semibold text-zinc-900 text-right">
                {snapshot.mahasiswa.dosenWaliNama}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
              Daftar Mata Kuliah Diambil
            </h3>
            <div className="overflow-x-auto rounded-lg border border-zinc-200">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F7F7] border-b border-zinc-200 text-zinc-700">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold w-10">No</th>
                    <th className="px-3 py-2.5 text-left font-semibold w-24">Kode MK</th>
                    <th className="px-3 py-2.5 text-left font-semibold">
                      Mata Kuliah, Jadwal &amp; Dosen
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold w-14">SKS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {snapshot.activeItems.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-zinc-500">
                        Belum ada mata kuliah diambil.
                      </td>
                    </tr>
                  ) : (
                    snapshot.activeItems.map((item, idx) => (
                      <tr key={item.idKelas} className="align-top">
                        <td className="px-3 py-3 font-mono text-zinc-600 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-[#8C1515]">
                          {item.kdMk}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-zinc-900">{item.nmMk}</p>
                          <p className="mt-1 text-xs text-zinc-600 font-mono">
                            Jadwal: {item.hari}, {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)}{' '}
                            · Ruang: {item.ruang}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-600">Dosen: {item.dosenNama}</p>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-zinc-900 tabular-nums">
                          {item.sks}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-zinc-200 bg-[#F7F7F7] p-4 text-xs">
            <div>
              <p className="text-zinc-600">Total SKS Diambil</p>
              <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-zinc-900">
                {snapshot.krs.totSks} SKS
              </p>
            </div>
            <div>
              <p className="text-zinc-600">Batas Maksimal (IPS {snapshot.mahasiswa.ips})</p>
              <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-zinc-900">
                {snapshot.mahasiswa.maxSks} SKS
              </p>
            </div>
            <div>
              <p className="text-zinc-600">Sisa Alokasi SKS</p>
              <p className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#147D6F]">
                {snapshot.krs.sisaSks} SKS
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
            <div className="flex flex-col items-center">
              <p className="text-zinc-600">Menyetujui, Dosen Wali</p>
              <div className="h-16" />
              <p className="font-bold text-zinc-900 border-b border-zinc-400 pb-0.5 px-3">
                {snapshot.mahasiswa.dosenWaliNama}
              </p>
              <p className="mt-1 font-mono text-zinc-600">
                NIDN. {snapshot.mahasiswa.dosenWaliNidn}
              </p>
            </div>
            <div className="flex flex-col items-center">
              <p className="text-zinc-600">Mahasiswa,</p>
              <div className="h-16" />
              <p className="font-bold text-zinc-900 border-b border-zinc-400 pb-0.5 px-3">
                {snapshot.mahasiswa.nama}
              </p>
              <p className="mt-1 font-mono text-zinc-600">NPM. {snapshot.mahasiswa.nim}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
