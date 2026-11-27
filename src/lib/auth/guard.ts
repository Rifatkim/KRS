import { redirect } from 'next/navigation';
import { AppError } from '@/lib/api-response';
import { getRedirectPathByRole } from './login-service';
import { getSession, type Role, type SessionPayload } from './session';

export function resolvePortalRedirect(
  session: SessionPayload | null,
  requiredRole: Role
): string | null {
  if (!session) return '/login';
  if (session.role !== requiredRole) return getRedirectPathByRole(session.role);
  if (requiredRole === 'mahasiswa' && !session.nim) return '/login';
  if (requiredRole === 'dosen' && !session.idDosen) return '/login';
  return null;
}

export async function requirePortalRole(requiredRole: Role): Promise<SessionPayload> {
  const session = await getSession();
  const redirectTarget = resolvePortalRedirect(session, requiredRole);
  if (redirectTarget) {
    redirect(redirectTarget);
  }
  return session!;
}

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
