import { existsSync } from 'node:fs';
import { describe, it, expect, beforeAll } from 'vitest';
import {
  LoginInputSchema,
  authenticateUser,
  getRedirectPathByRole,
} from '@/lib/auth/login-service';
import { AppError } from '@/lib/api-response';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe('login schema & role redirect', () => {
  it('rejects empty identifier or password', () => {
    expect(LoginInputSchema.safeParse({ identifier: '', password: '123' }).success).toBe(false);
    expect(LoginInputSchema.safeParse({ identifier: '50424933', password: '' }).success).toBe(false);
    expect(
      LoginInputSchema.safeParse({ identifier: ' 50424933 ', password: 'mhs123' }).success
    ).toBe(true);
  });

  it('maps each role to its portal root', () => {
    expect(getRedirectPathByRole('mahasiswa')).toBe('/mahasiswa');
    expect(getRedirectPathByRole('dosen')).toBe('/dosen');
    expect(getRedirectPathByRole('admin')).toBe('/admin');
  });
});

describe.skipIf(!process.env.DATABASE_URL)('authenticateUser against Neon DB', () => {
  beforeAll(() => {
    process.env.AUTH_SECRET ??= 'test-secret-key-minimum-32-chars-long';
  });

  it('authenticates seeded mahasiswa via NPM without exposing password', async () => {
    const session = await authenticateUser('50424933', 'mhs123');
    expect(session.role).toBe('mahasiswa');
    expect(session.nim).toBe('50424933');
    expect(session.username).toBe('50424933');
    expect('password' in session).toBe(false);
  });

  it('authenticates seeded dosen via NIDN and admin via staff ID', async () => {
    const dosenSession = await authenticateUser('0312088901', 'dosen123');
    expect(dosenSession.role).toBe('dosen');
    expect(typeof dosenSession.idDosen).toBe('number');

    const adminSession = await authenticateUser('ADM001', 'admin123');
    expect(adminSession.role).toBe('admin');
  });

  it('returns identical generic INVALID_CREDENTIALS error for unknown user and wrong password', async () => {
    let unknownErr: unknown;
    let wrongPassErr: unknown;

    try {
      await authenticateUser('99999999', 'mhs123');
    } catch (err) {
      unknownErr = err;
    }

    try {
      await authenticateUser('50424933', 'wrong-pass');
    } catch (err) {
      wrongPassErr = err;
    }

    expect(unknownErr).toBeInstanceOf(AppError);
    expect(wrongPassErr).toBeInstanceOf(AppError);
    expect((unknownErr as AppError).code).toBe('INVALID_CREDENTIALS');
    expect((wrongPassErr as AppError).code).toBe('INVALID_CREDENTIALS');
    expect((unknownErr as AppError).status).toBe(401);
    expect((wrongPassErr as AppError).status).toBe(401);
    expect((unknownErr as AppError).message).toBe((wrongPassErr as AppError).message);
  });
});
