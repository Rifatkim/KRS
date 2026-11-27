import { KelasManager } from '@/components/admin/KelasManager';
import { listKelas } from '@/lib/admin/kelas-service';
import { listDosen, listMataKuliah } from '@/lib/admin/master-service';
import { requirePortalRole } from '@/lib/auth/guard';

export default async function AdminKelasPage() {
  await requirePortalRole('admin');
  const [kelasRes, mkRes, dosenRes] = await Promise.all([
    listKelas({ page: 1, pageSize: 100 }),
    listMataKuliah({ page: 1, pageSize: 100 }),
    listDosen({ page: 1, pageSize: 100 }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Kelola Kelas & Jadwal (Proses 2.0)</h1>
        <p className="text-sm text-muted-foreground">
          Buka kelas mata kuliah, atur dosen pengampu, ruang, jam, dan kuota peserta.
        </p>
      </div>
      <KelasManager
        kelasList={kelasRes.data}
        mkList={mkRes.data}
        dosenList={dosenRes.data}
      />
    </div>
  );
}
