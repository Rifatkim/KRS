import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';
import { BrandEmblem } from '@/components/layout/BrandMark';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { getSession } from '@/lib/auth/session';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect(getRedirectPathByRole(session.role));
  }

  const sp = await searchParams;
  const initialRole =
    sp.role === 'dosen' || sp.role === 'admin' ? sp.role : 'mahasiswa';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <div className="bg-[#8C1515] text-white px-4 sm:px-6 py-2">
        <div className="mx-auto max-w-4xl flex items-center justify-between text-xs">
          <span className="font-serif-brand text-sm tracking-wide">
            Sistem Kartu Rencana Studi Kampus
          </span>
          <span className="font-mono text-white/85">Periode 2026/2027G</span>
        </div>
      </div>

      <main className="flex-1 px-4 sm:px-6 py-10">
        <div className="mx-auto max-w-4xl flex flex-col gap-7">
          <div className="flex items-center gap-3">
            <BrandEmblem className="h-9 w-9 shrink-0" />
            <div className="flex items-baseline gap-2.5">
              <span className="font-serif-brand text-3xl font-bold tracking-tight text-[#8C1515]">
                Kampus
              </span>
              <span className="text-zinc-300 font-light text-2xl">|</span>
              <span className="text-2xl font-normal text-zinc-800">Login</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6">
              <LoginForm initialRole={initialRole} />
            </div>

            <div className="md:col-span-6 pt-1 flex flex-col gap-4 text-xs text-zinc-700 leading-relaxed">
              <p>
                <strong className="text-zinc-900">Informasi Keamanan Penting:</strong>{' '}
                Masuk dengan sesi ini memberikan akses ke portal KRS sesuai peran akun Anda
                pada peramban ini. Pastikan Anda menekan <em>Keluar</em> setelah selesai
                menggunakan perangkat bersama.
              </p>
              <div className="flex flex-col gap-2.5 pt-1 text-zinc-800">
                <div className="inline-flex items-center gap-2 font-bold uppercase tracking-wide">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#8C1515] text-white shrink-0">
                    <ChevronRight className="h-2.5 w-2.5" />
                  </span>
                  Mahasiswa: Gunakan NPM &amp; Kata Sandi
                </div>
                <div className="inline-flex items-center gap-2 font-bold uppercase tracking-wide">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#8C1515] text-white shrink-0">
                    <ChevronRight className="h-2.5 w-2.5" />
                  </span>
                  Dosen &amp; Staff: Gunakan NIDN / ID Staff
                </div>
              </div>
              <p className="text-zinc-600">
                Akun dikelola terpusat oleh Admin Akademik. Hubungi BAAK apabila Anda
                memerlukan reset kata sandi.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-[#8C1515] text-white px-4 sm:px-6 py-6 mt-auto">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="font-serif-brand leading-tight">
            <span className="text-base font-bold">Kampus</span>{' '}
            <span className="text-white/85">· Portal Akademik KRS</span>
          </div>
          <p className="text-white/80">
            &copy; 2026 Sistem KRS Kampus · Kelompok 3.
          </p>
        </div>
      </footer>
    </div>
  );
}
