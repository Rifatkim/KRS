'use client';

import { useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { PaginatedResult } from '@/lib/admin/master-schemas';
import type {
  AdvisorApprovalReportRow,
  ClassQuotaReportRow,
  StudentSksReportRow,
} from '@/lib/reports/report-queries';

function PaginationBar({
  pagination,
  onPageChange,
}: {
  pagination: { page: number; totalPages: number; totalItems: number };
  onPageChange: (nextPage: number) => void;
}) {
  return (
    <div className="flex items-center justify-between text-xs text-muted-foreground print:hidden">
      <span>
        Halaman {pagination.page} dari {pagination.totalPages} ({pagination.totalItems} data)
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          Sebelumnya
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Berikutnya
        </Button>
      </div>
    </div>
  );
}

export function ReportsDashboard({
  periode,
  query,
  studentSks,
  classQuotas,
  advisorApprovals,
  showClassQuota = true,
}: {
  periode: string;
  query: string;
  studentSks: PaginatedResult<StudentSksReportRow>;
  classQuotas: PaginatedResult<ClassQuotaReportRow>;
  advisorApprovals: AdvisorApprovalReportRow[];
  showClassQuota?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchInput, setSearchInput] = useState(query);

  function navigateWithParams(nextQ: string, nextPage: number) {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set('q', nextQ.trim());
    if (nextPage > 1) sp.set('page', String(nextPage));
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    navigateWithParams(searchInput, 1);
  }

  const csvQuery = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : '';

  return (
    <Tabs defaultValue="rekap-sks" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <TabsList>
          <TabsTrigger value="rekap-sks">Rekap SKS Mahasiswa (#4)</TabsTrigger>
          {showClassQuota && (
            <TabsTrigger value="peserta-kelas">Peserta & Kuota Kelas (#5)</TabsTrigger>
          )}
          <TabsTrigger value="persetujuan-dosen">Persetujuan Dosen Wali (#6)</TabsTrigger>
        </TabsList>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              placeholder="Cari NPM, nama, MK, ruang..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="h-8 w-56"
            />
            <Button type="submit" size="sm" variant="outline">
              Cari
            </Button>
            {query && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearchInput('');
                  navigateWithParams('', 1);
                }}
              >
                Reset
              </Button>
            )}
          </form>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            Cetak Laporan
          </Button>
        </div>
      </div>

      <TabsContent value="rekap-sks" className="flex flex-col gap-3">
        <div className="flex justify-end print:hidden">
          <a
            href={`/api/reports/rekap-sks?periode=${encodeURIComponent(periode)}&format=csv${csvQuery}`}
            className="text-sm underline"
          >
            Unduh CSV Rekap SKS
          </a>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NPM</TableHead>
              <TableHead>Nama Mahasiswa</TableHead>
              <TableHead>Prodi / Smt</TableHead>
              <TableHead>IPS</TableHead>
              <TableHead>SKS Diambil / Batas</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Dosen Wali</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {studentSks.data.map((r) => (
              <TableRow key={r.nim}>
                <TableCell className="font-mono">{r.nim}</TableCell>
                <TableCell>{r.nama}</TableCell>
                <TableCell>
                  {r.prodi} (Smt {r.smt})
                </TableCell>
                <TableCell>{r.ips}</TableCell>
                <TableCell>
                  {r.totSks} / {r.maxSks} SKS
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="uppercase">
                    {r.status}
                  </Badge>
                </TableCell>
                <TableCell>{r.dosenWaliNama}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <PaginationBar
          pagination={studentSks.pagination}
          onPageChange={(p) => navigateWithParams(query, p)}
        />
      </TabsContent>

      {showClassQuota && (
        <TabsContent value="peserta-kelas" className="flex flex-col gap-3">
          <div className="flex justify-end print:hidden">
            <a
              href={`/api/reports/peserta-kelas?periode=${encodeURIComponent(periode)}&format=csv${csvQuery}`}
              className="text-sm underline"
            >
              Unduh CSV Kuota Kelas
            </a>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode & Mata Kuliah</TableHead>
                <TableHead>Dosen</TableHead>
                <TableHead>Jadwal & Ruang</TableHead>
                <TableHead>Terisi / Kuota</TableHead>
                <TableHead>Sisa</TableHead>
                <TableHead className="text-right">Peserta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classQuotas.data.map((c) => (
                <TableRow key={c.idKelas}>
                  <TableCell>
                    <div className="font-medium">{c.nmMk}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {c.kdMk} · Kelas #{c.idKelas} ({c.sks} SKS)
                    </div>
                  </TableCell>
                  <TableCell>{c.dosenNama}</TableCell>
                  <TableCell>
                    {c.hari}, {c.jamMul.slice(0, 5)}–{c.jamSel.slice(0, 5)} ({c.ruang})
                  </TableCell>
                  <TableCell>
                    {c.terisi} / {c.kuota} ({c.persenTerisi}%)
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.sisaKuota === 0 ? 'destructive' : 'secondary'}>
                      {c.sisaKuota}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Dialog>
                      <DialogTrigger render={<Button variant="outline" size="sm" />}>
                        Daftar ({c.peserta.length})
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>
                            Peserta {c.nmMk} (Kelas #{c.idKelas})
                          </DialogTitle>
                          <DialogDescription>
                            Periode {periode} · Terisi {c.terisi} dari {c.kuota}
                          </DialogDescription>
                        </DialogHeader>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>NPM</TableHead>
                              <TableHead>Nama</TableHead>
                              <TableHead>Prodi</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {c.peserta.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={3} className="text-center text-muted-foreground">
                                  Belum ada peserta aktif.
                                </TableCell>
                              </TableRow>
                            ) : (
                              c.peserta.map((p) => (
                                <TableRow key={p.nim}>
                                  <TableCell className="font-mono">{p.nim}</TableCell>
                                  <TableCell>{p.nama}</TableCell>
                                  <TableCell>{p.prodi}</TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PaginationBar
            pagination={classQuotas.pagination}
            onPageChange={(p) => navigateWithParams(query, p)}
          />
        </TabsContent>
      )}

      <TabsContent value="persetujuan-dosen" className="flex flex-col gap-3">
        <div className="flex justify-end print:hidden">
          <a
            href={`/api/reports/persetujuan-dosen?periode=${encodeURIComponent(periode)}&format=csv`}
            className="text-sm underline"
          >
            Unduh CSV Persetujuan Dosen
          </a>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NIDN</TableHead>
              <TableHead>Nama Dosen Wali</TableHead>
              <TableHead>Total Bimbingan</TableHead>
              <TableHead>Disetujui</TableHead>
              <TableHead>Diajukan</TableHead>
              <TableHead>Ditolak</TableHead>
              <TableHead>Draft</TableHead>
              <TableHead>Belum Isi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {advisorApprovals.map((a) => (
              <TableRow key={a.idDosen}>
                <TableCell className="font-mono">{a.nidn}</TableCell>
                <TableCell>{a.namaDosen}</TableCell>
                <TableCell>{a.totalBimbingan}</TableCell>
                <TableCell>{a.disetujui}</TableCell>
                <TableCell>{a.diajukan}</TableCell>
                <TableCell>{a.ditolak}</TableCell>
                <TableCell>{a.draft}</TableCell>
                <TableCell>{a.belumIsi}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
    </Tabs>
  );
}
