import { existsSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as sessionMod from '@/lib/auth/session';
import { GET as getPesertaKelas } from '@/app/api/reports/peserta-kelas/route';
import { GET as getRekapSks } from '@/app/api/reports/rekap-sks/route';
import { GET as getPersetujuanDosen } from '@/app/api/reports/persetujuan-dosen/route';
import { POST as postKrsItem } from '@/app/api/krs/items/route';
import { POST as postKrsSubmit } from '@/app/api/krs/submit/route';
import { GET as getAdminDosen } from '@/app/api/admin/dosen/route';
import { parsePaginationParams } from '@/lib/api-response';
import { resolvePortalRedirect } from '@/lib/auth/guard';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe('Code review Critical & Important regression guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Critical #1a: blocks dosen from campus-wide peserta-kelas report (403 FORBIDDEN)', async () => {
    vi.spyOn(sessionMod, 'getSession').mockResolvedValue({
      idUser: 2,
      username: '0312088901',
      nama: 'Dr. Budi Santoso',
      role: 'dosen',
      idDosen: 1,
    });

    const req = new NextRequest('http://localhost:3000/api/reports/peserta-kelas');
    const res = await getPesertaKelas(req);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe('FORBIDDEN');
  });

  it('Critical #1b: fails closed (403) on dosen report endpoints when idDosen is missing', async () => {
    vi.spyOn(sessionMod, 'getSession').mockResolvedValue({
      idUser: 2,
      username: '0312088901',
      nama: 'Dosen Tanpa ID',
      role: 'dosen',
    });

    const res1 = await getRekapSks(new NextRequest('http://localhost:3000/api/reports/rekap-sks'));
    expect(res1.status).toBe(403);

    const res2 = await getPersetujuanDosen(
      new NextRequest('http://localhost:3000/api/reports/persetujuan-dosen')
    );
    expect(res2.status).toBe(403);
  });

  it('Important #1: rejects arbitrary non-active periode on student KRS endpoints (400)', async () => {
    vi.spyOn(sessionMod, 'getSession').mockResolvedValue({
      idUser: 4,
      username: '50424933',
      nama: 'Muhammad Rifat Hakim',
      role: 'mahasiswa',
      nim: '50424933',
    });

    const resItem = await postKrsItem(
      new NextRequest('http://localhost:3000/api/krs/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idKelas: 1, action: 'add', periode: 'PHANTOM_99' }),
      })
    );
    expect(resItem.status).toBe(400);

    const resSubmit = await postKrsSubmit(
      new NextRequest('http://localhost:3000/api/krs/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periode: 'PHANTOM_99' }),
      })
    );
    expect(resSubmit.status).toBe(400);
  });

  it('Important #2: sanitizes NaN pagination params and prevents 500 on admin GET', async () => {
    expect(parsePaginationParams('abc', '-5')).toEqual({ page: 1, pageSize: 1 });
    expect(parsePaginationParams(null, '999')).toEqual({ page: 1, pageSize: 100 });

    if (process.env.DATABASE_URL) {
      vi.spyOn(sessionMod, 'getSession').mockResolvedValue({
        idUser: 1,
        username: 'ADM001',
        nama: 'Admin Akademik',
        role: 'admin',
      });
      const res = await getAdminDosen(
        new NextRequest('http://localhost:3000/api/admin/dosen?page=abc&pageSize=xyz')
      );
      expect(res.status).toBe(200);
    }
  });

  it('Important #3: resolvePortalRedirect enforces per-page role and required IDs', () => {
    expect(resolvePortalRedirect(null, 'admin')).toBe('/login');
    expect(
      resolvePortalRedirect(
        { idUser: 4, username: '50424933', nama: 'Rifat', role: 'mahasiswa', nim: '50424933' },
        'admin'
      )
    ).toBe('/mahasiswa');
    expect(
      resolvePortalRedirect(
        { idUser: 2, username: '0312088901', nama: 'Budi', role: 'dosen' },
        'dosen'
      )
    ).toBe('/login');
    expect(
      resolvePortalRedirect(
        { idUser: 1, username: 'ADM001', nama: 'Admin', role: 'admin' },
        'admin'
      )
    ).toBeNull();
  });
});
