/**
 * Konfigurasi aturan batas SKS berdasarkan IPS mahasiswa dan periode akademik aktif.
 * Disimpan sebagai konfigurasi kode (sesuai Bagian 10 laporan M3) agar jumlah tabel DB tetap 7.
 */
export const ACTIVE_PERIODE = process.env.ACTIVE_PERIODE ?? '2026/2027G';

export interface SksRule {
  minIps: number;
  maxSks: number;
  label: string;
}

export const SKS_RULES: readonly SksRule[] = [
  { minIps: 3.0, maxSks: 24, label: 'IPS >= 3.00' },
  { minIps: 2.5, maxSks: 21, label: '2.50 <= IPS < 3.00' },
  { minIps: 2.0, maxSks: 18, label: '2.00 <= IPS < 2.50' },
  { minIps: 0.0, maxSks: 15, label: 'IPS < 2.00' },
];

export const FIRST_SEMESTER_DEFAULT_SKS = 20;

/**
 * Menghitung batas maksimal SKS yang boleh diambil mahasiswa berdasarkan IPS (dan semester).
 */
export function getMaxSksByIps(ips: number, smt?: number): number {
  if (smt === 1 && ips === 0) {
    return FIRST_SEMESTER_DEFAULT_SKS;
  }

  for (const rule of SKS_RULES) {
    if (ips >= rule.minIps) {
      return rule.maxSks;
    }
  }

  return 15;
}
