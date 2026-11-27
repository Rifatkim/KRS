import { existsSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb, getPool } from './index';
import {
  dosen,
  kelas,
  mahasiswa,
  mataKuliah,
  pengguna,
  type HariKuliah,
  type UserRole,
} from './schema';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

async function ensureUser(
  nama: string,
  username: string,
  plainPassword: string,
  role: UserRole
): Promise<number> {
  const db = getDb();
  const [existing] = await db
    .select({ idUser: pengguna.idUser })
    .from(pengguna)
    .where(eq(pengguna.username, username))
    .limit(1);

  if (existing) {
    return existing.idUser;
  }

  const passwordHash = await bcrypt.hash(plainPassword, 10);
  const [created] = await db
    .insert(pengguna)
    .values({ nama, username, password: passwordHash, role })
    .returning({ idUser: pengguna.idUser });

  return created.idUser;
}

async function ensureDosen(
  nidn: string,
  nama: string,
  plainPassword: string
): Promise<number> {
  const db = getDb();
  const idUser = await ensureUser(nama, nidn, plainPassword, 'dosen');
  const [existing] = await db
    .select({ idDosen: dosen.idDosen })
    .from(dosen)
    .where(eq(dosen.nidn, nidn))
    .limit(1);

  if (existing) {
    return existing.idDosen;
  }

  const [created] = await db
    .insert(dosen)
    .values({ nidn, nama, idUser })
    .returning({ idDosen: dosen.idDosen });

  return created.idDosen;
}

export async function seedDatabase(): Promise<{
  adminUsername: string;
  dosenNidns: string[];
  mahasiswaNims: string[];
}> {
  const db = getDb();

  await ensureUser('Admin Akademik', 'ADM001', 'admin123', 'admin');

  const idDosen1 = await ensureDosen('0312088901', 'Dr. Budi Santoso', 'dosen123');
  const idDosen2 = await ensureDosen('0325049102', 'Siti Rahma, M.Kom.', 'dosen123');

  const mahasiswaSeed = [
    {
      nim: '50424933',
      nama: 'Muhammad Rifat Hakim',
      prodi: 'Informatika',
      smt: 5,
      ips: '3.65',
      idDosen: idDosen1,
    },
    {
      nim: '50424925',
      nama: 'Alina Prafasya Laili',
      prodi: 'Informatika',
      smt: 5,
      ips: '2.75',
      idDosen: idDosen1,
    },
    {
      nim: '50424726',
      nama: 'Muhamad Adib Ilman Mubarok',
      prodi: 'Informatika',
      smt: 5,
      ips: '1.90',
      idDosen: idDosen2,
    },
  ];

  for (const mhs of mahasiswaSeed) {
    const idUser = await ensureUser(mhs.nama, mhs.nim, 'mhs123', 'mahasiswa');
    await db
      .insert(mahasiswa)
      .values({ ...mhs, idUser })
      .onConflictDoNothing({ target: mahasiswa.nim });
  }

  const mkSeed = [
    { kdMk: 'AK045329', nmMk: 'Sistem Basis Data 1', sks: 3, smt: 5 },
    { kdMk: 'AK045216', nmMk: 'Pemrograman Web', sks: 2, smt: 5 },
    { kdMk: 'AK045218', nmMk: 'Kecerdasan Artifisial', sks: 2, smt: 5 },
    { kdMk: 'AK045305', nmMk: 'Grafik Komputer', sks: 3, smt: 5 },
    { kdMk: 'AK045308', nmMk: 'Jaringan Komputer', sks: 3, smt: 5 },
    { kdMk: 'AK045339', nmMk: 'Perancangan dan Analisa Algoritma', sks: 3, smt: 5 },
  ];

  await db.insert(mataKuliah).values(mkSeed).onConflictDoNothing({ target: mataKuliah.kdMk });

  const existingClasses = await db.select({ idKelas: kelas.idKelas }).from(kelas).limit(1);
  if (existingClasses.length === 0) {
    const kelasSeed: Array<{
      kdMk: string;
      idDosen: number;
      hari: HariKuliah;
      jamMul: string;
      jamSel: string;
      ruang: string;
      kuota: number;
    }> = [
      {
        kdMk: 'AK045329',
        idDosen: idDosen1,
        hari: 'Senin',
        jamMul: '08:00',
        jamSel: '10:30',
        ruang: 'E301',
        kuota: 40,
      },
      {
        kdMk: 'AK045216',
        idDosen: idDosen2,
        hari: 'Senin',
        jamMul: '09:30',
        jamSel: '11:10',
        ruang: 'E302',
        kuota: 35,
      },
      {
        kdMk: 'AK045216',
        idDosen: idDosen2,
        hari: 'Selasa',
        jamMul: '08:00',
        jamSel: '09:40',
        ruang: 'E302',
        kuota: 35,
      },
      {
        kdMk: 'AK045218',
        idDosen: idDosen1,
        hari: 'Rabu',
        jamMul: '10:00',
        jamSel: '11:40',
        ruang: 'D204',
        kuota: 30,
      },
      {
        kdMk: 'AK045305',
        idDosen: idDosen2,
        hari: 'Kamis',
        jamMul: '13:00',
        jamSel: '15:30',
        ruang: 'G401',
        kuota: 30,
      },
      {
        kdMk: 'AK045308',
        idDosen: idDosen1,
        hari: 'Jumat',
        jamMul: '08:00',
        jamSel: '10:30',
        ruang: 'E305',
        kuota: 30,
      },
      {
        kdMk: 'AK045339',
        idDosen: idDosen2,
        hari: 'Sabtu',
        jamMul: '09:00',
        jamSel: '11:30',
        ruang: 'E402',
        kuota: 1,
      },
    ];

    await db.insert(kelas).values(kelasSeed);
  }

  return {
    adminUsername: 'ADM001',
    dosenNidns: ['0312088901', '0325049102'],
    mahasiswaNims: ['50424933', '50424925', '50424726'],
  };
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, '/').endsWith('src/db/seed.ts');

if (isDirectExecution) {
  seedDatabase()
    .then(async (summary) => {
      console.log('Seed berhasil:', summary);
      await getPool().end();
    })
    .catch(async (err) => {
      console.error('Seed gagal:', err);
      await getPool().end().catch(() => {});
      process.exit(1);
    });
}
