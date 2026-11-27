'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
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
import type { DosenSummary, MahasiswaSummary } from '@/lib/admin/master-service';

export function MahasiswaPanel({
  items,
  dosenList,
  onChanged,
}: {
  items: MahasiswaSummary[];
  dosenList: DosenSummary[];
  onChanged: () => void;
}) {
  const [nim, setNim] = useState('');
  const [nama, setNama] = useState('');
  const [prodi, setProdi] = useState('Informatika');
  const [smt, setSmt] = useState('5');
  const [ips, setIps] = useState('3.25');
  const [idDosen, setIdDosen] = useState(() => String(dosenList[0]?.idDosen ?? ''));
  const [password, setPassword] = useState('mhs123');
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/mahasiswa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nim,
          nama,
          prodi,
          smt: Number(smt),
          ips: Number(ips),
          idDosen: Number(idDosen || dosenList[0]?.idDosen),
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal menambah mahasiswa.');
        return;
      }
      toast.success('Mahasiswa dan akun NPM berhasil dibuat.');
      setNim('');
      setNama('');
      onChanged();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(targetNim: string) {
    const res = await fetch(`/api/admin/mahasiswa/${encodeURIComponent(targetNim)}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? 'Gagal menghapus mahasiswa.');
      return;
    }
    toast.success('Mahasiswa dihapus.');
    onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleCreate} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-4">
        <Input placeholder="NPM (maks 10)" value={nim} onChange={(e) => setNim(e.target.value)} required />
        <Input placeholder="Nama Lengkap" value={nama} onChange={(e) => setNama(e.target.value)} required />
        <Input placeholder="Prodi" value={prodi} onChange={(e) => setProdi(e.target.value)} required />
        <Input type="number" min={1} max={14} placeholder="Semester" value={smt} onChange={(e) => setSmt(e.target.value)} required />
        <Input type="number" step="0.01" min={0} max={4} placeholder="IPS" value={ips} onChange={(e) => setIps(e.target.value)} required />
        <select
          aria-label="Dosen Wali"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          value={idDosen || String(dosenList[0]?.idDosen ?? '')}
          onChange={(e) => setIdDosen(e.target.value)}
          required
        >
          {dosenList.map((d) => (
            <option key={d.idDosen} value={d.idDosen}>
              {d.nama} ({d.nidn})
            </option>
          ))}
        </select>
        <Input type="password" placeholder="Password Awal" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" disabled={submitting || dosenList.length === 0}>
          {submitting ? 'Menyimpan...' : 'Tambah Mahasiswa'}
        </Button>
      </form>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>NPM</TableHead>
            <TableHead>Nama</TableHead>
            <TableHead>Prodi</TableHead>
            <TableHead>Smt</TableHead>
            <TableHead>IPS</TableHead>
            <TableHead>Dosen Wali</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((m) => (
            <TableRow key={m.nim}>
              <TableCell className="font-mono">{m.nim}</TableCell>
              <TableCell>{m.nama}</TableCell>
              <TableCell>{m.prodi}</TableCell>
              <TableCell>{m.smt}</TableCell>
              <TableCell>{m.ips}</TableCell>
              <TableCell>{m.dosenNama ?? m.idDosen}</TableCell>
              <TableCell className="text-right">
                <Button variant="destructive" size="sm" onClick={() => handleDelete(m.nim)}>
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
