import { existsSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, it, expect } from 'vitest';
import { getDb } from '@/db';
import { dosen, krs } from '@/db/schema';
import { validateAdviseeKrs } from '@/lib/dosen/validation-service';
import { mutateKrsItem, submitStudentKrs } from '@/lib/krs/krs-transaction';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe.skipIf(!process.env.DATABASE_URL)(
  'dosen wali KRS validation & anti-IDOR',
  () => {
    it('enforces advisor ownership and allows approving/rejecting only diajukan KRS', async () => {
      const db = getDb();
      const testPeriode = `T9_${Date.now().toString().slice(-6)}`;
      const allDosen = await db.select().from(dosen).limit(2);
      expect(allDosen.length).toBeGreaterThanOrEqual(2);

      // Seeded 50424933 belongs to dosen1 (0312088901); 50424726 belongs to dosen2
      const dosen1 = allDosen.find((d) => d.nidn === '0312088901')!;
      const dosen2 = allDosen.find((d) => d.nidn === '0325049102')!;

      // Find first class ID from seed
      const snap0 = await mutateKrsItem({
        nim: '50424933',
        idKelas: 1,
        action: 'add',
        periode: testPeriode,
      });
      const idKrs = snap0.krs.idKrs!;

      try {
        // Cannot validate while still draft
        await expect(
          validateAdviseeKrs({
            idDosen: dosen1.idDosen,
            idKrs,
            decision: 'disetujui',
          })
        ).rejects.toMatchObject({ code: 'CONFLICT', status: 409 });

        await submitStudentKrs('50424933', testPeriode);

        // Wrong advisor (dosen2) must get 403 FORBIDDEN (IDOR guard)
        await expect(
          validateAdviseeKrs({
            idDosen: dosen2.idDosen,
            idKrs,
            decision: 'disetujui',
          })
        ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });

        // Correct advisor rejects -> ditolak
        const rejected = await validateAdviseeKrs({
          idDosen: dosen1.idDosen,
          idKrs,
          decision: 'ditolak',
        });
        expect(rejected.status).toBe('ditolak');

        // Student revises and resubmits, then advisor approves -> disetujui
        await mutateKrsItem({
          nim: '50424933',
          idKelas: 3,
          action: 'add',
          periode: testPeriode,
        });
        await submitStudentKrs('50424933', testPeriode);

        const approved = await validateAdviseeKrs({
          idDosen: dosen1.idDosen,
          idKrs,
          decision: 'disetujui',
        });
        expect(approved.status).toBe('disetujui');
      } finally {
        // Restore kelas.terisi decremented by cascade delete via explicit cancels first or reset
        const current = await db
          .select()
          .from(krs)
          .where(eq(krs.idKrs, idKrs))
          .limit(1);
        if (current.length > 0) {
          // Force status draft to clean up terisi accurately before deleting test KRS
          await db
            .update(krs)
            .set({ status: 'draft' })
            .where(eq(krs.idKrs, idKrs));
          await mutateKrsItem({
            nim: '50424933',
            idKelas: 1,
            action: 'cancel',
            periode: testPeriode,
          }).catch(() => {});
          await mutateKrsItem({
            nim: '50424933',
            idKelas: 3,
            action: 'cancel',
            periode: testPeriode,
          }).catch(() => {});
          await db.delete(krs).where(eq(krs.idKrs, idKrs));
        }
      }
    }, 25000);
  }
);
