import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  CreateDosenSchema,
  CreateMahasiswaSchema,
  CreateMataKuliahSchema,
  createDosenWithAccount,
  createMahasiswaWithAccount,
  deleteMasterRecord,
  mapDbError,
} from '@/lib/admin/master-service';
import { AppError } from '@/lib/api-response';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe('master data schemas and Postgres error mapping', () => {
  it('validates mahasiswa nim length <= 10, ips 0..4, and smt 1..14', () => {
    expect(
      CreateMahasiswaSchema.safeParse({
        nim: '12345678901',
        nama: 'Terlalu Panjang',
        prodi: 'Informatika',
        smt: 5,
        ips: 3.5,
        idDosen: 1,
        password: 'password123',
      }).success
    ).toBe(false);

    expect(
      CreateMahasiswaSchema.safeParse({
        nim: '50424999',
        nama: 'Budi',
        prodi: 'Informatika',
        smt: 5,
        ips: 4.5,
        idDosen: 1,
        password: 'password123',
      }).success
    ).toBe(false);

    expect(
      CreateMataKuliahSchema.safeParse({
        kdMk: 'AK045999',
        nmMk: 'Etika Profesi',
        sks: 7,
        smt: 5,
      }).success
    ).toBe(false);

    expect(
      CreateDosenSchema.safeParse({
        nidn: '0399999901',
        nama: 'Dr. Test',
        password: 'password123',
      }).success
    ).toBe(true);
  });

  it('maps Postgres 23505 and 23503 error codes to 409 CONFLICT AppError', () => {
    const uniqueErr = mapDbError({ code: '23505' }, 'Duplikat data');
    expect(uniqueErr).toBeInstanceOf(AppError);
    expect((uniqueErr as AppError).code).toBe('CONFLICT');
    expect((uniqueErr as AppError).status).toBe(409);

    const fkErr = mapDbError({ code: '23503' }, 'Masih dipakai');
    expect(fkErr).toBeInstanceOf(AppError);
    expect((fkErr as AppError).code).toBe('CONFLICT');
    expect((fkErr as AppError).status).toBe(409);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('master-service atomic DB operations', () => {
  it('provisions dosen + mahasiswa atomically and blocks FK deletion cleanly', async () => {
    const suffix = String(Date.now()).slice(-6);
    const nidn = `99${suffix}`;
    const nim = `T5${suffix}`;

    const createdDosen = await createDosenWithAccount({
      nidn,
      nama: 'Dosen Test T5',
      password: 'password123',
    });
    expect('password' in createdDosen).toBe(false);

    const createdMhs = await createMahasiswaWithAccount({
      nim,
      nama: 'Mahasiswa Test T5',
      prodi: 'Informatika',
      smt: 5,
      ips: 3.25,
      idDosen: createdDosen.idDosen,
      password: 'password123',
    });
    expect(createdMhs.nim).toBe(nim);
    expect('password' in createdMhs).toBe(false);

    try {
      await expect(deleteMasterRecord('dosen', createdDosen.idDosen)).rejects.toMatchObject({
        code: 'CONFLICT',
        status: 409,
      });
    } finally {
      await deleteMasterRecord('mahasiswa', nim);
      await deleteMasterRecord('dosen', createdDosen.idDosen);
    }
  });
});
