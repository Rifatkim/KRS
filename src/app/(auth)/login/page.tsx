import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { getSession } from '@/lib/auth/session';

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(getRedirectPathByRole(session.role));
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/30 p-4">
      <LoginForm />
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Demo seed — Mahasiswa: 50424933 / mhs123 · Dosen: 0312088901 / dosen123 · Admin: ADM001 / admin123
      </p>
    </main>
  );
}
