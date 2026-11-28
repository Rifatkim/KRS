'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { BrandWordmark } from '@/components/layout/BrandMark';
import type { SessionPayload } from '@/lib/auth/session';
import { cn } from '@/lib/utils';

interface NavLinkItem {
  href: string;
  label: string;
}

const NAV_BY_ROLE: Record<SessionPayload['role'], NavLinkItem[]> = {
  admin: [
    { href: '/admin', label: 'Ringkasan' },
    { href: '/admin/master', label: 'Data Master' },
    { href: '/admin/kelas', label: 'Kelas & Jadwal' },
    { href: '/admin/laporan', label: 'Laporan' },
  ],
  dosen: [
    { href: '/dosen', label: 'Validasi KRS' },
    { href: '/dosen/laporan', label: 'Laporan Bimbingan' },
  ],
  mahasiswa: [
    { href: '/mahasiswa', label: 'Isi KRS' },
    { href: '/mahasiswa/jadwal', label: 'Jadwal Kuliah' },
    { href: '/mahasiswa/cetak-krs', label: 'Cetak KRS' },
  ],
};

const ROLE_LABEL: Record<SessionPayload['role'], string> = {
  admin: 'Admin Akademik',
  dosen: 'Dosen Wali',
  mahasiswa: 'Mahasiswa',
};

export function PortalShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setPopoverOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setPopoverOpen(false);
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navItems = NAV_BY_ROLE[session.role];
  const initial = session.nama.trim().charAt(0).toUpperCase() || 'U';
  const isDosen = session.role === 'dosen';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-xs print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-5">
            <Link href={navItems[0]?.href ?? '/'} className="focus:outline-none">
              <BrandWordmark />
            </Link>
            <nav className="flex flex-wrap items-center gap-4 text-xs sm:text-sm" aria-label="Menu portal">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'border-b-2 py-1.5 font-medium transition-colors',
                      active
                        ? isDosen
                          ? 'border-[#147D6F] text-[#147D6F] font-semibold'
                          : 'border-[#8C1515] text-[#8C1515] font-semibold'
                        : 'border-transparent text-zinc-600 hover:text-zinc-900'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-haspopup="true"
              aria-expanded={popoverOpen}
              className="btn-press flex items-center gap-2 rounded-full border border-zinc-300 bg-white py-0.5 pl-1 pr-2.5 hover:bg-zinc-50"
            >
              <span
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white',
                  isDosen ? 'bg-[#147D6F]' : 'bg-[#8C1515]'
                )}
              >
                {initial}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-zinc-800 max-w-36 truncate">
                {session.nama}
              </span>
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                {session.role}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
            </button>

            {popoverOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-zinc-200 bg-white shadow-xl z-50 overflow-hidden origin-top-right animate-pop-in">
                <div className="bg-[#F7F7F7] border-b border-zinc-200 p-4 flex items-center gap-3">
                  <div
                    className={cn(
                      'h-11 w-11 shrink-0 rounded-full text-white font-bold text-base flex items-center justify-center',
                      isDosen ? 'bg-[#147D6F]' : 'bg-[#8C1515]'
                    )}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-900 truncate">{session.nama}</p>
                    <p className="text-xs font-mono text-zinc-600 truncate">
                      {session.nim ? `NPM: ${session.nim}` : `ID: ${session.username}`}
                    </p>
                    <span
                      className={cn(
                        'mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase',
                        isDosen
                          ? 'bg-[#147D6F]/10 text-[#147D6F]'
                          : 'bg-[#8C1515]/10 text-[#8C1515]'
                      )}
                    >
                      {ROLE_LABEL[session.role]}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 grid grid-cols-2 gap-2.5 text-xs border-b border-zinc-200">
                  <div>
                    <p className="text-[11px] text-zinc-500">Username Login</p>
                    <p className="font-mono font-semibold text-zinc-900">{session.username}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Status Sesi</p>
                    <p className="font-semibold text-[#147D6F]">Aktif</p>
                  </div>
                </div>

                <div className="p-3 flex justify-end bg-white">
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="btn-press inline-flex items-center gap-1.5 rounded-md bg-[#8C1515]/10 px-3 py-1.5 text-xs font-semibold text-[#8C1515] hover:bg-[#8C1515] hover:text-white disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {loggingOut ? 'Keluar...' : 'Keluar'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
