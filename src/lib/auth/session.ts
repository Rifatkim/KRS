import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from '@/db/schema';

export type Role = UserRole;

export interface SessionPayload {
  idUser: number;
  username: string;
  nama: string;
  role: Role;
  nim?: string;
  idDosen?: number;
}

export const SESSION_COOKIE_NAME = 'krs_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET wajib disetel (minimal 32 karakter).');
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ['HS256'],
    });
    const idUser = payload.idUser;
    const username = payload.username;
    const nama = payload.nama;
    const role = payload.role;
    if (
      typeof idUser !== 'number' ||
      typeof username !== 'string' ||
      typeof nama !== 'string' ||
      (role !== 'admin' && role !== 'dosen' && role !== 'mahasiswa')
    ) {
      return null;
    }

    const session: SessionPayload = { idUser, username, nama, role };
    if (typeof payload.nim === 'string') session.nim = payload.nim;
    if (typeof payload.idDosen === 'number') session.idDosen = payload.idDosen;
    return session;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
