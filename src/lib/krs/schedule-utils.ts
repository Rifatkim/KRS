export const HARI_ORDER: Record<string, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

export function toMinutes(timeStr: string): number {
  const [hStr = '0', mStr = '0'] = timeStr.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

export function formatShortTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

/**
 * Dua jadwal bentrok jika harinya sama dan rentang waktunya saling tumpang tindih.
 * Jadwal bersebelahan persis (mis. 08:00-10:00 dan 10:00-12:00) TIDAK bentrok.
 */
export function isScheduleOverlapping(
  a: { hari: string; jamMul: string; jamSel: string },
  b: { hari: string; jamMul: string; jamSel: string }
): boolean {
  if (a.hari !== b.hari) return false;
  const aStart = toMinutes(a.jamMul);
  const aEnd = toMinutes(a.jamSel);
  const bStart = toMinutes(b.jamMul);
  const bEnd = toMinutes(b.jamSel);
  return aStart < bEnd && bStart < aEnd;
}
