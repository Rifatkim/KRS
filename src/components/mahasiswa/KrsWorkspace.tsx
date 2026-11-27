'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { StudentKrsSnapshot } from '@/lib/krs/krs-transaction';

export function KrsWorkspace({ initial }: { initial: StudentKrsSnapshot }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<StudentKrsSnapshot>(initial);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const isLocked =
    snapshot.krs.status === 'diajukan' || snapshot.krs.status === 'disetujui';
  const activeIds = new Set(snapshot.activeItems.map((i) => i.idKelas));

  async function mutateItem(idKelas: number, action: 'add' | 'cancel') {
    setErrorBanner(null);
    setBusyId(idKelas);
    try {
      const res = await fetch('/api/krs/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idKelas, action, periode: snapshot.periode }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json?.error?.message ?? 'Gagal memperbarui KRS.';
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }
      setSnapshot(json);
      toast.success(
        action === 'add' ? 'Kelas ditambahkan ke KRS.' : 'Kelas dibatalkan dari KRS.'
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmitKrs() {
    setErrorBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/krs/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periode: snapshot.periode }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json?.error?.message ?? 'Gagal mengajukan KRS.';
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }
      setSnapshot(json);
      setConfirmOpen(false);
      toast.success('KRS berhasil diajukan ke Dosen Wali.');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Mahasiswa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-semibold">{snapshot.mahasiswa.nama}</p>
            <p className="text-xs text-muted-foreground font-mono">
              {snapshot.mahasiswa.nim} · {snapshot.mahasiswa.prodi} (Smt {snapshot.mahasiswa.smt})
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">IPS & Batas SKS</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{snapshot.mahasiswa.maxSks} SKS</p>
            <p className="text-xs text-muted-foreground">
              IPS: {snapshot.mahasiswa.ips} · Sisa jatah: {snapshot.krs.sisaSks} SKS
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Total SKS Diambil</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">
              {snapshot.krs.totSks} / {snapshot.mahasiswa.maxSks}
            </p>
            <p className="text-xs text-muted-foreground">Periode {snapshot.periode}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Status KRS & Wali</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <Badge className="w-fit uppercase">{snapshot.krs.status}</Badge>
            <p className="text-xs text-muted-foreground">
              Wali: {snapshot.mahasiswa.dosenWaliNama}
            </p>
          </CardContent>
        </Card>
      </div>

      {errorBanner && (
        <Alert variant="destructive">
          <AlertTitle>Validasi KRS Gagal</AlertTitle>
          <AlertDescription>{errorBanner}</AlertDescription>
        </Alert>
      )}

      {snapshot.krs.status === 'ditolak' && (
        <Alert>
          <AlertTitle>KRS Ditolak Dosen Wali</AlertTitle>
          <AlertDescription>
            Silakan revisi pilihan kelas di bawah ini lalu ajukan kembali KRS Anda.
          </AlertDescription>
        </Alert>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Kelas Diambil ({snapshot.activeItems.length})
          </h2>
          {!isLocked && (
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogTrigger
                render={
                  <Button disabled={snapshot.activeItems.length === 0 || submitting} />
                }
              >
                Ajukan KRS ke Dosen Wali
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Ajukan KRS Periode {snapshot.periode}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Total {snapshot.krs.totSks} SKS ({snapshot.activeItems.length} kelas) akan dikirim ke{' '}
                    {snapshot.mahasiswa.dosenWaliNama}. Setelah diajukan, perubahan terkunci sampai divalidasi.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleSubmitKrs} disabled={submitting}>
                    {submitting ? 'Mengajukan...' : 'Ya, Ajukan'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode & Mata Kuliah</TableHead>
              <TableHead>SKS</TableHead>
              <TableHead>Dosen</TableHead>
              <TableHead>Jadwal & Ruang</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {snapshot.activeItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Belum ada kelas dipilih. Silakan pilih dari daftar kelas ditawarkan di bawah.
                </TableCell>
              </TableRow>
            ) : (
              snapshot.activeItems.map((item) => (
                <TableRow key={item.idKelas}>
                  <TableCell>
                    <div className="font-medium">{item.nmMk}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {item.kdMk} · Kelas #{item.idKelas}
                    </div>
                  </TableCell>
                  <TableCell>{item.sks}</TableCell>
                  <TableCell>{item.dosenNama}</TableCell>
                  <TableCell>
                    {item.hari}, {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)} ({item.ruang})
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isLocked || busyId === item.idKelas}
                      onClick={() => mutateItem(item.idKelas, 'cancel')}
                    >
                      {busyId === item.idKelas ? '...' : 'Batal'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">
          Daftar Kelas Ditawarkan & Sisa Kuota (Output #7)
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mata Kuliah</TableHead>
              <TableHead>SKS / Smt</TableHead>
              <TableHead>Dosen</TableHead>
              <TableHead>Jadwal & Ruang</TableHead>
              <TableHead>Sisa Kuota</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {snapshot.offeredClasses.map((cls) => {
              const taken = activeIds.has(cls.idKelas);
              const full = cls.sisaKuota <= 0;
              return (
                <TableRow key={cls.idKelas}>
                  <TableCell>
                    <div className="font-medium">{cls.nmMk}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {cls.kdMk} · Kelas #{cls.idKelas}
                    </div>
                  </TableCell>
                  <TableCell>
                    {cls.sks} SKS · Smt {cls.smt}
                  </TableCell>
                  <TableCell>{cls.dosenNama}</TableCell>
                  <TableCell>
                    {cls.hari}, {cls.jamMul.slice(0, 5)}–{cls.jamSel.slice(0, 5)} ({cls.ruang})
                  </TableCell>
                  <TableCell>
                    <Badge variant={full ? 'destructive' : 'secondary'}>
                      Sisa {cls.sisaKuota} ({cls.terisi}/{cls.kuota})
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {taken ? (
                      <Badge variant="outline">Diambil</Badge>
                    ) : (
                      <Button
                        size="sm"
                        disabled={isLocked || full || busyId === cls.idKelas}
                        onClick={() => mutateItem(cls.idKelas, 'add')}
                      >
                        {busyId === cls.idKelas ? 'Memproses...' : full ? 'Penuh' : 'Ambil'}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
