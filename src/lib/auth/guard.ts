import { AppError } from '@/lib/api-response';
import { getSession, type Role, type SessionPayload } from './session';

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new AppError(
      'UNAUTHORIZED',
      'Sesi login tidak ditemukan atau sudah berakhir.',
      401
    );
  }
  return session;
}

export async function requireRole(allowed: Role[]): Promise<SessionPayload> {
  const session = await requireSession();
  if (!allowed.includes(session.role)) {
    throw new AppError(
      'FORBIDDEN',
      'Anda tidak memiliki hak akses untuk melakukan aksi ini.',
      403
    );
  }
  return session;
}
