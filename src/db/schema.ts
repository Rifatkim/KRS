import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';

export type UserRole = 'admin' | 'dosen' | 'mahasiswa';
export type HariKuliah =
  | 'Senin'
  | 'Selasa'
  | 'Rabu'
  | 'Kamis'
  | 'Jumat'
  | 'Sabtu';
export type KrsStatus = 'draft' | 'diajukan' | 'disetujui' | 'ditolak';
export type DetailKrsStatus = 'aktif' | 'batal';

export const pengguna = pgTable(
  'pengguna',
  {
    idUser: integer('id_user').generatedAlwaysAsIdentity().primaryKey(),
    nama: varchar('nama', { length: 50 }).notNull(),
    username: varchar('username', { length: 30 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    role: text('role').$type<UserRole>().notNull(),
  },
  (t) => [
    check(
      'pengguna_role_check',
      sql`${t.role} IN ('admin', 'dosen', 'mahasiswa')`
    ),
  ]
);

export const dosen = pgTable('dosen', {
  idDosen: integer('id_dosen').generatedAlwaysAsIdentity().primaryKey(),
  nidn: varchar('nidn', { length: 20 }).notNull().unique(),
  nama: varchar('nama', { length: 50 }).notNull(),
  idUser: integer('id_user')
    .notNull()
    .unique()
    .references(() => pengguna.idUser, { onDelete: 'restrict' }),
});

export const mahasiswa = pgTable(
  'mahasiswa',
  {
    nim: varchar('nim', { length: 10 }).primaryKey(),
    nama: varchar('nama', { length: 50 }).notNull(),
    prodi: varchar('prodi', { length: 30 }).notNull(),
    smt: smallint('smt').notNull(),
    ips: numeric('ips', { precision: 3, scale: 2 }).notNull().default('0.00'),
    idDosen: integer('id_dosen')
      .notNull()
      .references(() => dosen.idDosen, { onDelete: 'restrict' }),
    idUser: integer('id_user')
      .notNull()
      .unique()
      .references(() => pengguna.idUser, { onDelete: 'restrict' }),
  },
  (t) => [
    index('mahasiswa_id_dosen_idx').on(t.idDosen),
    check('mahasiswa_smt_check', sql`${t.smt} BETWEEN 1 AND 14`),
    check('mahasiswa_ips_check', sql`${t.ips} BETWEEN 0.00 AND 4.00`),
  ]
);

export const mataKuliah = pgTable(
  'mata_kuliah',
  {
    kdMk: varchar('kd_mk', { length: 10 }).primaryKey(),
    nmMk: varchar('nm_mk', { length: 60 }).notNull(),
    sks: smallint('sks').notNull(),
    smt: smallint('smt').notNull(),
  },
  (t) => [
    check('mata_kuliah_sks_check', sql`${t.sks} BETWEEN 1 AND 6`),
    check('mata_kuliah_smt_check', sql`${t.smt} BETWEEN 1 AND 14`),
  ]
);

export const kelas = pgTable(
  'kelas',
  {
    idKelas: integer('id_kelas').generatedAlwaysAsIdentity().primaryKey(),
    kdMk: varchar('kd_mk', { length: 10 })
      .notNull()
      .references(() => mataKuliah.kdMk, { onDelete: 'restrict' }),
    idDosen: integer('id_dosen')
      .notNull()
      .references(() => dosen.idDosen, { onDelete: 'restrict' }),
    hari: varchar('hari', { length: 10 }).$type<HariKuliah>().notNull(),
    jamMul: time('jam_mul').notNull(),
    jamSel: time('jam_sel').notNull(),
    ruang: varchar('ruang', { length: 10 }).notNull(),
    kuota: smallint('kuota').notNull(),
    terisi: smallint('terisi').notNull().default(0),
  },
  (t) => [
    index('kelas_kd_mk_idx').on(t.kdMk),
    index('kelas_id_dosen_idx').on(t.idDosen),
    check(
      'kelas_hari_check',
      sql`${t.hari} IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu')`
    ),
    check('kelas_kuota_check', sql`${t.kuota} > 0`),
    check(
      'kelas_terisi_check',
      sql`${t.terisi} >= 0 AND ${t.terisi} <= ${t.kuota}`
    ),
    check('kelas_jam_valid', sql`${t.jamSel} > ${t.jamMul}`),
  ]
);

export const krs = pgTable(
  'krs',
  {
    idKrs: integer('id_krs').generatedAlwaysAsIdentity().primaryKey(),
    nim: varchar('nim', { length: 10 })
      .notNull()
      .references(() => mahasiswa.nim, { onDelete: 'restrict' }),
    periode: varchar('periode', { length: 10 }).notNull(),
    tgl: date('tgl').notNull().defaultNow(),
    totSks: smallint('tot_sks').notNull().default(0),
    status: text('status').$type<KrsStatus>().notNull().default('draft'),
  },
  (t) => [
    unique('krs_nim_periode_unique').on(t.nim, t.periode),
    check('krs_tot_sks_check', sql`${t.totSks} >= 0`),
    check(
      'krs_status_check',
      sql`${t.status} IN ('draft', 'diajukan', 'disetujui', 'ditolak')`
    ),
  ]
);

export const detailKrs = pgTable(
  'detail_krs',
  {
    idKrs: integer('id_krs')
      .notNull()
      .references(() => krs.idKrs, { onDelete: 'cascade' }),
    idKelas: integer('id_kelas')
      .notNull()
      .references(() => kelas.idKelas, { onDelete: 'restrict' }),
    status: text('status').$type<DetailKrsStatus>().notNull().default('aktif'),
  },
  (t) => [
    primaryKey({ columns: [t.idKrs, t.idKelas] }),
    index('detail_krs_id_kelas_idx').on(t.idKelas),
    check('detail_krs_status_check', sql`${t.status} IN ('aktif', 'batal')`),
  ]
);

export type PenggunaRow = typeof pengguna.$inferSelect;
export type DosenRow = typeof dosen.$inferSelect;
export type MahasiswaRow = typeof mahasiswa.$inferSelect;
export type MataKuliahRow = typeof mataKuliah.$inferSelect;
export type KelasRow = typeof kelas.$inferSelect;
export type KrsRow = typeof krs.$inferSelect;
export type DetailKrsRow = typeof detailKrs.$inferSelect;
