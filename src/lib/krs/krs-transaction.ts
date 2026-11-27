import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { ACTIVE_PERIODE, getMaxSksByIps } from '@/config/sks-rules';
import { getDb, getPool } from '@/db';
import {
  detailKrs,
  dosen,
  kelas,
  krs,
  mahasiswa,
  mataKuliah,
  type HariKuliah,
  type KrsStatus,
} from '@/db/schema';
import { AppError } from '@/lib/api-response';
import { evaluateKrsAddRules, type CandidateKrsClass } from './validators';

export const MutateKrsItemSchema = z.object({
  idKelas: z.coerce.number().int().positive(),
  action: z.enum(['add', 'cancel']),
  periode: z.string().trim().min(4).max(10).optional(),
});

export interface StudentKrsItemView {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  smt: number;
  dosenNama: string;
  hari: HariKuliah;
  jamMul: string;
  jamSel: string;
  ruang: string;
  kuota: number;
  terisi: number;
  sisaKuota: number;
  detailStatus: 'aktif' | 'batal';
}

export interface OfferedClassView {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  smt: number;
  dosenNama: string;
  hari: HariKuliah;
  jamMul: string;
  jamSel: string;
  ruang: string;
  kuota: number;
  terisi: number;
  sisaKuota: number;
}

export interface StudentKrsSnapshot {
  periode: string;
  mahasiswa: {
    nim: string;
    nama: string;
    prodi: string;
    smt: number;
    ips: string;
    dosenWaliNama: string;
    dosenWaliNidn: string;
    maxSks: number;
  };
  krs: {
    idKrs: number | null;
    tgl: string | null;
    totSks: number;
    sisaSks: number;
    status: KrsStatus;
  };
  activeItems: StudentKrsItemView[];
  offeredClasses: OfferedClassView[];
}

async function getMahasiswaProfile(nim: string) {
  const db = getDb();
  const [row] = await db
    .select({
      nim: mahasiswa.nim,
      nama: mahasiswa.nama,
      prodi: mahasiswa.prodi,
      smt: mahasiswa.smt,
      ips: mahasiswa.ips,
      dosenWaliNama: dosen.nama,
      dosenWaliNidn: dosen.nidn,
    })
    .from(mahasiswa)
    .innerJoin(dosen, eq(mahasiswa.idDosen, dosen.idDosen))
    .where(eq(mahasiswa.nim, nim))
    .limit(1);

  if (!row) {
    throw new AppError('NOT_FOUND', 'Profil mahasiswa tidak ditemukan.', 404);
  }
  return row;
}

export async function getStudentKrsSnapshot(
  nim: string,
  periode = ACTIVE_PERIODE
): Promise<StudentKrsSnapshot> {
  const db = getDb();
  const profile = await getMahasiswaProfile(nim);
  const maxSks = getMaxSksByIps(Number(profile.ips), profile.smt);

  const [krsRow] = await db
    .select()
    .from(krs)
    .where(and(eq(krs.nim, nim), eq(krs.periode, periode)))
    .limit(1);

  const rawClasses = await db
    .select({
      idKelas: kelas.idKelas,
      kdMk: kelas.kdMk,
      nmMk: mataKuliah.nmMk,
      sks: mataKuliah.sks,
      smt: mataKuliah.smt,
      dosenNama: dosen.nama,
      hari: kelas.hari,
      jamMul: kelas.jamMul,
      jamSel: kelas.jamSel,
      ruang: kelas.ruang,
      kuota: kelas.kuota,
      terisi: kelas.terisi,
    })
    .from(kelas)
    .innerJoin(mataKuliah, eq(kelas.kdMk, mataKuliah.kdMk))
    .innerJoin(dosen, eq(kelas.idDosen, dosen.idDosen))
    .orderBy(asc(mataKuliah.smt), asc(kelas.kdMk), asc(kelas.idKelas));

  const offeredClasses: OfferedClassView[] = rawClasses.map((c) => ({
    ...c,
    sisaKuota: Math.max(0, c.kuota - c.terisi),
  }));

  let activeItems: StudentKrsItemView[] = [];
  if (krsRow) {
    const joinedDetails = await db
      .select({
        idKelas: detailKrs.idKelas,
        detailStatus: detailKrs.status,
        kdMk: kelas.kdMk,
        nmMk: mataKuliah.nmMk,
        sks: mataKuliah.sks,
        smt: mataKuliah.smt,
        dosenNama: dosen.nama,
        hari: kelas.hari,
        jamMul: kelas.jamMul,
        jamSel: kelas.jamSel,
        ruang: kelas.ruang,
        kuota: kelas.kuota,
        terisi: kelas.terisi,
      })
      .from(detailKrs)
      .innerJoin(kelas, eq(detailKrs.idKelas, kelas.idKelas))
      .innerJoin(mataKuliah, eq(kelas.kdMk, mataKuliah.kdMk))
      .innerJoin(dosen, eq(kelas.idDosen, dosen.idDosen))
      .where(
        and(eq(detailKrs.idKrs, krsRow.idKrs), eq(detailKrs.status, 'aktif'))
      )
      .orderBy(asc(kelas.hari), asc(kelas.jamMul));

    activeItems = joinedDetails.map((item) => ({
      ...item,
      sisaKuota: Math.max(0, item.kuota - item.terisi),
    }));
  }

  const totSks = krsRow ? krsRow.totSks : 0;

  return {
    periode,
    mahasiswa: { ...profile, maxSks },
    krs: {
      idKrs: krsRow?.idKrs ?? null,
      tgl: krsRow?.tgl ?? null,
      totSks,
      sisaSks: Math.max(0, maxSks - totSks),
      status: krsRow?.status ?? 'draft',
    },
    activeItems,
    offeredClasses,
  };
}

export async function mutateKrsItem(params: {
  nim: string;
  idKelas: number;
  action: 'add' | 'cancel';
  periode?: string;
}): Promise<StudentKrsSnapshot> {
  const periode = params.periode ?? ACTIVE_PERIODE;
  const profile = await getMahasiswaProfile(params.nim);
  const maxSks = getMaxSksByIps(Number(profile.ips), profile.smt);

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL statement_timeout = '5s'");

    if (params.action === 'add') {
      await client.query(
        `INSERT INTO krs (nim, periode, tot_sks, status)
         VALUES ($1, $2, 0, 'draft')
         ON CONFLICT (nim, periode) DO NOTHING`,
        [params.nim, periode]
      );
    }

    const krsRes = await client.query<{ id_krs: number; status: KrsStatus }>(
      `SELECT id_krs, status FROM krs WHERE nim = $1 AND periode = $2 FOR UPDATE`,
      [params.nim, periode]
    );
    const krsRow = krsRes.rows[0];
    if (!krsRow) {
      throw new AppError('NOT_FOUND', 'Data KRS periode ini belum ditemukan.', 404);
    }
    if (krsRow.status !== 'draft' && krsRow.status !== 'ditolak') {
      throw new AppError(
        'KRS_LOCKED',
        `KRS berstatus '${krsRow.status}' tidak dapat diubah.`,
        409
      );
    }

    // Lock target kelas first + active kelas in deterministic ascending order (deadlock-free)
    const existingDetailIdsRes = await client.query<{ id_kelas: number }>(
      `SELECT id_kelas FROM detail_krs WHERE id_krs = $1 AND status = 'aktif'`,
      [krsRow.id_krs]
    );
    const lockIds = Array.from(
      new Set([
        params.idKelas,
        ...existingDetailIdsRes.rows.map((r) => r.id_kelas),
      ])
    ).sort((a, b) => a - b);

    const lockedClassesRes = await client.query<{
      id_kelas: number;
      kd_mk: string;
      nm_mk: string;
      sks: number;
      hari: string;
      jam_mul: string;
      jam_sel: string;
      kuota: number;
      terisi: number;
    }>(
      `SELECT k.id_kelas, k.kd_mk, mk.nm_mk, mk.sks, k.hari, k.jam_mul::text, k.jam_sel::text, k.kuota, k.terisi
       FROM kelas k
       JOIN mata_kuliah mk ON mk.kd_mk = k.kd_mk
       WHERE k.id_kelas = ANY($1::int[])
       ORDER BY k.id_kelas ASC
       FOR UPDATE OF k`,
      [lockIds]
    );

    const classById = new Map<number, CandidateKrsClass>();
    for (const row of lockedClassesRes.rows) {
      classById.set(row.id_kelas, {
        idKelas: row.id_kelas,
        kdMk: row.kd_mk,
        nmMk: row.nm_mk,
        sks: Number(row.sks),
        hari: row.hari,
        jamMul: row.jam_mul,
        jamSel: row.jam_sel,
        kuota: Number(row.kuota),
        terisi: Number(row.terisi),
      });
    }

    const targetClass = classById.get(params.idKelas);
    if (!targetClass) {
      throw new AppError('NOT_FOUND', 'Kelas yang dipilih tidak ditemukan.', 404);
    }

    const activeIds = new Set(existingDetailIdsRes.rows.map((r) => r.id_kelas));

    if (params.action === 'add') {
      if (activeIds.has(params.idKelas)) {
        throw new AppError('CONFLICT', 'Kelas tersebut sudah diambil di KRS Anda.', 409);
      }

      const activeItems = Array.from(activeIds)
        .map((id) => classById.get(id))
        .filter((item): item is CandidateKrsClass => Boolean(item));

      evaluateKrsAddRules({ candidate: targetClass, activeItems, maxSks });

      await client.query(
        `INSERT INTO detail_krs (id_krs, id_kelas, status)
         VALUES ($1, $2, 'aktif')
         ON CONFLICT (id_krs, id_kelas) DO UPDATE SET status = 'aktif'`,
        [krsRow.id_krs, params.idKelas]
      );
      await client.query(
        `UPDATE kelas SET terisi = terisi + 1 WHERE id_kelas = $1`,
        [params.idKelas]
      );
    } else {
      if (!activeIds.has(params.idKelas)) {
        throw new AppError(
          'NOT_FOUND',
          'Kelas tersebut tidak berstatus aktif pada KRS Anda.',
          404
        );
      }
      await client.query(
        `UPDATE detail_krs SET status = 'batal' WHERE id_krs = $1 AND id_kelas = $2`,
        [krsRow.id_krs, params.idKelas]
      );
      await client.query(
        `UPDATE kelas SET terisi = GREATEST(terisi - 1, 0) WHERE id_kelas = $1`,
        [params.idKelas]
      );
    }

    const sumRes = await client.query<{ tot_sks: number }>(
      `SELECT COALESCE(SUM(mk.sks), 0)::int AS tot_sks
       FROM detail_krs dk
       JOIN kelas k ON k.id_kelas = dk.id_kelas
       JOIN mata_kuliah mk ON mk.kd_mk = k.kd_mk
       WHERE dk.id_krs = $1 AND dk.status = 'aktif'`,
      [krsRow.id_krs]
    );
    const nextTotSks = Number(sumRes.rows[0]?.tot_sks ?? 0);

    await client.query(
      `UPDATE krs
       SET tot_sks = $1, tgl = CURRENT_DATE, status = 'draft'
       WHERE id_krs = $2`,
      [nextTotSks, krsRow.id_krs]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  return getStudentKrsSnapshot(params.nim, periode);
}

export async function submitStudentKrs(
  nim: string,
  periode = ACTIVE_PERIODE
): Promise<StudentKrsSnapshot> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL statement_timeout = '5s'");

    const krsRes = await client.query<{ id_krs: number; status: KrsStatus }>(
      `SELECT id_krs, status FROM krs WHERE nim = $1 AND periode = $2 FOR UPDATE`,
      [nim, periode]
    );
    const krsRow = krsRes.rows[0];
    if (!krsRow) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Pilih minimal satu kelas sebelum mengajukan KRS.',
        422
      );
    }

    if (krsRow.status !== 'draft' && krsRow.status !== 'ditolak') {
      throw new AppError(
        'KRS_LOCKED',
        `KRS berstatus '${krsRow.status}' tidak dapat diajukan kembali.`,
        409
      );
    }

    const countRes = await client.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM detail_krs WHERE id_krs = $1 AND status = 'aktif'`,
      [krsRow.id_krs]
    );
    if (Number(countRes.rows[0]?.cnt ?? 0) === 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Pilih minimal satu mata kuliah aktif sebelum mengajukan KRS.',
        422
      );
    }

    await client.query(
      `UPDATE krs SET status = 'diajukan', tgl = CURRENT_DATE WHERE id_krs = $1`,
      [krsRow.id_krs]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  return getStudentKrsSnapshot(nim, periode);
}
