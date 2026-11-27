import { redirect } from 'next/navigation';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { getSession } from '@/lib/auth/session';

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  redirect(getRedirectPathByRole(session.role));
}
