'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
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
import { cn } from '@/lib/utils';

export function ValidationQueue({ initial }: { initial: AdviseeKrsSummary[] }) {
  const router = useRouter();
  const [busyKrsId, setBusyKrsId] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(
    () => ({
      semua: initial.length,
      diajukan: initial.filter((r) => r.status === 'diajukan').length,
      disetujui: initial.filter((r) => r.status === 'disetujui').length,
      ditolak: initial.filter((r) => r.status === 'ditolak').length,
      draft: initial.filter((r) => r.status === 'draft').length,
    }),
    [initial]
  );

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initial.filter((r) => {
      if (filter !== 'semua' && r.status !== filter) return false;
      if (q && !r.nim.toLowerCase().includes(q) && !r.nama.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [initial, filter, searchQuery]);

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['semua', 'diajukan', 'disetujui', 'ditolak', 'draft'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                'btn-press rounded-md px-3 py-1.5 text-xs font-semibold border capitalize transition-colors tabular-nums',
                filter === s
                  ? 'border-[#147D6F] bg-[#147D6F]/10 text-[#147D6F]'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900'
              )}
            >
              {s} ({counts[s]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari NPM atau nama mahasiswa..."
            className="input-field h-8 w-full rounded-md border border-zinc-300 bg-white pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <Table>
          <TableHeader className="bg-[#F7F7F7]">
            <TableRow>
              <TableHead>NPM &amp; Nama</TableHead>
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
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  Tidak ada mahasiswa bimbingan dengan status tersebut.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((m) => (
                <TableRow key={m.nim} className="hover:bg-zinc-50/80">
                  <TableCell>
                    <div className="font-medium text-zinc-900">{m.nama}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {m.nim} · {m.prodi}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    Smt {m.smt} / IPS {m.ips}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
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
                      className={cn(
                        'uppercase',
                        m.status === 'disetujui' && 'bg-[#147D6F] text-white'
                      )}
                    >
                      {m.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger render={<Button variant="outline" size="sm" />}>
                        Lihat MK ({m.items.length})
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-2xl animate-modal-in">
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
                                  <TableCell className="font-mono tabular-nums">{item.sks}</TableCell>
                                  <TableCell className="font-mono">
                                    {item.hari} {item.jamMul.slice(0, 5)}–{item.jamSel.slice(0, 5)} (
                                    {item.ruang})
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
                        <button
                          type="button"
                          disabled={busyKrsId === m.idKrs}
                          onClick={() => decide(m.idKrs!, 'disetujui')}
                          className="btn-press h-8 rounded-md bg-[#147D6F] px-3 text-xs font-semibold text-white hover:bg-[#0F6559] disabled:opacity-50"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          disabled={busyKrsId === m.idKrs}
                          onClick={() => decide(m.idKrs!, 'ditolak')}
                          className="btn-press h-8 rounded-md border border-zinc-300 bg-white px-3 text-xs font-semibold text-[#8C1515] hover:bg-red-50 disabled:opacity-50"
                        >
                          Tolak
                        </button>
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
    </div>
  );
}
