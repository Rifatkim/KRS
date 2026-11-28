'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

type LoginRoleTab = 'mahasiswa' | 'dosen' | 'admin';

const ROLE_META: Record<
  LoginRoleTab,
  {
    tabLabel: string;
    idLabel: string;
    placeholder: string;
    submitLabel: string;
    demoId: string;
    demoPw: string;
    demoHint: string;
  }
> = {
  mahasiswa: {
    tabLabel: 'Mahasiswa',
    idLabel: 'NPM / NIM',
    placeholder: 'Contoh: 50424933',
    submitLabel: 'Masuk sebagai Mahasiswa',
    demoId: '50424933',
    demoPw: 'mhs123',
    demoHint: 'Demo Mahasiswa: 50424933 / mhs123',
  },
  dosen: {
    tabLabel: 'Dosen Wali',
    idLabel: 'NIDN / ID Dosen',
    placeholder: 'Contoh: 0312088901',
    submitLabel: 'Masuk sebagai Dosen Wali',
    demoId: '0312088901',
    demoPw: 'dosen123',
    demoHint: 'Demo Dosen: 0312088901 / dosen123',
  },
  admin: {
    tabLabel: 'Admin',
    idLabel: 'ID Staff / Username',
    placeholder: 'Contoh: ADM001',
    submitLabel: 'Masuk sebagai Admin',
    demoId: 'ADM001',
    demoPw: 'admin123',
    demoHint: 'Demo Admin: ADM001 / admin123',
  },
};

export function LoginForm({
  initialRole = 'mahasiswa',
}: {
  initialRole?: LoginRoleTab;
}) {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<LoginRoleTab>(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const meta = ROLE_META[roleTab];

  function handleTabChange(nextRole: LoginRoleTab) {
    setRoleTab(nextRole);
    setErrorMessage(null);
  }

  function fillDemo() {
    setIdentifier(meta.demoId);
    setPassword(meta.demoPw);
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(
          data?.error?.message ?? 'Login gagal. Periksa NPM / ID dan kata sandi Anda.'
        );
        return;
      }

      router.push(data.redirectTo ?? '/');
      router.refresh();
    } catch {
      setErrorMessage('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl bg-[#F5F4F0] p-6 sm:p-7 border border-zinc-200/80">
      <div className="grid grid-cols-3 border-b border-zinc-300 mb-5 text-xs font-medium">
        {(['mahasiswa', 'dosen', 'admin'] as const).map((key) => {
          const active = roleTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={cn(
                'pb-2.5 text-center border-b-2 transition-colors',
                active
                  ? 'border-[#8C1515] text-[#8C1515] font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900'
              )}
            >
              {ROLE_META[key].tabLabel}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {errorMessage && (
          <Alert variant="destructive" className="bg-white">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="identifier" className="text-xs font-bold text-zinc-800">
            {meta.idLabel}
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            placeholder={meta.placeholder}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            required
            className="input-field h-10 rounded-md bg-white border border-zinc-300 px-3 text-sm font-mono text-zinc-900"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-xs font-bold text-zinc-800">
            Kata Sandi
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="input-field h-10 w-full rounded-md bg-white border border-zinc-300 pl-3 pr-10 text-sm text-zinc-900"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-800"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-press mt-1 h-10 w-full rounded-md bg-[#8C1515] text-sm font-semibold text-white hover:bg-[#721111] disabled:opacity-60"
        >
          {loading ? 'Memproses...' : meta.submitLabel}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
        <span className="font-mono">{meta.demoHint}</span>
        <button
          type="button"
          onClick={fillDemo}
          className="font-semibold text-[#8C1515] hover:underline"
        >
          Isi Demo
        </button>
      </div>
    </div>
  );
}
