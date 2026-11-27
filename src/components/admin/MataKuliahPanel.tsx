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
import type { MataKuliahRow } from '@/db/schema';

export function MataKuliahPanel({
  items,
  onChanged,
}: {
  items: MataKuliahRow[];
  onChanged: () => void;
}) {
  const [kdMk, setKdMk] = useState('');
  const [nmMk, setNmMk] = useState('');
  const [sks, setSks] = useState('3');
  const [smt, setSmt] = useState('5');
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/mata-kuliah', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kdMk,
          nmMk,
          sks: Number(sks),
          smt: Number(smt),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal menambah mata kuliah.');
        return;
      }
      toast.success('Mata kuliah ditambahkan.');
      setKdMk('');
      setNmMk('');
      onChanged();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(targetKdMk: string) {
    const res = await fetch(`/api/admin/mata-kuliah/${encodeURIComponent(targetKdMk)}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? 'Gagal menghapus mata kuliah.');
      return;
    }
    toast.success('Mata kuliah dihapus.');
    onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleCreate} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-5">
        <Input placeholder="Kode MK (maks 10)" value={kdMk} onChange={(e) => setKdMk(e.target.value)} required />
        <Input placeholder="Nama Mata Kuliah" value={nmMk} onChange={(e) => setNmMk(e.target.value)} required className="sm:col-span-2" />
        <Input type="number" min={1} max={6} placeholder="SKS" value={sks} onChange={(e) => setSks(e.target.value)} required />
        <div className="flex gap-2">
          <Input type="number" min={1} max={14} placeholder="Smt" value={smt} onChange={(e) => setSmt(e.target.value)} required />
          <Button type="submit" disabled={submitting}>
            {submitting ? '...' : 'Tambah'}
          </Button>
        </div>
      </form>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kode MK</TableHead>
            <TableHead>Nama Mata Kuliah</TableHead>
            <TableHead>SKS</TableHead>
            <TableHead>Smt</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((mk) => (
            <TableRow key={mk.kdMk}>
              <TableCell className="font-mono">{mk.kdMk}</TableCell>
              <TableCell>{mk.nmMk}</TableCell>
              <TableCell>{mk.sks}</TableCell>
              <TableCell>{mk.smt}</TableCell>
              <TableCell className="text-right">
                <Button variant="destructive" size="sm" onClick={() => handleDelete(mk.kdMk)}>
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
