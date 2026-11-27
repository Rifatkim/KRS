import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { signSessionToken, verifySessionToken } from '@/lib/auth/session';
import { checkLoginRateLimit, resetLoginRateLimit } from '@/lib/auth/rate-limit';

describe('auth utilities', () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = 'test-secret-key-minimum-32-chars-long';
  });

  it('hashes and verifies password securely without storing plaintext', async () => {
    const hash = await hashPassword('rahasia123');
    expect(hash).not.toBe('rahasia123');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('rahasia123', hash)).toBe(true);
    expect(await verifyPassword('salah123', hash)).toBe(false);
  });

  it('signs and verifies JWT session payload and rejects tampered tokens', async () => {
    const token = await signSessionToken({
      idUser: 1,
      username: '50424933',
      nama: 'Muhammad Rifat Hakim',
      role: 'mahasiswa',
      nim: '50424933',
    });

    const parsed = await verifySessionToken(token);
    expect(parsed).toEqual({
      idUser: 1,
      username: '50424933',
      nama: 'Muhammad Rifat Hakim',
      role: 'mahasiswa',
      nim: '50424933',
    });

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it('blocks login attempts after 10 failures within window and resets cleanly', () => {
    const key = '127.0.0.1:50424933';
    resetLoginRateLimit(key);
    for (let i = 0; i < 10; i++) {
      expect(checkLoginRateLimit(key).allowed).toBe(true);
    }
    const blocked = checkLoginRateLimit(key);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    resetLoginRateLimit(key);
    expect(checkLoginRateLimit(key).allowed).toBe(true);
  });
});
