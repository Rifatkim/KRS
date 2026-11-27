import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { dosen, mahasiswa, pengguna } from '@/db/schema';
import { AppError } from '@/lib/api-response';
import { verifyPassword } from './password';
import type { Role, SessionPayload } from './session';

export const LoginInputSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'NPM / ID Pengguna wajib diisi.')
    .max(30, 'NPM / ID Pengguna maksimal 30 karakter.'),
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi terlalu panjang.'),
});

export function getRedirectPathByRole(role: Role): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'dosen':
      return '/dosen';
    case 'mahasiswa':
      return '/mahasiswa';
  }
}

export async function authenticateUser(
  identifier: string,
  password: string
): Promise<SessionPayload> {
  const db = getDb();
  const [user] = await db
    .select({
      idUser: pengguna.idUser,
      nama: pengguna.nama,
      username: pengguna.username,
      password: pengguna.password,
      role: pengguna.role,
    })
    .from(pengguna)
    .where(eq(pengguna.username, identifier.trim()))
    .limit(1);

  const genericError = new AppError(
    'INVALID_CREDENTIALS',
    'NPM / ID atau kata sandi salah.',
    401
  );

  if (!user) {
    throw genericError;
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    throw genericError;
  }

  const session: SessionPayload = {
    idUser: user.idUser,
    username: user.username,
    nama: user.nama,
    role: user.role,
  };

  if (user.role === 'mahasiswa') {
    const [mhs] = await db
      .select({ nim: mahasiswa.nim })
      .from(mahasiswa)
      .where(eq(mahasiswa.idUser, user.idUser))
      .limit(1);
    if (!mhs) {
      throw new AppError(
        'FORBIDDEN',
        'Akun mahasiswa belum terhubung ke profil mahasiswa.',
        403
      );
    }
    session.nim = mhs.nim;
  } else if (user.role === 'dosen') {
    const [dsn] = await db
      .select({ idDosen: dosen.idDosen })
      .from(dosen)
      .where(eq(dosen.idUser, user.idUser))
      .limit(1);
    if (!dsn) {
      throw new AppError(
        'FORBIDDEN',
        'Akun dosen belum terhubung ke profil dosen.',
        403
      );
    }
    session.idDosen = dsn.idDosen;
  }

  return session;
}
