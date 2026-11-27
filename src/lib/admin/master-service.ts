import { asc, count, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { dosen, kelas, krs, mahasiswa, mataKuliah, pengguna } from '@/db/schema';
import { AppError } from '@/lib/api-response';
import { hashPassword } from '@/lib/auth/password';

export const CreateDosenSchema = z.object({
  nidn: z.string().trim().min(3, 'NIDN minimal 3 karakter').max(20),
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(50),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
});

export const UpdateDosenSchema = z.object({
  nidn: z.string().trim().min(3).max(20).optional(),
  nama: z.string().trim().min(2).max(50).optional(),
  password: z.string().min(6).max(100).optional(),
});

export const CreateMahasiswaSchema = z.object({
  nim: z.string().trim().min(3, 'NPM/NIM minimal 3 karakter').max(10, 'NPM maksimal 10 karakter'),
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(50),
  prodi: z.string().trim().min(2).max(30),
  smt: z.coerce.number().int().min(1).max(14),
  ips: z.coerce.number().min(0).max(4),
  idDosen: z.coerce.number().int().positive(),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
});

export const UpdateMahasiswaSchema = z.object({
  nama: z.string().trim().min(2).max(50).optional(),
  prodi: z.string().trim().min(2).max(30).optional(),
  smt: z.coerce.number().int().min(1).max(14).optional(),
  ips: z.coerce.number().min(0).max(4).optional(),
  idDosen: z.coerce.number().int().positive().optional(),
  password: z.string().min(6).max(100).optional(),
});

export const CreateMataKuliahSchema = z.object({
  kdMk: z.string().trim().min(2, 'Kode MK minimal 2 karakter').max(10, 'Kode MK maksimal 10 karakter'),
  nmMk: z.string().trim().min(2, 'Nama MK minimal 2 karakter').max(60),
  sks: z.coerce.number().int().min(1).max(6),
  smt: z.coerce.number().int().min(1).max(14),
});

export const UpdateMataKuliahSchema = z.object({
  nmMk: z.string().trim().min(2).max(60).optional(),
  sks: z.coerce.number().int().min(1).max(6).optional(),
  smt: z.coerce.number().int().min(1).max(14).optional(),
});

export interface DosenSummary {
  idDosen: number;
  nidn: string;
  nama: string;
  idUser: number;
}

export interface MahasiswaSummary {
  nim: string;
  nama: string;
  prodi: string;
  smt: number;
  ips: string;
  idDosen: number;
  dosenNama?: string;
  idUser: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as { code?: unknown; cause?: unknown };
  if (typeof record.code === 'string') return record.code;
  if (record.cause && typeof record.cause === 'object') {
    const causeCode = (record.cause as { code?: unknown }).code;
    if (typeof causeCode === 'string') return causeCode;
  }
  return undefined;
}

export function mapDbError(err: unknown, conflictMessage: string): AppError | null {
  const code = extractPgCode(err);
  if (code === '23505' || code === '23503' || code === '23001') {
    return new AppError('CONFLICT', conflictMessage, 409, { pgCode: code });
  }
  return null;
}

export async function createDosenWithAccount(
  input: z.infer<typeof CreateDosenSchema>
): Promise<DosenSummary> {
  const data = CreateDosenSchema.parse(input);
  const db = getDb();
  const passwordHash = await hashPassword(data.password);

  try {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(pengguna)
        .values({
          nama: data.nama,
          username: data.nidn,
          password: passwordHash,
          role: 'dosen',
        })
        .returning({ idUser: pengguna.idUser });

      const [created] = await tx
        .insert(dosen)
        .values({
          nidn: data.nidn,
          nama: data.nama,
          idUser: user.idUser,
        })
        .returning({
          idDosen: dosen.idDosen,
          nidn: dosen.nidn,
          nama: dosen.nama,
          idUser: dosen.idUser,
        });

      return created;
    });
  } catch (err) {
    throw mapDbError(err, 'NIDN sudah terdaftar pada sistem.') ?? err;
  }
}

export async function updateDosen(
  idDosen: number,
  input: z.infer<typeof UpdateDosenSchema>
): Promise<DosenSummary> {
  const data = UpdateDosenSchema.parse(input);
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(dosen)
        .where(eq(dosen.idDosen, idDosen))
        .limit(1);

      if (!existing) {
        throw new AppError('NOT_FOUND', 'Data dosen tidak ditemukan.', 404);
      }

      const nextNidn = data.nidn ?? existing.nidn;
      const nextNama = data.nama ?? existing.nama;

      const userUpdate: Partial<typeof pengguna.$inferInsert> = {
        nama: nextNama,
        username: nextNidn,
      };
      if (data.password) {
        userUpdate.password = await hashPassword(data.password);
      }

      await tx
        .update(pengguna)
        .set(userUpdate)
        .where(eq(pengguna.idUser, existing.idUser));

      const [updated] = await tx
        .update(dosen)
        .set({ nidn: nextNidn, nama: nextNama })
        .where(eq(dosen.idDosen, idDosen))
        .returning({
          idDosen: dosen.idDosen,
          nidn: dosen.nidn,
          nama: dosen.nama,
          idUser: dosen.idUser,
        });

      return updated;
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw mapDbError(err, 'NIDN sudah digunakan oleh akun lain.') ?? err;
  }
}

export async function createMahasiswaWithAccount(
  input: z.infer<typeof CreateMahasiswaSchema>
): Promise<MahasiswaSummary> {
  const data = CreateMahasiswaSchema.parse(input);
  const db = getDb();
  const passwordHash = await hashPassword(data.password);

  try {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(pengguna)
        .values({
          nama: data.nama,
          username: data.nim,
          password: passwordHash,
          role: 'mahasiswa',
        })
        .returning({ idUser: pengguna.idUser });

      const [created] = await tx
        .insert(mahasiswa)
        .values({
          nim: data.nim,
          nama: data.nama,
          prodi: data.prodi,
          smt: data.smt,
          ips: data.ips.toFixed(2),
          idDosen: data.idDosen,
          idUser: user.idUser,
        })
        .returning({
          nim: mahasiswa.nim,
          nama: mahasiswa.nama,
          prodi: mahasiswa.prodi,
          smt: mahasiswa.smt,
          ips: mahasiswa.ips,
          idDosen: mahasiswa.idDosen,
          idUser: mahasiswa.idUser,
        });

      return created;
    });
  } catch (err) {
    throw (
      mapDbError(
        err,
        'NPM sudah terdaftar atau Dosen Wali tidak valid.'
      ) ?? err
    );
  }
}

export async function updateMahasiswa(
  nim: string,
  input: z.infer<typeof UpdateMahasiswaSchema>
): Promise<MahasiswaSummary> {
  const data = UpdateMahasiswaSchema.parse(input);
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(mahasiswa)
        .where(eq(mahasiswa.nim, nim))
        .limit(1);

      if (!existing) {
        throw new AppError('NOT_FOUND', 'Data mahasiswa tidak ditemukan.', 404);
      }

      const nextNama = data.nama ?? existing.nama;
      const userUpdate: Partial<typeof pengguna.$inferInsert> = {
        nama: nextNama,
      };
      if (data.password) {
        userUpdate.password = await hashPassword(data.password);
      }

      await tx
        .update(pengguna)
        .set(userUpdate)
        .where(eq(pengguna.idUser, existing.idUser));

      const [updated] = await tx
        .update(mahasiswa)
        .set({
          nama: nextNama,
          prodi: data.prodi ?? existing.prodi,
          smt: data.smt ?? existing.smt,
          ips: data.ips !== undefined ? data.ips.toFixed(2) : existing.ips,
          idDosen: data.idDosen ?? existing.idDosen,
        })
        .where(eq(mahasiswa.nim, nim))
        .returning({
          nim: mahasiswa.nim,
          nama: mahasiswa.nama,
          prodi: mahasiswa.prodi,
          smt: mahasiswa.smt,
          ips: mahasiswa.ips,
          idDosen: mahasiswa.idDosen,
          idUser: mahasiswa.idUser,
        });

      return updated;
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw mapDbError(err, 'Dosen Wali tidak valid.') ?? err;
  }
}

export async function createMataKuliah(
  input: z.infer<typeof CreateMataKuliahSchema>
) {
  const data = CreateMataKuliahSchema.parse(input);
  const db = getDb();
  try {
    const [created] = await db.insert(mataKuliah).values(data).returning();
    return created;
  } catch (err) {
    throw mapDbError(err, 'Kode mata kuliah sudah terdaftar.') ?? err;
  }
}

export async function updateMataKuliah(
  kdMk: string,
  input: z.infer<typeof UpdateMataKuliahSchema>
) {
  const data = UpdateMataKuliahSchema.parse(input);
  const db = getDb();
  const [updated] = await db
    .update(mataKuliah)
    .set(data)
    .where(eq(mataKuliah.kdMk, kdMk))
    .returning();
  if (!updated) {
    throw new AppError('NOT_FOUND', 'Mata kuliah tidak ditemukan.', 404);
  }
  return updated;
}

export async function deleteMasterRecord(
  entity: 'dosen' | 'mahasiswa' | 'mata_kuliah',
  id: string | number
): Promise<void> {
  const db = getDb();
  try {
    await db.transaction(async (tx) => {
      if (entity === 'dosen') {
        const idDosen = Number(id);
        const [deleted] = await tx
          .delete(dosen)
          .where(eq(dosen.idDosen, idDosen))
          .returning({ idUser: dosen.idUser });
        if (!deleted) {
          throw new AppError('NOT_FOUND', 'Data dosen tidak ditemukan.', 404);
        }
        await tx.delete(pengguna).where(eq(pengguna.idUser, deleted.idUser));
        return;
      }

      if (entity === 'mahasiswa') {
        const nim = String(id);
        const [deleted] = await tx
          .delete(mahasiswa)
          .where(eq(mahasiswa.nim, nim))
          .returning({ idUser: mahasiswa.idUser });
        if (!deleted) {
          throw new AppError('NOT_FOUND', 'Data mahasiswa tidak ditemukan.', 404);
        }
        await tx.delete(pengguna).where(eq(pengguna.idUser, deleted.idUser));
        return;
      }

      const kdMk = String(id);
      const [deleted] = await tx
        .delete(mataKuliah)
        .where(eq(mataKuliah.kdMk, kdMk))
        .returning({ kdMk: mataKuliah.kdMk });
      if (!deleted) {
        throw new AppError('NOT_FOUND', 'Mata kuliah tidak ditemukan.', 404);
      }
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw (
      mapDbError(
        err,
        'Data tidak dapat dihapus karena masih dipakai oleh relasi lain (Mahasiswa, Kelas, atau KRS).'
      ) ?? err
    );
  }
}

export async function listDosen(params: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<PaginatedResult<DosenSummary>> {
  const db = getDb();
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const q = params.q?.trim();
  const whereClause = q
    ? or(ilike(dosen.nidn, `%${q}%`), ilike(dosen.nama, `%${q}%`))
    : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(dosen)
    .where(whereClause);

  const data = await db
    .select({
      idDosen: dosen.idDosen,
      nidn: dosen.nidn,
      nama: dosen.nama,
      idUser: dosen.idUser,
    })
    .from(dosen)
    .where(whereClause)
    .orderBy(asc(dosen.nama))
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

export async function listMahasiswa(params: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<PaginatedResult<MahasiswaSummary>> {
  const db = getDb();
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const q = params.q?.trim();
  const whereClause = q
    ? or(
        ilike(mahasiswa.nim, `%${q}%`),
        ilike(mahasiswa.nama, `%${q}%`),
        ilike(mahasiswa.prodi, `%${q}%`)
      )
    : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(mahasiswa)
    .where(whereClause);

  const data = await db
    .select({
      nim: mahasiswa.nim,
      nama: mahasiswa.nama,
      prodi: mahasiswa.prodi,
      smt: mahasiswa.smt,
      ips: mahasiswa.ips,
      idDosen: mahasiswa.idDosen,
      dosenNama: dosen.nama,
      idUser: mahasiswa.idUser,
    })
    .from(mahasiswa)
    .innerJoin(dosen, eq(mahasiswa.idDosen, dosen.idDosen))
    .where(whereClause)
    .orderBy(asc(mahasiswa.nim))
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

export async function listMataKuliah(params: {
  page: number;
  pageSize: number;
  q?: string;
}) {
  const db = getDb();
  const page = Math.max(1, params.page);
  const pageSize = Math.min(100, Math.max(1, params.pageSize));
  const q = params.q?.trim();
  const whereClause = q
    ? or(ilike(mataKuliah.kdMk, `%${q}%`), ilike(mataKuliah.nmMk, `%${q}%`))
    : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(mataKuliah)
    .where(whereClause);

  const data = await db
    .select()
    .from(mataKuliah)
    .where(whereClause)
    .orderBy(asc(mataKuliah.smt), asc(mataKuliah.kdMk))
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

export async function getAdminOverviewCounts() {
  const db = getDb();
  const [[dsnCount], [mhsCount], [mkCount], [klsCount], [krsPending]] =
    await Promise.all([
      db.select({ total: count() }).from(dosen),
      db.select({ total: count() }).from(mahasiswa),
      db.select({ total: count() }).from(mataKuliah),
      db.select({ total: count() }).from(kelas),
      db
        .select({ total: count() })
        .from(krs)
        .where(sql`${krs.status} = 'diajukan'`),
    ]);

  return {
    totalDosen: Number(dsnCount.total),
    totalMahasiswa: Number(mhsCount.total),
    totalMataKuliah: Number(mkCount.total),
    totalKelas: Number(klsCount.total),
    krsDiajukan: Number(krsPending.total),
  };
}
