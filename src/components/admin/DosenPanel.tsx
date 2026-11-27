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
import type { DosenSummary } from '@/lib/admin/master-service';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';

export function DosenPanel({
  items,
  onChanged,
}: {
  items: DosenSummary[];
  onChanged: () => void;
}) {
  const [nidn, setNidn] = useState('');
  const [nama, setNama] = useState('');
  const [password, setPassword] = useState('dosen123');
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState<DosenSummary | null>(null);
  const [editNidn, setEditNidn] = useState('');
  const [editNama, setEditNama] = useState('');
  const [editPass, setEditPass] = useState('');

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/dosen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nidn, nama, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal menambah dosen.');
        return;
      }
      toast.success('Dosen dan akun login berhasil dibuat.');
      setNidn('');
      setNama('');
      onChanged();
    } catch {
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(d: DosenSummary) {
    setEditing(d);
    setEditNidn(d.nidn);
    setEditNama(d.nama);
    setEditPass('');
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      const payload: Record<string, string> = { nidn: editNidn, nama: editNama };
      if (editPass.trim()) payload.password = editPass;
      const res = await fetch(`/api/admin/dosen/${editing.idDosen}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message ?? 'Gagal memperbarui dosen.');
        return;
      }
      toast.success('Data dosen diperbarui.');
      setEditing(null);
      onChanged();
    } catch {
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(idDosen: number) {
    const res = await fetch(`/api/admin/dosen/${idDosen}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? 'Gagal menghapus dosen.');
      return;
    }
    toast.success('Dosen dihapus.');
    onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleCreate} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-4">
        <Input placeholder="NIDN / ID Dosen" value={nidn} onChange={(e) => setNidn(e.target.value)} required />
        <Input placeholder="Nama Lengkap" value={nama} onChange={(e) => setNama(e.target.value)} required />
        <Input type="password" placeholder="Password Awal" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Tambah Dosen'}
        </Button>
      </form>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>NIDN</TableHead>
            <TableHead>Nama</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((d) => (
            <TableRow key={d.idDosen}>
              <TableCell>{d.idDosen}</TableCell>
              <TableCell className="font-mono">{d.nidn}</TableCell>
              <TableCell>{d.nama}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => startEdit(d)}>
                    Edit
                  </Button>
                  <ConfirmDeleteButton
                    itemLabel={`Dosen ${d.nama}`}
                    onConfirm={() => handleDelete(d.idDosen)}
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
            <DialogTitle>Edit Dosen #{editing?.idDosen}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="flex flex-col gap-3">
            <Input placeholder="NIDN" value={editNidn} onChange={(e) => setEditNidn(e.target.value)} required />
            <Input placeholder="Nama Lengkap" value={editNama} onChange={(e) => setEditNama(e.target.value)} required />
            <Input type="password" placeholder="Password Baru (opsional)" value={editPass} onChange={(e) => setEditPass(e.target.value)} />
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
