import { describe, it, expect } from 'vitest';
import { getTableName } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/pg-core';
import * as schema from '@/db/schema';

describe('7-table M3 PostgreSQL schema', () => {
  it('defines exactly the 7 normalized tables in lowercase snake_case', () => {
    const tables = [
      schema.pengguna,
      schema.dosen,
      schema.mahasiswa,
      schema.mataKuliah,
      schema.kelas,
      schema.krs,
      schema.detailKrs,
    ].map(getTableName);

    expect(tables).toEqual([
      'pengguna',
      'dosen',
      'mahasiswa',
      'mata_kuliah',
      'kelas',
      'krs',
      'detail_krs',
    ]);
  });

  it('uses VARCHAR(10) for nim and kd_mk instead of CHAR(8)', () => {
    const mhsCfg = getTableConfig(schema.mahasiswa);
    const mkCfg = getTableConfig(schema.mataKuliah);
    const nimCol = mhsCfg.columns.find((c) => c.name === 'nim');
    const kdMkCol = mkCfg.columns.find((c) => c.name === 'kd_mk');

    expect(nimCol?.getSQLType()).toBe('varchar(10)');
    expect(kdMkCol?.getSQLType()).toBe('varchar(10)');
  });

  it('enforces unique (nim, periode), composite PK on detail_krs, and FK indexes', () => {
    const krsCfg = getTableConfig(schema.krs);
    const detailCfg = getTableConfig(schema.detailKrs);
    const mhsCfg = getTableConfig(schema.mahasiswa);
    const kelasCfg = getTableConfig(schema.kelas);

    expect(krsCfg.uniqueConstraints.map((u) => u.name)).toContain('krs_nim_periode_unique');
    expect(detailCfg.primaryKeys[0]?.columns.map((c) => c.name)).toEqual(['id_krs', 'id_kelas']);

    expect(mhsCfg.indexes.map((i) => i.config.name)).toContain('mahasiswa_id_dosen_idx');
    expect(kelasCfg.indexes.map((i) => i.config.name)).toEqual(
      expect.arrayContaining(['kelas_kd_mk_idx', 'kelas_id_dosen_idx'])
    );
    expect(detailCfg.indexes.map((i) => i.config.name)).toContain('detail_krs_id_kelas_idx');
  });
});
