'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navItems = NAV_BY_ROLE[session.role];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b bg-card print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="font-semibold tracking-tight">Sistem KRS Kampus</span>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Menu portal">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{session.nama}</span>
              <Badge variant="secondary" className="uppercase">
                {session.role}
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
