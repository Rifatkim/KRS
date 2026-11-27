'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import type { MataKuliahRow } from '@/db/schema';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';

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

  const [editing, setEditing] = useState<MataKuliahRow | null>(null);
  const [editNmMk, setEditNmMk] = useState('');
  const [editSks, setEditSks] = useState('3');
  const [editSmt, setEditSmt] = useState('5');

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
    } catch {
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(mk: MataKuliahRow) {
    setEditing(mk);
    setEditNmMk(mk.nmMk);
    setEditSks(String(mk.sks));
    setEditSmt(String(mk.smt));
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/mata-kuliah/${encodeURIComponent(editing.kdMk)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nmMk: editNmMk,
          sks: Number(editSks),
          smt: Number(editSmt),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal memperbarui mata kuliah.');
        return;
      }
      toast.success('Mata kuliah diperbarui.');
      setEditing(null);
      onChanged();
    } catch {
      toast.error('Tidak dapat terhubung ke server.');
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
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => startEdit(mk)}>
                    Edit
                  </Button>
                  <ConfirmDeleteButton
                    itemLabel={`MK ${mk.kdMk}`}
                    onConfirm={() => handleDelete(mk.kdMk)}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Mata Kuliah {editing?.kdMk}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="flex flex-col gap-3">
            <Input placeholder="Nama Mata Kuliah" value={editNmMk} onChange={(e) => setEditNmMk(e.target.value)} required />
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" min={1} max={6} placeholder="SKS" value={editSks} onChange={(e) => setEditSks(e.target.value)} required />
              <Input type="number" min={1} max={14} placeholder="Semester" value={editSmt} onChange={(e) => setEditSmt(e.target.value)} required />
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
