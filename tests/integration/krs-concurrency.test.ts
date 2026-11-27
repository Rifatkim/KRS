import { existsSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { describe, it, expect } from 'vitest';
import { getDb } from '@/db';
import { detailKrs, dosen, kelas, krs } from '@/db/schema';
import { mutateKrsItem, submitStudentKrs } from '@/lib/krs/krs-transaction';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe.skipIf(!process.env.DATABASE_URL)(
  'KRS atomic transaction concurrency & lifecycle (Neon PostgreSQL)',
  () => {
    it('prevents overselling last seat under parallel requests and handles cancel/reactivate/lock', async () => {
      const db = getDb();
      const testPeriode = `T7_${Date.now().toString().slice(-6)}`;
      const [firstDosen] = await db.select().from(dosen).limit(1);
      expect(firstDosen).toBeDefined();

      const [tempKelas] = await db
        .insert(kelas)
        .values({
          kdMk: 'AK045339',
          idDosen: firstDosen.idDosen,
          hari: 'Sabtu',
          jamMul: '13:00',
          jamSel: '15:00',
          ruang: 'T701',
          kuota: 1,
          terisi: 0,
        })
        .returning();

      try {
        // 1. Concurrent race for 1 last seat between two students
        const results = await Promise.allSettled([
          mutateKrsItem({
            nim: '50424933',
            idKelas: tempKelas.idKelas,
            action: 'add',
            periode: testPeriode,
          }),
          mutateKrsItem({
            nim: '50424925',
            idKelas: tempKelas.idKelas,
            action: 'add',
            periode: testPeriode,
          }),
        ]);

        const fulfilled = results.filter((r) => r.status === 'fulfilled');
        const rejected = results.filter(
          (r): r is PromiseRejectedResult => r.status === 'rejected'
        );

        expect(fulfilled).toHaveLength(1);
        expect(rejected).toHaveLength(1);
        expect(rejected[0].reason).toMatchObject({
          code: 'QUOTA_EXCEEDED',
          status: 409,
        });

        const [afterRaceKelas] = await db
          .select()
          .from(kelas)
          .where(eq(kelas.idKelas, tempKelas.idKelas));
        expect(afterRaceKelas.terisi).toBe(1);

        const activeDetails = await db
          .select()
          .from(detailKrs)
          .where(
            and(
              eq(detailKrs.idKelas, tempKelas.idKelas),
              eq(detailKrs.status, 'aktif')
            )
          );
        expect(activeDetails).toHaveLength(1);

        const winnerNim = fulfilled[0].status === 'fulfilled' ? fulfilled[0].value.mahasiswa.nim : '';

        // 2. Cancel restores terisi to 0 and sets detail_krs.status = 'batal'
        const afterCancel = await mutateKrsItem({
          nim: winnerNim,
          idKelas: tempKelas.idKelas,
          action: 'cancel',
          periode: testPeriode,
        });
        expect(afterCancel.krs.totSks).toBe(0);

        const [afterCancelKelas] = await db
          .select()
          .from(kelas)
          .where(eq(kelas.idKelas, tempKelas.idKelas));
        expect(afterCancelKelas.terisi).toBe(0);

        // 3. Re-activating the cancelled class updates existing detail_krs row cleanly
        const afterReactivate = await mutateKrsItem({
          nim: winnerNim,
          idKelas: tempKelas.idKelas,
          action: 'add',
          periode: testPeriode,
        });
        expect(afterReactivate.krs.totSks).toBe(3);

        // 4. Submitting locks KRS against further mutations
        const submitted = await submitStudentKrs(winnerNim, testPeriode);
        expect(submitted.krs.status).toBe('diajukan');

        await expect(
          mutateKrsItem({
            nim: winnerNim,
            idKelas: tempKelas.idKelas,
            action: 'cancel',
            periode: testPeriode,
          })
        ).rejects.toMatchObject({ code: 'KRS_LOCKED', status: 409 });
      } finally {
        await db.delete(krs).where(eq(krs.periode, testPeriode));
        await db.delete(kelas).where(eq(kelas.idKelas, tempKelas.idKelas));
      }
    }, 20000);
  }
);
