import { and, asc, count, eq, ilike, inArray, or } from 'drizzle-orm';
import { ACTIVE_PERIODE, getMaxSksByIps } from '@/config/sks-rules';
import { getDb } from '@/db';
import { parsePaginationParams } from '@/lib/api-response';
import {
  detailKrs,
  dosen,
  kelas,
  krs,
  mahasiswa,
  mataKuliah,
  type HariKuliah,
} from '@/db/schema';
import type { PaginatedResult } from '@/lib/admin/master-service';

export interface StudentSksReportRow {
  nim: string;
  nama: string;
  prodi: string;
  smt: number;
  ips: string;
  maxSks: number;
  totSks: number;
  status: string;
  dosenWaliNama: string;
}

export interface ClassParticipantItem {
  nim: string;
  nama: string;
  prodi: string;
}

export interface ClassQuotaReportRow {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  dosenNama: string;
  hari: HariKuliah;
  jamMul: string;
  jamSel: string;
  ruang: string;
  kuota: number;
  terisi: number;
  sisaKuota: number;
  persenTerisi: number;
  peserta: ClassParticipantItem[];
}

export interface AdvisorApprovalReportRow {
  idDosen: number;
  nidn: string;
  namaDosen: string;
  totalBimbingan: number;
  disetujui: number;
  diajukan: number;
  ditolak: number;
  draft: number;
  belumIsi: number;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): string {
  const escapeCell = (raw: string | number | null | undefined): string => {
    let str = raw === null || raw === undefined ? '' : String(raw);
    if (/^[=+\-@]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(','));
  }
  return lines.join('\n');
}

export async function getStudentSksReport(params: {
  periode?: string;
  page?: number;
  pageSize?: number;
  q?: string;
  idDosenFilter?: number;
}): Promise<PaginatedResult<StudentSksReportRow>> {
  const db = getDb();
  const periode = params.periode ?? ACTIVE_PERIODE;
  const { page, pageSize } = parsePaginationParams(params.page, params.pageSize, 50, 2000);
  const q = params.q?.trim();

  const searchCond = q
    ? or(
        ilike(mahasiswa.nim, `%${q}%`),
        ilike(mahasiswa.nama, `%${q}%`),
        ilike(mahasiswa.prodi, `%${q}%`)
      )
    : undefined;
  const advisorCond =
    params.idDosenFilter !== undefined
      ? eq(mahasiswa.idDosen, params.idDosenFilter)
      : undefined;
  const whereClause =
    searchCond && advisorCond
      ? and(searchCond, advisorCond)
      : searchCond ?? advisorCond;

  const [{ total }] = await db
    .select({ total: count() })
    .from(mahasiswa)
    .where(whereClause);

  const rows = await db
    .select({
      nim: mahasiswa.nim,
      nama: mahasiswa.nama,
      prodi: mahasiswa.prodi,
      smt: mahasiswa.smt,
      ips: mahasiswa.ips,
      totSks: krs.totSks,
      status: krs.status,
      dosenWaliNama: dosen.nama,
    })
    .from(mahasiswa)
    .innerJoin(dosen, eq(mahasiswa.idDosen, dosen.idDosen))
    .leftJoin(krs, and(eq(krs.nim, mahasiswa.nim), eq(krs.periode, periode)))
    .where(whereClause)
    .orderBy(asc(mahasiswa.nim))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    data: rows.map((r) => ({
      nim: r.nim,
      nama: r.nama,
      prodi: r.prodi,
      smt: r.smt,
      ips: r.ips,
      maxSks: getMaxSksByIps(Number(r.ips), r.smt),
      totSks: r.totSks ?? 0,
      status: r.status ?? 'belum_isi',
      dosenWaliNama: r.dosenWaliNama,
    })),
    pagination: {
      page,
      pageSize,
      totalItems: Number(total),
      totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
    },
  };
}

export async function getClassQuotaReport(params: {
  periode?: string;
  page?: number;
  pageSize?: number;
  q?: string;
}): Promise<PaginatedResult<ClassQuotaReportRow>> {
  const db = getDb();
  const periode = params.periode ?? ACTIVE_PERIODE;
  const { page, pageSize } = parsePaginationParams(params.page, params.pageSize, 50, 2000);
  const q = params.q?.trim();

  const whereClause = q
    ? or(
        ilike(mataKuliah.kdMk, `%${q}%`),
        ilike(mataKuliah.nmMk, `%${q}%`),
        ilike(kelas.ruang, `%${q}%`)
      )
    : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(kelas)
    .innerJoin(mataKuliah, eq(kelas.kdMk, mataKuliah.kdMk))
    .where(whereClause);

  const classRows = await db
    .select({
      idKelas: kelas.idKelas,
      kdMk: kelas.kdMk,
      nmMk: mataKuliah.nmMk,
      sks: mataKuliah.sks,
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
    .orderBy(asc(kelas.kdMk), asc(kelas.idKelas))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const classIds = classRows.map((c) => c.idKelas);
  const pesertaMap = new Map<number, ClassParticipantItem[]>();

  if (classIds.length > 0) {
    const enrolled = await db
      .select({
        idKelas: detailKrs.idKelas,
        nim: mahasiswa.nim,
        nama: mahasiswa.nama,
        prodi: mahasiswa.prodi,
      })
      .from(detailKrs)
      .innerJoin(krs, eq(detailKrs.idKrs, krs.idKrs))
      .innerJoin(mahasiswa, eq(krs.nim, mahasiswa.nim))
      .where(
        and(
          inArray(detailKrs.idKelas, classIds),
          eq(detailKrs.status, 'aktif'),
          eq(krs.periode, periode)
        )
      )
      .orderBy(asc(mahasiswa.nim));

    for (const row of enrolled) {
      const list = pesertaMap.get(row.idKelas) ?? [];
      list.push({ nim: row.nim, nama: row.nama, prodi: row.prodi });
      pesertaMap.set(row.idKelas, list);
    }
  }

  return {
    data: classRows.map((c) => {
      const sisaKuota = Math.max(0, c.kuota - c.terisi);
      const persenTerisi =
        c.kuota > 0 ? Math.round((c.terisi / c.kuota) * 100) : 0;
      return {
        ...c,
        sisaKuota,
        persenTerisi,
        peserta: pesertaMap.get(c.idKelas) ?? [],
      };
    }),
    pagination: {
      page,
      pageSize,
      totalItems: Number(total),
      totalPages: Math.max(1, Math.ceil(Number(total) / pageSize)),
    },
  };
}

export async function getAdvisorApprovalReport(params: {
  periode?: string;
  idDosenFilter?: number;
}): Promise<AdvisorApprovalReportRow[]> {
  const db = getDb();
  const periode = params.periode ?? ACTIVE_PERIODE;

  const dosenRows = await db
    .select({
      idDosen: dosen.idDosen,
      nidn: dosen.nidn,
      namaDosen: dosen.nama,
    })
    .from(dosen)
    .where(
      params.idDosenFilter !== undefined
        ? eq(dosen.idDosen, params.idDosenFilter)
        : undefined
    )
    .orderBy(asc(dosen.nama));

  const mhsRows = await db
    .select({
      idDosen: mahasiswa.idDosen,
      status: krs.status,
    })
    .from(mahasiswa)
    .leftJoin(krs, and(eq(krs.nim, mahasiswa.nim), eq(krs.periode, periode)))
    .where(
      params.idDosenFilter !== undefined
        ? eq(mahasiswa.idDosen, params.idDosenFilter)
        : undefined
    );

  const summaryMap = new Map<number, AdvisorApprovalReportRow>();
  for (const d of dosenRows) {
    summaryMap.set(d.idDosen, {
      idDosen: d.idDosen,
      nidn: d.nidn,
      namaDosen: d.namaDosen,
      totalBimbingan: 0,
      disetujui: 0,
      diajukan: 0,
      ditolak: 0,
      draft: 0,
      belumIsi: 0,
    });
  }

  for (const m of mhsRows) {
    const agg = summaryMap.get(m.idDosen);
    if (!agg) continue;
    agg.totalBimbingan += 1;
    if (m.status === 'disetujui') agg.disetujui += 1;
    else if (m.status === 'diajukan') agg.diajukan += 1;
    else if (m.status === 'ditolak') agg.ditolak += 1;
    else if (m.status === 'draft') agg.draft += 1;
    else agg.belumIsi += 1;
  }

  return Array.from(summaryMap.values());
}
