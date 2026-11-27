import { AppError } from '@/lib/api-response';
import { formatShortTime, isScheduleOverlapping } from './schedule-utils';

export interface ActiveKrsClassItem {
  idKelas: number;
  kdMk: string;
  nmMk: string;
  sks: number;
  hari: string;
  jamMul: string;
  jamSel: string;
}

export interface CandidateKrsClass extends ActiveKrsClassItem {
  kuota: number;
  terisi: number;
}

export function evaluateKrsAddRules(params: {
  candidate: CandidateKrsClass;
  activeItems: ActiveKrsClassItem[];
  maxSks: number;
}): void {
  const { candidate, activeItems, maxSks } = params;

  if (candidate.terisi >= candidate.kuota) {
    throw new AppError(
      'QUOTA_EXCEEDED',
      `Kuota kelas ${candidate.nmMk} (${candidate.kdMk}) sudah penuh (${candidate.terisi}/${candidate.kuota}).`,
      409,
      { idKelas: candidate.idKelas, kuota: candidate.kuota, terisi: candidate.terisi }
    );
  }

  const sameCourse = activeItems.find((item) => item.kdMk === candidate.kdMk);
  if (sameCourse) {
    throw new AppError(
      'DUPLICATE_COURSE',
      `Mata kuliah ${candidate.nmMk} (${candidate.kdMk}) sudah diambil di kelas #${sameCourse.idKelas}.`,
      409,
      { kdMk: candidate.kdMk, existingClassId: sameCourse.idKelas }
    );
  }

  const conflict = activeItems.find((item) =>
    isScheduleOverlapping(candidate, item)
  );
  if (conflict) {
    const timeLabel = `${conflict.hari} ${formatShortTime(conflict.jamMul)}-${formatShortTime(conflict.jamSel)}`;
    throw new AppError(
      'SCHEDULE_CONFLICT',
      `Jadwal bentrok dengan ${conflict.nmMk} (${timeLabel}).`,
      409,
      { conflictingClassId: conflict.idKelas }
    );
  }

  const currentSks = activeItems.reduce((sum, item) => sum + item.sks, 0);
  const nextTotalSks = currentSks + candidate.sks;
  if (nextTotalSks > maxSks) {
    throw new AppError(
      'SKS_LIMIT_EXCEEDED',
      `Total SKS (${nextTotalSks}) melebihi batas maksimal Anda (${maxSks} SKS).`,
      422,
      { currentSks, addedSks: candidate.sks, nextTotalSks, maxSks }
    );
  }
}
