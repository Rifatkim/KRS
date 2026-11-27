'use client';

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
  AdvisorApprovalReportRow,
  ClassQuotaReportRow,
  StudentSksReportRow,
} from '@/lib/reports/report-queries';

export function ReportsDashboard({
  periode,
  studentSks,
  classQuotas,
  advisorApprovals,
  showClassQuota = true,
}: {
  periode: string;
  studentSks: StudentSksReportRow[];
  classQuotas: ClassQuotaReportRow[];
  advisorApprovals: AdvisorApprovalReportRow[];
  showClassQuota?: boolean;
}) {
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
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          Cetak Laporan
        </Button>
      </div>

      <TabsContent value="rekap-sks" className="flex flex-col gap-3">
        <div className="flex justify-end print:hidden">
          <a
            href={`/api/reports/rekap-sks?periode=${encodeURIComponent(periode)}&format=csv`}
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
            {studentSks.map((r) => (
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
      </TabsContent>

      {showClassQuota && (
        <TabsContent value="peserta-kelas" className="flex flex-col gap-3">
          <div className="flex justify-end print:hidden">
            <a
              href={`/api/reports/peserta-kelas?periode=${encodeURIComponent(periode)}&format=csv`}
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
              {classQuotas.map((c) => (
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
