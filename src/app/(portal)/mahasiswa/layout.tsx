import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { PortalShell } from '@/components/layout/PortalShell';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { getSession } from '@/lib/auth/session';

export default async function MahasiswaLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'mahasiswa') redirect(getRedirectPathByRole(session.role));

  return <PortalShell session={session}>{children}</PortalShell>;
}
