import { describe, it, expect } from 'vitest';
import {
  CreateKelasSchema,
  findRoomOrLecturerConflict,
  validateQuotaUpdate,
} from '@/lib/admin/kelas-service';

describe('kelas-service validation rules', () => {
  it('rejects jamSel <= jamMul and non-positive kuota', () => {
    expect(
      CreateKelasSchema.safeParse({
        kdMk: 'AK045329',
        idDosen: 1,
        hari: 'Senin',
        jamMul: '10:00',
        jamSel: '08:00',
        ruang: 'E301',
        kuota: 40,
      }).success
    ).toBe(false);

    expect(
      CreateKelasSchema.safeParse({
        kdMk: 'AK045329',
        idDosen: 1,
        hari: 'Senin',
        jamMul: '08:00',
        jamSel: '10:00',
        ruang: 'E301',
        kuota: 0,
      }).success
    ).toBe(false);

    expect(
      CreateKelasSchema.safeParse({
        kdMk: 'AK045329',
        idDosen: 1,
        hari: 'Senin',
        jamMul: '08:00',
        jamSel: '10:00',
        ruang: 'E301',
        kuota: 30,
      }).success
    ).toBe(true);
  });

  it('rejects reducing kuota below current terisi', () => {
    expect(() => validateQuotaUpdate(10, 12)).toThrowError();
    expect(() => validateQuotaUpdate(12, 12)).not.toThrowError();
  });

  it('detects overlapping room or lecturer schedules while allowing adjacent hours', () => {
    const existing = [
      {
        idKelas: 1,
        idDosen: 1,
        hari: 'Senin',
        jamMul: '08:00:00',
        jamSel: '10:00:00',
        ruang: 'E301',
      },
    ];

    // Adjacent 10:00-12:00 same room & lecturer -> OK
    expect(
      findRoomOrLecturerConflict(
        { idDosen: 1, hari: 'Senin', jamMul: '10:00', jamSel: '12:00', ruang: 'E301' },
        existing
      )
    ).toBeNull();

    // Overlapping room with different lecturer -> conflict
    expect(
      findRoomOrLecturerConflict(
        { idDosen: 2, hari: 'Senin', jamMul: '09:30', jamSel: '11:00', ruang: 'E301' },
        existing
      )
    ).toContain('Ruang E301');

    // Overlapping lecturer in different room -> conflict
    expect(
      findRoomOrLecturerConflict(
        { idDosen: 1, hari: 'Senin', jamMul: '09:00', jamSel: '10:30', ruang: 'E305' },
        existing
      )
    ).toContain('Dosen');
  });
});
