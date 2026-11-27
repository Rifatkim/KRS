import { describe, it, expect } from 'vitest';
import { getMaxSksByIps } from '@/config/sks-rules';
import { AppError, fail, handleApiError, ok } from '@/lib/api-response';

describe('getMaxSksByIps', () => {
  it('returns 24 SKS for IPS >= 3.00', () => {
    expect(getMaxSksByIps(3.0)).toBe(24);
    expect(getMaxSksByIps(3.85)).toBe(24);
    expect(getMaxSksByIps(4.0)).toBe(24);
  });

  it('returns 21 SKS for 2.50 <= IPS < 3.00', () => {
    expect(getMaxSksByIps(2.5)).toBe(21);
    expect(getMaxSksByIps(2.99)).toBe(21);
  });

  it('returns 18 SKS for 2.00 <= IPS < 2.50', () => {
    expect(getMaxSksByIps(2.0)).toBe(18);
    expect(getMaxSksByIps(2.49)).toBe(18);
  });

  it('returns 15 SKS for IPS < 2.00, and 20 SKS for semester 1 with IPS 0', () => {
    expect(getMaxSksByIps(1.99)).toBe(15);
    expect(getMaxSksByIps(0.0, 2)).toBe(15);
    expect(getMaxSksByIps(0.0, 1)).toBe(20);
  });
});

describe('api-response helpers', () => {
  it('formats success responses with status and JSON body', async () => {
    const res = ok({ count: 3 }, 201);
    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toEqual({ count: 3 });
  });

  it('formats standard APIError envelope', async () => {
    const res = fail('SCHEDULE_CONFLICT', 'Jadwal bentrok', 409, { idKelas: 2 });
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({
      error: {
        code: 'SCHEDULE_CONFLICT',
        message: 'Jadwal bentrok',
        details: { idKelas: 2 },
      },
    });
  });

  it('maps AppError cleanly and hides unknown internal errors', async () => {
    const appRes = handleApiError(new AppError('QUOTA_EXCEEDED', 'Kelas penuh', 409));
    expect(appRes.status).toBe(409);
    await expect(appRes.json()).resolves.toEqual({
      error: { code: 'QUOTA_EXCEEDED', message: 'Kelas penuh' },
    });

    const unknownRes = handleApiError(new Error('secret db string leaked'));
    expect(unknownRes.status).toBe(500);
    const body = await unknownRes.json();
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(body.error.message).not.toContain('secret db string leaked');
  });
});
