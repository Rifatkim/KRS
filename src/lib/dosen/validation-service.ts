import { and, asc, eq, inArray } from 'drizzle-orm';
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

export const ValidateKrsSchema = z.object({
  decision: z.enum(['disetujui', 'ditolak']),
});

export interface AdviseeKrsClassItem {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  hari: HariKuliah;
  jamMul: string;
  jamSel: string;
  ruang: string;
  dosenNama: string;
}

export interface AdviseeKrsSummary {
  nim: string;
  nama: string;
  prodi: string;
  smt: number;
  ips: string;
  maxSks: number;
  idKrs: number | null;
  periode: string;
  tgl: string | null;
  totSks: number;
  status: KrsStatus;
  items: AdviseeKrsClassItem[];
}

const STATUS_PRIORITY: Record<KrsStatus, number> = {
  diajukan: 0,
  ditolak: 1,
  draft: 2,
  disetujui: 3,
};

export async function listAdviseeKrs(
  idDosen: number,
  periode = ACTIVE_PERIODE
): Promise<AdviseeKrsSummary[]> {
  const db = getDb();

  const advisees = await db
    .select({
      nim: mahasiswa.nim,
      nama: mahasiswa.nama,
      prodi: mahasiswa.prodi,
      smt: mahasiswa.smt,
      ips: mahasiswa.ips,
      idKrs: krs.idKrs,
      tgl: krs.tgl,
      totSks: krs.totSks,
      status: krs.status,
    })
    .from(mahasiswa)
    .leftJoin(krs, and(eq(krs.nim, mahasiswa.nim), eq(krs.periode, periode)))
    .where(eq(mahasiswa.idDosen, idDosen))
    .orderBy(asc(mahasiswa.nim));

  const krsIds = advisees
    .map((a) => a.idKrs)
    .filter((id): id is number => id !== null);

  const itemsByKrsId = new Map<number, AdviseeKrsClassItem[]>();
  if (krsIds.length > 0) {
    const details = await db
      .select({
        idKrs: detailKrs.idKrs,
        idKelas: kelas.idKelas,
        kdMk: kelas.kdMk,
        nmMk: mataKuliah.nmMk,
        sks: mataKuliah.sks,
        hari: kelas.hari,
        jamMul: kelas.jamMul,
        jamSel: kelas.jamSel,
        ruang: kelas.ruang,
        dosenNama: dosen.nama,
      })
      .from(detailKrs)
      .innerJoin(kelas, eq(detailKrs.idKelas, kelas.idKelas))
      .innerJoin(mataKuliah, eq(kelas.kdMk, mataKuliah.kdMk))
      .innerJoin(dosen, eq(kelas.idDosen, dosen.idDosen))
      .where(
        and(inArray(detailKrs.idKrs, krsIds), eq(detailKrs.status, 'aktif'))
      )
      .orderBy(asc(kelas.hari), asc(kelas.jamMul));

    for (const row of details) {
      const list = itemsByKrsId.get(row.idKrs) ?? [];
      list.push({
        idKelas: row.idKelas,
        kdMk: row.kdMk,
        nmMk: row.nmMk,
        sks: row.sks,
        hari: row.hari,
        jamMul: row.jamMul,
        jamSel: row.jamSel,
        ruang: row.ruang,
        dosenNama: row.dosenNama,
      });
      itemsByKrsId.set(row.idKrs, list);
    }
  }

  return advisees
    .map((a) => {
      const status: KrsStatus = a.status ?? 'draft';
      return {
        nim: a.nim,
        nama: a.nama,
        prodi: a.prodi,
        smt: a.smt,
        ips: a.ips,
        maxSks: getMaxSksByIps(Number(a.ips), a.smt),
        idKrs: a.idKrs,
        periode,
        tgl: a.tgl,
        totSks: a.totSks ?? 0,
        status,
        items: a.idKrs ? (itemsByKrsId.get(a.idKrs) ?? []) : [],
      };
    })
    .sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);
}

export async function validateAdviseeKrs(params: {
  idDosen: number;
  idKrs: number;
  decision: 'disetujui' | 'ditolak';
}): Promise<{ idKrs: number; status: 'disetujui' | 'ditolak' }> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL statement_timeout = '5s'");

    const res = await client.query<{
      id_krs: number;
      status: KrsStatus;
      advisor_id: number;
    }>(
      `SELECT k.id_krs, k.status, m.id_dosen AS advisor_id
       FROM krs k
       JOIN mahasiswa m ON m.nim = k.nim
       WHERE k.id_krs = $1
       FOR UPDATE OF k`,
      [params.idKrs]
    );

    const row = res.rows[0];
    if (!row) {
      throw new AppError('NOT_FOUND', 'Data KRS tidak ditemukan.', 404);
    }
    if (Number(row.advisor_id) !== params.idDosen) {
      throw new AppError(
        'FORBIDDEN',
        'Anda tidak berhak memvalidasi KRS mahasiswa di luar bimbingan Anda.',
        403
      );
    }
    if (row.status !== 'diajukan') {
      throw new AppError(
        'CONFLICT',
        `Hanya KRS berstatus 'diajukan' yang dapat divalidasi (status saat ini: '${row.status}').`,
        409
      );
    }

    await client.query(
      `UPDATE krs SET status = $1, tgl = CURRENT_DATE WHERE id_krs = $2`,
      [params.decision, params.idKrs]
    );

    await client.query('COMMIT');
    return { idKrs: params.idKrs, status: params.decision };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
