'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { MataKuliahRow } from '@/db/schema';
import type { KelasWithMeta } from '@/lib/admin/kelas-service';
import type { DosenSummary } from '@/lib/admin/master-service';

const HARI_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;

export function KelasManager({
  kelasList,
  mkList,
  dosenList,
}: {
  kelasList: KelasWithMeta[];
  mkList: MataKuliahRow[];
  dosenList: DosenSummary[];
}) {
  const router = useRouter();
  const [kdMk, setKdMk] = useState(() => mkList[0]?.kdMk ?? '');
  const [idDosen, setIdDosen] = useState(() => String(dosenList[0]?.idDosen ?? ''));
  const [hari, setHari] = useState<string>('Senin');
  const [jamMul, setJamMul] = useState('08:00');
  const [jamSel, setJamSel] = useState('10:00');
  const [ruang, setRuang] = useState('E301');
  const [kuota, setKuota] = useState('35');
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/kelas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kdMk: kdMk || mkList[0]?.kdMk,
          idDosen: Number(idDosen || dosenList[0]?.idDosen),
          hari,
          jamMul,
          jamSel,
          ruang,
          kuota: Number(kuota),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal membuka kelas.');
        return;
      }
      toast.success('Kelas dan jadwal berhasil ditambahkan.');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(idKelas: number) {
    const res = await fetch(`/api/admin/kelas/${idKelas}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? 'Gagal menghapus kelas.');
      return;
    }
    toast.success('Kelas dihapus.');
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleCreate} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-4">
        <select
          aria-label="Mata Kuliah"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={kdMk || mkList[0]?.kdMk || ''}
          onChange={(e) => setKdMk(e.target.value)}
          required
        >
          {mkList.map((mk) => (
            <option key={mk.kdMk} value={mk.kdMk}>
              {mk.kdMk} — {mk.nmMk} ({mk.sks} SKS)
            </option>
          ))}
        </select>
        <select
          aria-label="Dosen Pengampu"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={idDosen || String(dosenList[0]?.idDosen ?? '')}
          onChange={(e) => setIdDosen(e.target.value)}
          required
        >
          {dosenList.map((d) => (
            <option key={d.idDosen} value={d.idDosen}>
              {d.nama}
            </option>
          ))}
        </select>
        <select
          aria-label="Hari"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={hari}
          onChange={(e) => setHari(e.target.value)}
        >
          {HARI_OPTIONS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <Input placeholder="Ruang (mis. E301)" value={ruang} onChange={(e) => setRuang(e.target.value)} required />
        <Input type="time" aria-label="Jam Mulai" value={jamMul} onChange={(e) => setJamMul(e.target.value)} required />
        <Input type="time" aria-label="Jam Selesai" value={jamSel} onChange={(e) => setJamSel(e.target.value)} required />
        <Input type="number" min={1} placeholder="Kuota" value={kuota} onChange={(e) => setKuota(e.target.value)} required />
        <Button type="submit" disabled={submitting || mkList.length === 0 || dosenList.length === 0}>
          {submitting ? 'Menyimpan...' : 'Buka Kelas'}
        </Button>
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Mata Kuliah</TableHead>
            <TableHead>Dosen</TableHead>
            <TableHead>Jadwal</TableHead>
            <TableHead>Ruang</TableHead>
            <TableHead>Kuota / Terisi</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {kelasList.map((k) => (
            <TableRow key={k.idKelas}>
              <TableCell>#{k.idKelas}</TableCell>
              <TableCell>
                <div className="font-medium">{k.nmMk}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {k.kdMk} · {k.sks} SKS
                </div>
              </TableCell>
              <TableCell>{k.dosenNama}</TableCell>
              <TableCell>
                {k.hari}, {k.jamMul.slice(0, 5)}–{k.jamSel.slice(0, 5)}
              </TableCell>
              <TableCell>{k.ruang}</TableCell>
              <TableCell>
                <Badge variant={k.terisi >= k.kuota ? 'destructive' : 'secondary'}>
                  {k.terisi} / {k.kuota}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="destructive" size="sm" onClick={() => handleDelete(k.idKelas)}>
                  Hapus
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
