import { asc, count, eq, ilike, ne, or } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { dosen, kelas, mataKuliah, type HariKuliah } from '@/db/schema';
import { mapDbError, type PaginatedResult } from '@/lib/admin/master-service';
import { AppError, parsePaginationParams } from '@/lib/api-response';
import {
  formatShortTime,
  isScheduleOverlapping,
  toMinutes,
} from '@/lib/krs/schedule-utils';

export const HARI_VALUES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export const CreateKelasSchema = z
  .object({
    kdMk: z.string().trim().min(2).max(10),
    idDosen: z.coerce.number().int().positive(),
    hari: z.enum(HARI_VALUES),
    jamMul: z.string().regex(timeRegex, 'Format jam mulai HH:MM'),
    jamSel: z.string().regex(timeRegex, 'Format jam selesai HH:MM'),
    ruang: z.string().trim().min(1).max(10),
    kuota: z.coerce.number().int().min(1, 'Kuota minimal 1'),
  })
  .refine((val) => toMinutes(val.jamSel) > toMinutes(val.jamMul), {
    message: 'Jam selesai harus lebih besar dari jam mulai.',
    path: ['jamSel'],
  });

export const UpdateKelasSchema = z.object({
  idDosen: z.coerce.number().int().positive().optional(),
  hari: z.enum(HARI_VALUES).optional(),
  jamMul: z.string().regex(timeRegex).optional(),
  jamSel: z.string().regex(timeRegex).optional(),
  ruang: z.string().trim().min(1).max(10).optional(),
  kuota: z.coerce.number().int().min(1).optional(),
});

export interface KelasWithMeta {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  smt: number;
  idDosen: number;
  dosenNama: string;
  hari: HariKuliah;
  jamMul: string;
  jamSel: string;
  ruang: string;
  kuota: number;
  terisi: number;
}

export function validateQuotaUpdate(nextKuota: number, currentTerisi: number): void {
  if (nextKuota < currentTerisi) {
    throw new AppError(
      'CONFLICT',
      `Kuota (${nextKuota}) tidak boleh lebih kecil dari jumlah peserta terisi (${currentTerisi}).`,
      409
    );
  }
}

export function findRoomOrLecturerConflict(
  candidate: {
    idDosen: number;
    hari: string;
    jamMul: string;
    jamSel: string;
    ruang: string;
  },
  existingClasses: Array<{
    idKelas: number;
    idDosen: number;
    hari: string;
    jamMul: string;
    jamSel: string;
    ruang: string;
  }>
): string | null {
  for (const row of existingClasses) {
    if (!isScheduleOverlapping(candidate, row)) continue;
    const range = `${formatShortTime(row.jamMul)}-${formatShortTime(row.jamSel)}`;
    if (row.ruang.toUpperCase() === candidate.ruang.trim().toUpperCase()) {
      return `Ruang ${row.ruang} sudah dipakai kelas #${row.idKelas} pada ${row.hari} (${range}).`;
    }
    if (row.idDosen === candidate.idDosen) {
      return `Dosen pengampu sudah mengajar kelas #${row.idKelas} pada ${row.hari} (${range}).`;
    }
  }
  return null;
}

export async function createKelas(input: z.infer<typeof CreateKelasSchema>) {
  const data = CreateKelasSchema.parse(input);
  const db = getDb();

  const sameDay = await db
    .select({
      idKelas: kelas.idKelas,
      idDosen: kelas.idDosen,
      hari: kelas.hari,
      jamMul: kelas.jamMul,
      jamSel: kelas.jamSel,
      ruang: kelas.ruang,
    })
    .from(kelas)
    .where(eq(kelas.hari, data.hari));

  const conflict = findRoomOrLecturerConflict(data, sameDay);
  if (conflict) {
    throw new AppError('SCHEDULE_CONFLICT', conflict, 409);
  }

  try {
    const [created] = await db
      .insert(kelas)
      .values({ ...data, terisi: 0 })
      .returning();
    return created;
  } catch (err) {
    throw (
      mapDbError(err, 'Kode mata kuliah atau dosen tidak ditemukan.') ?? err
    );
  }
}

export async function updateKelas(
  idKelas: number,
  input: z.infer<typeof UpdateKelasSchema>
) {
  const patch = UpdateKelasSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(kelas)
    .where(eq(kelas.idKelas, idKelas))
    .limit(1);

  if (!existing) {
    throw new AppError('NOT_FOUND', 'Kelas tidak ditemukan.', 404);
  }

  const next = {
    idDosen: patch.idDosen ?? existing.idDosen,
    hari: patch.hari ?? existing.hari,
    jamMul: patch.jamMul ?? existing.jamMul,
    jamSel: patch.jamSel ?? existing.jamSel,
    ruang: patch.ruang ?? existing.ruang,
    kuota: patch.kuota ?? existing.kuota,
  };

  if (toMinutes(next.jamSel) <= toMinutes(next.jamMul)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Jam selesai harus lebih besar dari jam mulai.',
      422
    );
  }

  validateQuotaUpdate(next.kuota, existing.terisi);

  const sameDayOther = await db
    .select({
      idKelas: kelas.idKelas,
      idDosen: kelas.idDosen,
      hari: kelas.hari,
      jamMul: kelas.jamMul,
      jamSel: kelas.jamSel,
      ruang: kelas.ruang,
    })
    .from(kelas)
    .where(eq(kelas.hari, next.hari));

  const conflict = findRoomOrLecturerConflict(
    next,
    sameDayOther.filter((r) => r.idKelas !== idKelas)
  );
  if (conflict) {
    throw new AppError('SCHEDULE_CONFLICT', conflict, 409);
  }

  try {
    const [updated] = await db
      .update(kelas)
      .set(next)
      .where(eq(kelas.idKelas, idKelas))
      .returning();
    return updated;
  } catch (err) {
    throw mapDbError(err, 'Dosen pengampu tidak valid.') ?? err;
  }
}

export async function deleteKelas(idKelas: number): Promise<void> {
  const db = getDb();
  try {
    const [deleted] = await db
      .delete(kelas)
      .where(ne(kelas.idKelas, -1) && eq(kelas.idKelas, idKelas))
      .returning({ idKelas: kelas.idKelas });

    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Kelas tidak ditemukan.', 404);
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw (
      mapDbError(
        err,
        'Kelas tidak dapat dihapus karena sudah diambil dalam Detail KRS mahasiswa.'
      ) ?? err
    );
  }
}

export async function listKelas(params: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<PaginatedResult<KelasWithMeta>> {
  const db = getDb();
  const { page, pageSize } = parsePaginationParams(params.page, params.pageSize, 50);
  const q = params.q?.trim();

  const whereClause = q
    ? or(
        ilike(mataKuliah.kdMk, `%${q}%`),
        ilike(mataKuliah.nmMk, `%${q}%`),
        ilike(kelas.ruang, `%${q}%`),
        ilike(dosen.nama, `%${q}%`)
      )
    : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(kelas)
    .innerJoin(mataKuliah, eq(kelas.kdMk, mataKuliah.kdMk))
    .innerJoin(dosen, eq(kelas.idDosen, dosen.idDosen))
    .where(whereClause);

  const data = await db
    .select({
      idKelas: kelas.idKelas,
      kdMk: kelas.kdMk,
      nmMk: mataKuliah.nmMk,
      sks: mataKuliah.sks,
      smt: mataKuliah.smt,
      idDosen: kelas.idDosen,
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
    .where(whereClause)
    .orderBy(asc(kelas.idKelas))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    data,
    pagination: {
      page,
      pageSize,
      totalItems: Number(total),
      totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
    },
  };
}
