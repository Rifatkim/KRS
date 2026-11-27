import { MasterManager } from '@/components/admin/MasterManager';
import {
  listDosen,
  listMahasiswa,
  listMataKuliah,
} from '@/lib/admin/master-service';
import { requirePortalRole } from '@/lib/auth/guard';

export default async function AdminMasterPage() {
  await requirePortalRole('admin');
  const [dosenRes, mhsRes, mkRes] = await Promise.all([
    listDosen({ page: 1, pageSize: 100 }),
    listMahasiswa({ page: 1, pageSize: 100 }),
    listMataKuliah({ page: 1, pageSize: 100 }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Kelola Data Master (Proses 1.0)</h1>
        <p className="text-sm text-muted-foreground">
          Pembuatan Mahasiswa dan Dosen otomatis membentuk akun login pada tabel Pengguna.
        </p>
      </div>
      <MasterManager
        dosenList={dosenRes.data}
        mahasiswaList={mhsRes.data}
        mataKuliahList={mkRes.data}
      />
    </div>
  );
}
