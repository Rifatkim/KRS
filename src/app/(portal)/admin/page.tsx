import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAdminOverviewCounts } from '@/lib/admin/master-service';
import { requirePortalRole } from '@/lib/auth/guard';

export default async function AdminDashboardPage() {
  await requirePortalRole('admin');
  const counts = await getAdminOverviewCounts();

  const stats = [
    { label: 'Total Dosen', value: counts.totalDosen, href: '/admin/master' },
    { label: 'Total Mahasiswa', value: counts.totalMahasiswa, href: '/admin/master' },
    { label: 'Mata Kuliah', value: counts.totalMataKuliah, href: '/admin/master' },
    { label: 'Kelas Dibuka', value: counts.totalKelas, href: '/admin/kelas' },
    { label: 'KRS Menunggu Validasi', value: counts.krsDiajukan, href: '/admin/laporan' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard Admin Akademik</h1>
        <p className="text-sm text-muted-foreground">
          Kelola data master, jadwal kelas, dan laporan KRS kampus.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((item) => (
          <Link key={item.label} href={item.href}>
            <Card className="btn-press hover:border-[#8C1515]/50 hover:shadow-xs transition-all">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900">
                  {item.value}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
