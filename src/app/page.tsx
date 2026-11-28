import Link from 'next/link';
import { ArrowRight, CalendarDays, Check, Clock, ShieldCheck } from 'lucide-react';
import { HeroVideoBackground } from '@/components/landing/HeroVideoBackground';
import { BrandEmblem } from '@/components/layout/BrandMark';
import { ACTIVE_PERIODE } from '@/config/sks-rules';
import { getRedirectPathByRole } from '@/lib/auth/login-service';
import { getSession } from '@/lib/auth/session';

export default async function HomePage() {
  const session = await getSession();
  const portalHref = session ? getRedirectPathByRole(session.role) : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900">
      {/* Sticky Crimson Header */}
      <header className="sticky top-0 z-30 h-16 bg-[#8C1515] border-b border-white/10 px-4 sm:px-6 text-white">
        <div className="mx-auto max-w-5xl h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandEmblem className="h-8 w-8 shrink-0" />
            <div className="flex items-center gap-2">
              <span className="font-serif-brand text-xl font-bold tracking-tight text-white">
                Kampus
              </span>
              <span className="text-white/40 font-light">|</span>
              <span className="text-sm font-medium text-white/95">KRS</span>
              <span className="hidden sm:inline-block ml-1 rounded border border-white/60 px-1.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase text-white font-mono">
                {ACTIVE_PERIODE}
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-5 text-xs font-semibold">
            <a href="#sec-peran" className="hidden sm:inline text-white/90 hover:text-white transition-colors">
              Portal Peran
            </a>
            <a href="#sec-keunggulan" className="hidden sm:inline text-white/90 hover:text-white transition-colors">
              Keunggulan
            </a>
            <Link
              href={portalHref}
              className="btn-press rounded-md border border-white/85 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white hover:text-[#8C1515]"
            >
              {session ? 'Buka Portal' : 'Login'}
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Band 1: Full-Width Crimson Hero + YouTube Background (00:50–01:00) */}
        <section className="relative overflow-hidden bg-[#8C1515] px-4 sm:px-6 py-16 lg:py-22 text-white">
          <HeroVideoBackground />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#8C1515]/82 via-[#9B1717]/78 to-[#A81A1A]/85"
          />
          <div className="relative z-10 mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/90 font-mono">
                Portal Akademik Kampus · Periode {ACTIVE_PERIODE}
              </p>
              <h1 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15]">
                Rencanakan studimu dengan lebih tenang.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
                Sistem Kartu Rencana Studi terpadu dengan kalender mingguan visual, validasi
                bentrok otomatis, dan persetujuan Dosen Wali secara langsung.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={portalHref}
                  className="btn-press inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#8C1515] hover:bg-[#F5F4F0]"
                >
                  {session ? 'Masuk ke Portal Saya' : 'Mulai Pengisian KRS'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#sec-peran"
                  className="btn-press inline-flex items-center rounded-md border border-white/60 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/10"
                >
                  Pilih Peran Akun
                </a>
              </div>
            </div>

            {/* Visual Workspace Preview Card (non-polos editorial graphic) */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-white/20 bg-white/95 p-5 text-zinc-900 shadow-2xl">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Pratinjau Jadwal Semester
                    </p>
                    <p className="text-sm font-bold text-zinc-900">Informatika · Smt 5</p>
                  </div>
                  <span className="rounded-md bg-[#147D6F]/15 px-2.5 py-1 text-[11px] font-bold font-mono text-[#147D6F] tabular-nums">
                    16 / 24 SKS
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-5 gap-1.5 text-[10px] font-mono">
                  <div className="rounded bg-[#147D6F] p-2 text-white">
                    <div className="font-bold">Sen</div>
                    <div className="mt-1 opacity-90">AK045329</div>
                    <div className="opacity-75">08:00</div>
                  </div>
                  <div className="rounded bg-[#1B5E52] p-2 text-white">
                    <div className="font-bold">Sel</div>
                    <div className="mt-1 opacity-90">AK045216</div>
                    <div className="opacity-75">08:00</div>
                  </div>
                  <div className="rounded bg-[#2B8A7E] p-2 text-white">
                    <div className="font-bold">Rab</div>
                    <div className="mt-1 opacity-90">AK045218</div>
                    <div className="opacity-75">10:00</div>
                  </div>
                  <div className="rounded bg-[#0F4C42] p-2 text-white">
                    <div className="font-bold">Kam</div>
                    <div className="mt-1 opacity-90">AK045305</div>
                    <div className="opacity-75">13:00</div>
                  </div>
                  <div className="rounded bg-[#8C1515] p-2 text-white">
                    <div className="font-bold">Jum</div>
                    <div className="mt-1 opacity-90">AK045308</div>
                    <div className="opacity-75">08:00</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-lg bg-[#F5F4F0] px-3 py-2 text-xs">
                  <span className="text-zinc-600">Validasi Otomatis</span>
                  <span className="font-semibold text-[#147D6F]">Bebas Bentrok &amp; Kuota Aman</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Off-White "Portal Pengguna" */}
        <section id="sec-peran" className="bg-[#F7F7F7] px-4 sm:px-6 py-16 lg:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl font-bold tracking-tight text-zinc-900 mb-10">
              Portal Pengguna
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Link
                href="/login?role=mahasiswa"
                className="btn-press group text-left rounded-xl bg-white p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.09)] hover:-translate-y-0.5 transition-all border border-zinc-200/70 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Mahasiswa</h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">
                    Susun jadwal kuliah secara visual, pantau sisa kuota kelas secara langsung,
                    deteksi bentrok otomatis, dan cetak Kartu KRS resmi.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C1515] group-hover:gap-2 transition-all">
                  Login Mahasiswa
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/login?role=dosen"
                className="btn-press group text-left rounded-xl bg-white p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.09)] hover:-translate-y-0.5 transition-all border border-zinc-200/70 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Dosen Wali</h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">
                    Tinjau antrean KRS mahasiswa bimbingan, periksa kesesuaian beban SKS terhadap
                    IPS, dan berikan persetujuan atau revisi satu klik.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#147D6F] group-hover:gap-2 transition-all">
                  Login Dosen Wali
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/login?role=admin"
                className="btn-press group text-left rounded-xl bg-white p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.09)] hover:-translate-y-0.5 transition-all border border-zinc-200/70 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Admin Akademik</h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">
                    Kelola data master mahasiswa, dosen, mata kuliah, buka kelas paralel beserta
                    kuota, serta ekspor laporan akademik terpusat.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 group-hover:gap-2 transition-all">
                  Login Admin
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* Band 3: Dark Charcoal "Keunggulan Sistem" */}
        <section id="sec-keunggulan" className="bg-[#1A1A1A] px-4 sm:px-6 py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl font-bold tracking-tight text-white mb-12">
              Keunggulan Sistem
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              <div className="rounded-xl bg-white p-6 flex flex-col">
                <h3 className="text-base font-bold text-[#8C1515] leading-snug">
                  Transaksi Anti-Bentrok
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  Penguncian tingkat baris PostgreSQL menjaga kuota kelas selalu akurat tanpa
                  kelebihan peserta.
                </p>
              </div>
              <div className="rounded-xl bg-white p-6 flex flex-col">
                <h3 className="text-base font-bold text-[#8C1515] leading-snug">
                  Kalkulasi SKS Otomatis
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  Batas maksimal 15 hingga 24 SKS dihitung langsung berdasarkan IPS semester terakhir
                  mahasiswa.
                </p>
              </div>
              <div className="rounded-xl bg-white p-6 flex flex-col">
                <h3 className="text-base font-bold text-[#8C1515] leading-snug">
                  Jadwal Visual Interaktif
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  Kalender mingguan langsung menampilkan blok kelas dan mendeteksi tumpang tindih
                  jam kuliah.
                </p>
              </div>
              <div className="rounded-xl bg-white p-6 flex flex-col">
                <h3 className="text-base font-bold text-[#8C1515] leading-snug">
                  Kartu KRS Siap Cetak
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  Cetak Kartu Rencana Studi resmi format A4 beserta kolom tanda tangan langsung dari
                  browser.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Band 4: Split 2-Column Requirements & SKS Rules */}
        <section className="grid grid-cols-1 md:grid-cols-2 border-b border-zinc-200/70">
          <div className="bg-[#F7F7F7] px-6 py-16 lg:px-14">
            <div className="max-w-md md:ml-auto">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 mb-6">
                Ketentuan Pengisian
              </h2>
              <ul className="flex flex-col gap-5 text-xs leading-relaxed text-zinc-700">
                <li className="flex items-start gap-3">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#8C1515]" />
                  <span>
                    Pengisian KRS dilakukan selama <strong>periode aktif ({ACTIVE_PERIODE})</strong>{' '}
                    menggunakan akun kampus yang dikelola Admin BAAK.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#8C1515]" />
                  <span>
                    KRS berstatus <strong>Diajukan</strong> atau <strong>Disetujui</strong> otomatis
                    terkunci hingga disetujui atau dikembalikan oleh Dosen Wali.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-white px-6 py-16 lg:px-14">
            <div className="max-w-md">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 mb-6">
                Aturan Batas SKS
              </h2>
              <ul className="flex flex-col gap-5 text-xs leading-relaxed text-zinc-700">
                <li className="flex items-start gap-3">
                  <CalendarDays className="h-4 w-4 shrink-0 mt-0.5 text-[#8C1515]" />
                  <span>
                    <strong>IPS &ge; 3.00</strong> mendapat <strong>24 SKS</strong> ·{' '}
                    <strong>2.50–2.99</strong> sebanyak <strong>21 SKS</strong> ·{' '}
                    <strong>2.00–2.49</strong> sebanyak <strong>18 SKS</strong> ·{' '}
                    <strong>&lt; 2.00</strong> sebanyak <strong>15 SKS</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-4 w-4 shrink-0 mt-0.5 text-[#8C1515]" />
                  <span>
                    Mahasiswa baru (<strong>Semester 1</strong>) otomatis mendapatkan alokasi standar{' '}
                    <strong>20 SKS</strong>.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Band 5: Status CTA + Help Card */}
        <section className="bg-white px-4 sm:px-6 py-20">
          <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-7 flex flex-col gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                Masa Pengisian KRS Dibuka.
              </h2>
              <p className="text-base font-bold text-zinc-800">
                Periode {ACTIVE_PERIODE} sedang berlangsung
              </p>
              <p className="text-xs leading-relaxed text-zinc-600 max-w-md">
                Silakan masuk ke portal sesuai peran akun Anda untuk menyusun jadwal kuliah,
                melakukan validasi perwalian, atau memantau kuota kelas.
              </p>
              <div className="pt-2">
                <Link
                  href={portalHref}
                  className="btn-press inline-flex h-10 items-center rounded-md bg-[#8C1515] px-5 text-xs font-semibold text-white hover:bg-[#721111]"
                >
                  {session ? 'Buka Portal KRS' : 'Masuk ke Portal KRS'}
                </Link>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="rounded-xl bg-white p-7 sm:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-zinc-200/80">
                <h3 className="text-xl font-bold text-zinc-900">Butuh Bantuan?</h3>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">
                  Hubungi Staf Admin Akademik / BAAK apabila Anda memerlukan pembuatan akun baru,
                  reset kata sandi, atau penyesuaian kuota kelas.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Band 6: Solid Crimson Footer */}
      <footer className="bg-[#8C1515] px-4 sm:px-6 py-10 text-white">
        <div className="mx-auto max-w-5xl flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-serif-brand text-xl font-bold text-white">Kampus</span>
              <span className="text-white/40">|</span>
              <span className="text-sm text-white/95">KRS</span>
              <span className="ml-1 rounded border border-white/60 px-1.5 py-0.5 text-[11px] font-semibold uppercase font-mono">
                {ACTIVE_PERIODE}
              </span>
            </div>
            <div className="flex flex-wrap gap-6 text-xs text-white/90">
              <a href="#sec-peran" className="underline underline-offset-4 hover:text-white">
                Portal Peran
              </a>
              <a href="#sec-keunggulan" className="underline underline-offset-4 hover:text-white">
                Keunggulan
              </a>
              <Link href={portalHref} className="underline underline-offset-4 hover:text-white">
                {session ? 'Buka Portal' : 'Login'}
              </Link>
            </div>
          </div>
          <p className="text-center text-xs text-white/85">
            &copy; 2026 Sistem KRS Kampus · Kelompok 3.
          </p>
        </div>
      </footer>
    </div>
  );
}
