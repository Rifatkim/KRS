import { z } from 'zod';
import { AppError } from '@/lib/api-response';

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
