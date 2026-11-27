import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  getAdvisorApprovalReport,
  getClassQuotaReport,
  getStudentSksReport,
  toCsv,
} from '@/lib/reports/report-queries';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

describe('CSV exporter safety and formatting', () => {
  it('escapes commas, quotes, and guards spreadsheet formula prefixes', () => {
    const csv = toCsv(
      ['NIM', 'Nama', 'Catatan'],
      [
        ['50424933', 'Rifat, Hakim', '=CMD("calc")'],
        ['50424925', 'Alina "Laili"', '+1+2'],
      ]
    );

    const lines = csv.split('\n');
    expect(lines[0]).toBe('NIM,Nama,Catatan');
    expect(lines[1]).toBe('50424933,"Rifat, Hakim","\'=CMD(""calc"")"');
    expect(lines[2]).toBe('50424925,"Alina ""Laili""",\'+1+2');
  });
});

describe.skipIf(!process.env.DATABASE_URL)('academic report queries (Neon DB)', () => {
  it('computes Output #4, #5, #6 and respects advisor filter isolation', async () => {
    const sksReport = await getStudentSksReport({ page: 1, pageSize: 20 });
    expect(sksReport.data.length).toBeGreaterThanOrEqual(3);
    const rifat = sksReport.data.find((r) => r.nim === '50424933');
    expect(rifat?.maxSks).toBe(24);

    const quotaReport = await getClassQuotaReport({ page: 1, pageSize: 20 });
    expect(quotaReport.data.length).toBeGreaterThanOrEqual(7);
    for (const row of quotaReport.data) {
      expect(row.sisaKuota).toBe(Math.max(0, row.kuota - row.terisi));
    }

    const allAdvisors = await getAdvisorApprovalReport({});
    expect(allAdvisors.length).toBeGreaterThanOrEqual(2);

    const singleAdvisor = await getAdvisorApprovalReport({
      idDosenFilter: allAdvisors[0].idDosen,
    });
    expect(singleAdvisor).toHaveLength(1);
    expect(singleAdvisor[0].idDosen).toBe(allAdvisors[0].idDosen);
  });
});
