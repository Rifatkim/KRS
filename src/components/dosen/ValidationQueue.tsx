'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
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
import type { AdviseeKrsSummary } from '@/lib/dosen/validation-service';

export function ValidationQueue({ initial }: { initial: AdviseeKrsSummary[] }) {
  const router = useRouter();
  const [busyKrsId, setBusyKrsId] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>('semua');

  const rows =
    filter === 'semua' ? initial : initial.filter((r) => r.status === filter);

  async function decide(idKrs: number, decision: 'disetujui' | 'ditolak') {
    setBusyKrsId(idKrs);
    try {
      const res = await fetch(`/api/dosen/krs/${idKrs}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal memvalidasi KRS.');
        return;
      }
      toast.success(
        decision === 'disetujui' ? 'KRS mahasiswa disetujui.' : 'KRS mahasiswa ditolak.'
      );
      router.refresh();
    } finally {
      setBusyKrsId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['semua', 'diajukan', 'disetujui', 'ditolak', 'draft'] as const).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? 'default' : 'outline'}
            onClick={() => setFilter(s)}
            className="capitalize"
          >
            {s}
          </Button>
        ))}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>NPM & Nama</TableHead>
            <TableHead>Smt / IPS</TableHead>
            <TableHead>SKS Diambil</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Rincian</TableHead>
            <TableHead className="text-right">Validasi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                Tidak ada mahasiswa bimbingan dengan status tersebut.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((m) => (
              <TableRow key={m.nim}>
                <TableCell>
                  <div className="font-medium">{m.nama}</div>
                  <div className="text-xs text-muted-foreground font-mono">
                    {m.nim} · {m.prodi}
                  </div>
                </TableCell>
                <TableCell>
                  Smt {m.smt} / IPS {m.ips}
                </TableCell>
                <TableCell>
                  {m.totSks} / {m.maxSks} SKS ({m.items.length} MK)
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      m.status === 'disetujui'
                        ? 'default'
                        : m.status === 'ditolak'
                          ? 'destructive'
                          : 'secondary'
                    }
                    className="uppercase"
                  >
                    {m.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Dialog>
                    <DialogTrigger render={<Button variant="outline" size="sm" />}>
                      Lihat MK ({m.items.length})
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>
                          Rincian KRS — {m.nama} ({m.nim})
                        </DialogTitle>
                        <DialogDescription>
                          Periode {m.periode} · Total {m.totSks} / {m.maxSks} SKS
                        </DialogDescription>
                      </DialogHeader>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Kode</TableHead>
                            <TableHead>Mata Kuliah</TableHead>
                            <TableHead>SKS</TableHead>
                            <TableHead>Jadwal</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {m.items.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center text-muted-foreground">
                                Belum ada kelas diambil.
                              </TableCell>
                            </TableRow>
                          ) : (
                            m.items.map((item) => (
                              <TableRow key={item.idKelas}>
                                <TableCell className="font-mono">{item.kdMk}</TableCell>
                                <TableCell>{item.nmMk}</TableCell>
                                <TableCell>{item.sks}</TableCell>
                                <TableCell>
                                  {item.hari} {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)} ({item.ruang})
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </DialogContent>
                  </Dialog>
                </TableCell>
                <TableCell className="text-right">
                  {m.idKrs && m.status === 'diajukan' ? (
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        disabled={busyKrsId === m.idKrs}
                        onClick={() => decide(m.idKrs!, 'disetujui')}
                      >
                        Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyKrsId === m.idKrs}
                        onClick={() => decide(m.idKrs!, 'ditolak')}
                      >
                        Tolak
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
