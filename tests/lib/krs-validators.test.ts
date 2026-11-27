import { describe, it, expect } from 'vitest';
import { isScheduleOverlapping } from '@/lib/krs/schedule-utils';
import { evaluateKrsAddRules } from '@/lib/krs/validators';

describe('isScheduleOverlapping', () => {
  it('treats exact boundary adjacency (10:00 vs 10:00) as non-overlapping', () => {
    expect(
      isScheduleOverlapping(
        { hari: 'Senin', jamMul: '08:00:00', jamSel: '10:00:00' },
        { hari: 'Senin', jamMul: '10:00:00', jamSel: '12:00:00' }
      )
    ).toBe(false);
  });

  it('detects overlap when same day and ranges intersect by even 1 minute', () => {
    expect(
      isScheduleOverlapping(
        { hari: 'Senin', jamMul: '08:00:00', jamSel: '10:00:00' },
        { hari: 'Senin', jamMul: '09:59:00', jamSel: '11:30:00' }
      )
    ).toBe(true);

    expect(
      isScheduleOverlapping(
        { hari: 'Senin', jamMul: '08:00:00', jamSel: '10:00:00' },
        { hari: 'Selasa', jamMul: '08:30:00', jamSel: '10:00:00' }
      )
    ).toBe(false);
  });
});

describe('evaluateKrsAddRules', () => {
  const baseCandidate = {
    idKelas: 10,
    kdMk: 'AK045308',
    nmMk: 'Jaringan Komputer',
    sks: 3,
    hari: 'Rabu',
    jamMul: '10:00:00',
    jamSel: '12:00:00',
    kuota: 30,
    terisi: 5,
  };

  it('rejects full quota with QUOTA_EXCEEDED', () => {
    expect(() =>
      evaluateKrsAddRules({
        candidate: { ...baseCandidate, kuota: 30, terisi: 30 },
        activeItems: [],
        maxSks: 24,
      })
    ).toThrowError(expect.objectContaining({ code: 'QUOTA_EXCEEDED', status: 409 }));
  });

  it('rejects duplicate course kdMk among active items with DUPLICATE_COURSE', () => {
    expect(() =>
      evaluateKrsAddRules({
        candidate: baseCandidate,
        activeItems: [
          {
            idKelas: 11,
            kdMk: 'AK045308',
            nmMk: 'Jaringan Komputer',
            sks: 3,
            hari: 'Jumat',
            jamMul: '08:00:00',
            jamSel: '10:00:00',
          },
        ],
        maxSks: 24,
      })
    ).toThrowError(expect.objectContaining({ code: 'DUPLICATE_COURSE', status: 409 }));
  });

  it('rejects schedule conflict among active items with SCHEDULE_CONFLICT', () => {
    expect(() =>
      evaluateKrsAddRules({
        candidate: baseCandidate,
        activeItems: [
          {
            idKelas: 2,
            kdMk: 'AK045216',
            nmMk: 'Pemrograman Web',
            sks: 2,
            hari: 'Rabu',
            jamMul: '09:00:00',
            jamSel: '10:30:00',
          },
        ],
        maxSks: 24,
      })
    ).toThrowError(expect.objectContaining({ code: 'SCHEDULE_CONFLICT', status: 409 }));
  });

  it('rejects exceeding maxSks with SKS_LIMIT_EXCEEDED', () => {
    expect(() =>
      evaluateKrsAddRules({
        candidate: baseCandidate,
        activeItems: [
          {
            idKelas: 1,
            kdMk: 'AK045329',
            nmMk: 'Sistem Basis Data 1',
            sks: 14,
            hari: 'Senin',
            jamMul: '08:00:00',
            jamSel: '10:00:00',
          },
        ],
        maxSks: 15,
      })
    ).toThrowError(expect.objectContaining({ code: 'SKS_LIMIT_EXCEEDED', status: 422 }));
  });
});
