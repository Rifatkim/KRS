'use client';

import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { MataKuliahRow } from '@/db/schema';
import type { DosenSummary, MahasiswaSummary } from '@/lib/admin/master-service';
import { DosenPanel } from './DosenPanel';
import { MahasiswaPanel } from './MahasiswaPanel';
import { MataKuliahPanel } from './MataKuliahPanel';

export function MasterManager({
  dosenList,
  mahasiswaList,
  mataKuliahList,
}: {
  dosenList: DosenSummary[];
  mahasiswaList: MahasiswaSummary[];
  mataKuliahList: MataKuliahRow[];
}) {
  const router = useRouter();
  const refresh = () => router.refresh();

  return (
    <Tabs defaultValue="mahasiswa" className="flex flex-col gap-4">
      <TabsList>
        <TabsTrigger value="mahasiswa">Mahasiswa ({mahasiswaList.length})</TabsTrigger>
        <TabsTrigger value="dosen">Dosen ({dosenList.length})</TabsTrigger>
        <TabsTrigger value="mk">Mata Kuliah ({mataKuliahList.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="mahasiswa">
        <MahasiswaPanel items={mahasiswaList} dosenList={dosenList} onChanged={refresh} />
      </TabsContent>
      <TabsContent value="dosen">
        <DosenPanel items={dosenList} onChanged={refresh} />
      </TabsContent>
      <TabsContent value="mk">
        <MataKuliahPanel items={mataKuliahList} onChanged={refresh} />
      </TabsContent>
    </Tabs>
  );
}
