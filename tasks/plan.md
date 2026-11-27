# Sistem KRS Kampus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun aplikasi web fullstack Sistem KRS Kampus berbasis Next.js App Router dan Neon Serverless PostgreSQL dengan tepat 7 tabel 3NF sesuai laporan M3 dan transaksi pengisian KRS atomik (`SELECT ... FOR UPDATE`).

**Architecture:** Aplikasi monolith Next.js App Router (TypeScript) dengan pemisahan layer yang modular: skema Drizzle ORM di atas `@neondatabase/serverless` `Pool` (WebSocket) agar transaksi interaktif `SELECT ... FOR UPDATE` berjalan dalam satu koneksi stateful, autentikasi cookie JWT (`jose` + `bcryptjs`) langsung di atas tabel `pengguna`, validasi input Zod di setiap Route Handler, serta antarmuka Tailwind CSS + `shadcn/ui` lengkap dengan mode cetak `@media print`.

**Tech Stack:** Next.js (App Router), TypeScript, Neon Serverless PostgreSQL (`@neondatabase/serverless` `Pool` + `drizzle-orm` + `drizzle-kit`), `bcryptjs`, `jose`, `zod`, Tailwind CSS, `shadcn/ui`, `lucide-react`, `sonner`, `vitest`.

**Spec:** [prd.md](file:///d:/KULIAH/Semester_5/SBD/WEB/prd.md) & [tech-stack.md](file:///d:/KULIAH/Semester_5/SBD/WEB/tech-stack.md) (merujuk [SBD_M3_Kelompok 3.pdf](file:///d:/KULIAH/Semester_5/SBD/WEB/SBD_M3_Kelompok%203.pdf))

---

## Global Constraints

- **Tepat 7 tabel database:** `pengguna`, `dosen`, `mahasiswa`, `mata_kuliah`, `kelas`, `krs`, `detail_krs` dalam `snake_case` huruf kecil; tidak ada tabel ke-8.
- **Konfigurasi non-tabel:** Aturan batas SKS per IPS dan periode aktif disimpan di `src/config/sks-rules.ts`.
- **Tipe & constraint PostgreSQL:** `nim` dan `kd_mk` bertipe `VARCHAR(10)`; PK integer memakai `INTEGER GENERATED ALWAYS AS IDENTITY`; `krs` memiliki `UNIQUE (nim, periode)`; setiap kolom FK wajib memiliki indeks.
- **Koneksi transaksi:** Mutasi KRS wajib memakai `@neondatabase/serverless` `Pool` (`drizzle-orm/neon-serverless`), bukan driver HTTP stateless, dengan `SET LOCAL statement_timeout = '5s'` dan kunci `ORDER BY id_kelas ASC FOR UPDATE`.
- **Kebijakan login & batas sistem:** Login memakai **NPM + Password** (Mahasiswa), **NIDN/ID + Password** (Dosen), dan **ID Staff + Password** (Admin) pada `pengguna.username`/`password`. Nilai/KHS, pembayaran UKT, dan presensi **tidak** termasuk.
- **Kontrak error API tunggal:** `{ error: { code: string, message: string, details?: unknown } }`.
- **Modularitas & keamanan:** Maksimal 500 baris per file kode; password di-hash `bcryptjs`; cookie `httpOnly` + `sameSite: 'lax'`; cek otorisasi dan anti-IDOR wajib dijalankan di sisi server pada setiap endpoint/RSC.

## Review Focus

1. **Race condition kursi terakhir (`terisi = kuota - 1`):** Dua request paralel ke kelas yang sama hanya boleh meloloskan tepat 1 mahasiswa (`terisi = kuota`), sedangkan request kedua wajib rollback dengan `409 QUOTA_EXCEEDED` tanpa nilai `terisi > kuota`.
2. **Re-aktivasi kelas yang dibatalkan (`detail_krs.status = 'batal'` → `'aktif'`):** Mengambil kembali kelas yang pernah dibatalkan pada `KRS` yang sama wajib memperbarui baris `(id_krs, id_kelas)` yang sudah ada (bukan error PK duplikat), menaikkan `kelas.terisi + 1`, dan menghitung ulang `krs.tot_sks`.
3. **Batas waktu persis vs bentrok jadwal:** Kelas `08:00–10:00` dan `10:00–12:00` di hari yang sama **tidak** dianggap bentrok; kelas yang overlap walau 1 menit wajib gagal `409 SCHEDULE_CONFLICT`; kelas berstatus `'batal'` tidak ikut dihitung bentrok maupun penghalang duplikasi `kd_mk` atau total SKS.
4. **Kunci status KRS & IDOR Dosen Wali:** Mahasiswa dilarang mengubah item saat `status` bernilai `'diajukan'` atau `'disetujui'` (`409 KRS_LOCKED`), tetapi dapat merevisi item saat `'ditolak'` (kembali ke `'draft'`); Dosen Wali hanya dapat memvalidasi KRS mahasiswa bimbingannya sendiri (`403 FORBIDDEN` untuk mahasiswa dosen lain).
5. **Penghapusan data master berelasi & keamanan error login:** Menghapus `dosen`/`mahasiswa`/`mata_kuliah`/`kelas` yang masih direferensikan wajib ditolak bersih (`409 CONFLICT`) tanpa error 500; kegagalan login selalu mengembalikan pesan generik `401 INVALID_CREDENTIALS`.

---

## File Map (Target Struktur Modular)

- Konfigurasi & DB: `src/config/sks-rules.ts`, `src/db/schema.ts`, `src/db/index.ts`, `src/db/seed.ts`, `drizzle.config.ts`, `.env.example`
- Auth & Keamanan: `src/lib/api-response.ts`, `src/lib/auth/password.ts`, `src/lib/auth/session.ts`, `src/lib/auth/rate-limit.ts`, `src/lib/auth/guard.ts`, `src/middleware.ts`
- Domain Services: `src/lib/admin/master-service.ts`, `src/lib/admin/kelas-service.ts`, `src/lib/krs/validators.ts`, `src/lib/krs/krs-transaction.ts`, `src/lib/dosen/validation-service.ts`, `src/lib/reports/report-queries.ts`
- Route Handlers: `src/app/api/auth/*`, `src/app/api/admin/*`, `src/app/api/krs/*`, `src/app/api/dosen/*`, `src/app/api/reports/*`
- Pages & Components: `src/app/(auth)/login/*`, `src/app/(portal)/admin/*`, `src/app/(portal)/mahasiswa/*`, `src/app/(portal)/dosen/*`, `src/components/*`

---

### Task 1: Inisialisasi Proyek Next.js, Konfigurasi Batas SKS, & Helper API

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `src/config/sks-rules.ts`
- Create: `src/lib/api-response.ts`
- Test: `tests/config/sks-rules.test.ts`

**Interfaces:**
- Produces (`src/config/sks-rules.ts`):
  - `export const ACTIVE_PERIODE: string`
  - `export interface SksRule { minIps: number; maxSks: number; label: string }`
  - `export function getMaxSksByIps(ips: number, smt?: number): number`
- Produces (`src/lib/api-response.ts`):
  - `export type ApiErrorCode = 'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'VALIDATION_ERROR' | 'QUOTA_EXCEEDED' | 'SCHEDULE_CONFLICT' | 'DUPLICATE_COURSE' | 'SKS_LIMIT_EXCEEDED' | 'KRS_LOCKED' | 'INVALID_CREDENTIALS' | 'RATE_LIMITED' | 'INTERNAL_ERROR'`
  - `export class AppError extends Error { constructor(public readonly code: ApiErrorCode, message: string, public readonly status: number, public readonly details?: unknown) }`
  - `export function ok<T>(data: T, status?: number): NextResponse`
  - `export function fail(code: ApiErrorCode, message: string, status: number, details?: unknown): NextResponse`
  - `export function handleApiError(err: unknown): NextResponse`

- [ ] **Step 1: Scaffold proyek Next.js (App Router, TypeScript, Tailwind CSS) & pasang dependensi inti**
  - Jalankan `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm` (pastikan `prd.md`, `tech-stack.md`, `tasks/`, dan PDF tetap aman atau pindahkan sementara jika diminta folder kosong), lalu inisialisasi `npx shadcn@latest init -y` dan install `button card input label select table badge dialog alert alert-dialog sonner separator skeleton`.
  - Install dependencies: `@neondatabase/serverless drizzle-orm bcryptjs jose zod lucide-react` dan devDependencies: `drizzle-kit @types/bcryptjs tsx vitest @vitejs/plugin-react ws @types/ws`.
  - Tambahkan script di `package.json`: `"test": "vitest run"`, `"typecheck": "tsc --noEmit"`, `"db:push": "drizzle-kit push"`, `"db:seed": "tsx src/db/seed.ts"`.

- [ ] **Step 2: Buat `.env.example` dan pastikan `.gitignore` mengabaikan `.env*`**
  - Isi `.env.example` sesuai Bagian 7 [tech-stack.md](file:///d:/KULIAH/Semester_5/SBD/WEB/tech-stack.md).

- [ ] **Step 3: Tulis failing test untuk konfigurasi SKS & format error API**

```typescript
// tests/config/sks-rules.test.ts
import { describe, it, expect } from 'vitest';
import { getMaxSksByIps } from '@/config/sks-rules';

describe('getMaxSksByIps', () => {
  it('returns 24 SKS for IPS >= 3.00', () => {
    expect(getMaxSksByIps(3.0)).toBe(24);
    expect(getMaxSksByIps(3.85)).toBe(24);
  });
  it('returns 21 SKS for 2.50 <= IPS < 3.00', () => {
    expect(getMaxSksByIps(2.5)).toBe(21);
    expect(getMaxSksByIps(2.99)).toBe(21);
  });
  it('returns 18 SKS for 2.00 <= IPS < 2.50', () => {
    expect(getMaxSksByIps(2.0)).toBe(18);
    expect(getMaxSksByIps(2.49)).toBe(18);
  });
  it('returns 15 SKS for IPS < 2.00, and 20 SKS for semester 1 with IPS 0', () => {
    expect(getMaxSksByIps(1.75)).toBe(15);
    expect(getMaxSksByIps(0, 1)).toBe(20);
  });
});
```

- [ ] **Step 4: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/config/sks-rules.test.ts`
  - Expected: FAIL (`Cannot find module '@/config/sks-rules'`).

- [ ] **Step 5: Implementasikan `src/config/sks-rules.ts` dan `src/lib/api-response.ts`**
  - Implementasikan aturan SKS sesuai tabel PRD Bagian 4.2 + kasus semester 1 (`smt === 1 && ips === 0` → 20 SKS), dan `AppError`/`ok`/`fail`/`handleApiError` sesuai kontrak `api-and-interface-design`.

- [ ] **Step 6: Verifikasi test, typecheck, dan commit**
  - Run: `npm test -- tests/config/sks-rules.test.ts && npm run typecheck`
  - Expected: PASS dan 0 error TypeScript.
  - Commit: `feat: initialize nextjs workspace with sks config and api helpers`

---

### Task 2: Skema 7 Tabel Drizzle, Neon Pool, & Script Seed Demo

**Files:**
- Create: `drizzle.config.ts`
- Create: `src/db/schema.ts`
- Create: `src/db/index.ts`
- Create: `src/db/seed.ts`
- Test: `tests/db/schema.test.ts`

**Interfaces:**
- Consumes: `process.env.DATABASE_URL`, `process.env.DATABASE_URL_UNPOOLED`
- Produces (`src/db/schema.ts`):
  - `pengguna`, `dosen`, `mahasiswa`, `mataKuliah`, `kelas`, `krs`, `detailKrs` (Drizzle `pgTable` definitions + inferred `$inferSelect` / `$inferInsert` types)
- Produces (`src/db/index.ts`):
  - `export const pool: Pool`
  - `export const db: NeonDatabase<typeof schema>`
- Produces (`src/db/seed.ts`):
  - `export async function seedDatabase(): Promise<{ adminUsername: string; dosenNidns: string[]; mahasiswaNims: string[] }>`

- [ ] **Step 1: Tulis failing test validasi struktur skema 7 tabel**

```typescript
// tests/db/schema.test.ts
import { describe, it, expect } from 'vitest';
import { getTableName } from 'drizzle-orm';
import * as schema from '@/db/schema';

describe('7-table M3 PostgreSQL schema', () => {
  it('defines exactly the 7 normalized tables in lowercase snake_case', () => {
    const tables = [
      schema.pengguna, schema.dosen, schema.mahasiswa,
      schema.mataKuliah, schema.kelas, schema.krs, schema.detailKrs,
    ].map(getTableName);
    expect(tables).toEqual([
      'pengguna', 'dosen', 'mahasiswa', 'mata_kuliah', 'kelas', 'krs', 'detail_krs',
    ]);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/db/schema.test.ts`
  - Expected: FAIL (`Cannot find module '@/db/schema'`).

- [ ] **Step 3: Implementasikan `src/db/schema.ts`, `drizzle.config.ts`, dan `src/db/index.ts`**
  - Terjemahkan DDL pada Bagian 3.3 [tech-stack.md](file:///d:/KULIAH/Semester_5/SBD/WEB/tech-stack.md) secara persis ke Drizzle `pg-core`:
    - `varchar(..., { length: 10 })` untuk `nim` dan `kd_mk`.
    - `integer().generatedAlwaysAsIdentity().primaryKey()` untuk `id_user`, `id_dosen`, `id_kelas`, `id_krs`.
    - `check(...)` constraints (`role`, `smt`, `ips`, `sks`, `hari`, `kuota > 0`, `terisi >= 0 AND terisi <= kuota`, `jam_sel > jam_mul`, `tot_sks >= 0`, `krs.status`, `detail_krs.status`).
    - `unique('krs_nim_periode_unique').on(t.nim, t.periode)` dan semua indeks FK (`mahasiswa_id_dosen_idx`, `kelas_kd_mk_idx`, `kelas_id_dosen_idx`, `detail_krs_id_kelas_idx`).
  - Di `src/db/index.ts`, gunakan `Pool` dari `@neondatabase/serverless` dan `drizzle(pool, { schema })` (dengan fallback `ws` bila `typeof WebSocket === 'undefined'`, serta `drizzle.config.ts` memakai `DATABASE_URL_UNPOOLED ?? DATABASE_URL`).

- [ ] **Step 4: Implementasikan `src/db/seed.ts` yang idempoten**
  - Buat data demo realistis dengan password ter-hash `bcryptjs`:
    - 1 Admin (`ADM001` / `admin123`), 2 Dosen Wali (`0312088901`, `0325049102` / `dosen123`), 3 Mahasiswa dengan variasi IPS (`50424933` IPS `3.65` → maks 24 SKS; `50424925` IPS `2.75` → maks 21 SKS; `50424726` IPS `1.90` → maks 15 SKS / `mhs123`), 6 Mata Kuliah, dan 7 Kelas (termasuk 1 kelas berkuota kecil `kuota: 1` untuk uji *race condition* dan 2 kelas dengan jadwal bentrok untuk uji validasi).

- [ ] **Step 5: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/db/schema.test.ts && npm run typecheck`
  - Expected: PASS. *(Catatan: user mengisi `.env.local` dari dashboard Neon lalu menjalankan `npm run db:push && npm run db:seed` sebelum pengujian integrasi DB).*
  - Commit: `feat: add 7-table drizzle schema, neon pool, and idempotent seed`

### Checkpoint: Foundation
- [ ] `npm test` dan `npm run typecheck` lulus 100%.
- [ ] Skema Neon berhasil di-push dan di-seed (`npx drizzle-kit push && npm run db:seed`).

---

### Task 3: Utilitas Autentikasi, Sesi Cookie JWT, & Guard RBAC

**Files:**
- Create: `src/lib/auth/password.ts`
- Create: `src/lib/auth/session.ts`
- Create: `src/lib/auth/rate-limit.ts`
- Create: `src/lib/auth/guard.ts`
- Test: `tests/lib/auth.test.ts`

**Interfaces:**
- Consumes: `process.env.AUTH_SECRET`, `AppError` (`src/lib/api-response.ts`), `db` (`src/db/index.ts`)
- Produces (`src/lib/auth/password.ts`):
  - `export function hashPassword(plain: string): Promise<string>`
  - `export function verifyPassword(plain: string, hash: string): Promise<boolean>`
- Produces (`src/lib/auth/session.ts`):
  - `export type Role = 'admin' | 'dosen' | 'mahasiswa'`
  - `export interface SessionPayload { idUser: number; username: string; nama: string; role: Role; nim?: string; idDosen?: number }`
  - `export const SESSION_COOKIE_NAME = 'krs_session'`
  - `export function signSessionToken(payload: SessionPayload): Promise<string>`
  - `export function verifySessionToken(token: string): Promise<SessionPayload | null>`
  - `export function setSessionCookie(token: string): Promise<void>`
  - `export function clearSessionCookie(): Promise<void>`
  - `export function getSession(): Promise<SessionPayload | null>`
- Produces (`src/lib/auth/rate-limit.ts`):
  - `export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number }`
  - `export function resetLoginRateLimit(key: string): void`
- Produces (`src/lib/auth/guard.ts`):
  - `export function requireSession(): Promise<SessionPayload>`
  - `export function requireRole(allowed: Role[]): Promise<SessionPayload>`

- [ ] **Step 1: Tulis failing test untuk password hashing, JWT round-trip, & rate limiter**

```typescript
// tests/lib/auth.test.ts
import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { signSessionToken, verifySessionToken } from '@/lib/auth/session';
import { checkLoginRateLimit, resetLoginRateLimit } from '@/lib/auth/rate-limit';

describe('auth utilities', () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = 'test-secret-key-minimum-32-chars-long';
  });

  it('hashes and verifies password securely', async () => {
    const hash = await hashPassword('rahasia123');
    expect(hash).not.toBe('rahasia123');
    expect(await verifyPassword('rahasia123', hash)).toBe(true);
    expect(await verifyPassword('salah', hash)).toBe(false);
  });

  it('signs and verifies JWT session payload', async () => {
    const token = await signSessionToken({
      idUser: 1, username: '50424933', nama: 'Rifat', role: 'mahasiswa', nim: '50424933',
    });
    const parsed = await verifySessionToken(token);
    expect(parsed?.role).toBe('mahasiswa');
    expect(parsed?.nim).toBe('50424933');
  });

  it('blocks after 10 attempts within window', () => {
    const key = '127.0.0.1:50424933';
    resetLoginRateLimit(key);
    for (let i = 0; i < 10; i++) expect(checkLoginRateLimit(key).allowed).toBe(true);
    expect(checkLoginRateLimit(key).allowed).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/auth.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `password.ts`, `session.ts`, `rate-limit.ts`, dan `guard.ts`**
  - `bcryptjs` dengan cost 10–12; `jose` (`SignJWT` & `jwtVerify`, masa berlaku `8h`); cookie `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`.
  - `requireSession()` melempar `AppError('UNAUTHORIZED', ..., 401)` jika tidak ada sesi valid; `requireRole(allowed)` melempar `AppError('FORBIDDEN', ..., 403)` jika role tidak sesuai.

- [ ] **Step 4: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/auth.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: add auth crypto, jwt session cookies, rate limiter, and rbac guards`

---

### Task 4: API Auth, Middleware Proteksi Rute, & Halaman Login Kampus

**Files:**
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `src/app/api/auth/me/route.ts`
- Create: `src/middleware.ts`
- Create: `src/app/page.tsx`
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/components/auth/LoginForm.tsx`
- Create: `src/components/layout/PortalShell.tsx`
- Test: `tests/api/auth-login.test.ts`

**Interfaces:**
- Consumes: `db`, `pengguna`, `dosen`, `mahasiswa`, `verifyPassword`, `signSessionToken`, `setSessionCookie`, `clearSessionCookie`, `checkLoginRateLimit`, `resetLoginRateLimit`, `ok`, `fail`, `handleApiError`
- Produces:
  - `POST /api/auth/login` menerima `{ identifier: string, password: string }` → 200 `{ user: SessionPayload, redirectTo: string }` atau 401 `INVALID_CREDENTIALS` / 429 `RATE_LIMITED` / 422 `VALIDATION_ERROR`
  - `POST /api/auth/logout` → 200 `{ loggedOut: true }`
  - `GET /api/auth/me` → 200 `{ user: SessionPayload }` atau 401

- [ ] **Step 1: Tulis failing test untuk skema & perilaku error generik handler login**
  - Uji validasi Zod (`identifier` kosong → 422 `VALIDATION_ERROR`), dan pastikan handler login (dengan mock DB/query helper) mengembalikan `401 INVALID_CREDENTIALS` baik saat username tidak ditemukan maupun password salah, serta tidak pernah menyertakan field `password` di JSON response.

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/api/auth-login.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, dan `src/middleware.ts`**
  - Pada login sukses: jika `role === 'mahasiswa'`, ambil `nim` dari tabel `mahasiswa` (`id_user`); jika `role === 'dosen'`, ambil `id_dosen` dari `dosen` (`id_user`), simpan ke `SessionPayload`.
  - `middleware.ts`: verifikasi JWT cookie pada `/admin/:path*`, `/dosen/:path*`, `/mahasiswa/:path*` dan redirect ke `/login` jika kosong/invalid atau ke dashboard sesuai role jika mengakses portal role lain.

- [ ] **Step 4: Bangun UI `/login`, root redirect (`src/app/page.tsx`), dan `PortalShell.tsx`**
  - Gunakan `shadcn/ui` (`Card`, `FieldGroup`, `Field`, `Input`, `Button`, `Alert`) dengan label **`NPM / ID Dosen / ID Staff`** dan **`Kata Sandi`**.
  - Di `PortalShell.tsx`, tampilkan navigasi ringkas sesuai role, badge nama + role, dan tombol Logout.

- [ ] **Step 5: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/api/auth-login.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement campus login api, route middleware, and portal shell`

### Checkpoint: Auth & RBAC
- [ ] Login mahasiswa via NPM, dosen via NIDN, dan admin via ID Staff berhasil, cookie `httpOnly` aktif, dan lintas-role ditolak otomatis.

---

### Task 5: Modul Admin — Kelola Data Master (Proses 1.0)

**Files:**
- Create: `src/lib/admin/master-service.ts`
- Create: `src/app/api/admin/dosen/route.ts`
- Create: `src/app/api/admin/dosen/[id]/route.ts`
- Create: `src/app/api/admin/mahasiswa/route.ts`
- Create: `src/app/api/admin/mahasiswa/[nim]/route.ts`
- Create: `src/app/api/admin/mata-kuliah/route.ts`
- Create: `src/app/api/admin/mata-kuliah/[kd_mk]/route.ts`
- Create: `src/app/(portal)/admin/page.tsx`
- Create: `src/app/(portal)/admin/master/page.tsx`
- Create: `src/components/admin/MasterManager.tsx`
- Test: `tests/lib/master-service.test.ts`

**Interfaces:**
- Consumes: `db`, `pengguna`, `dosen`, `mahasiswa`, `mataKuliah`, `hashPassword`, `requireRole(['admin'])`, `AppError`
- Produces (`src/lib/admin/master-service.ts`):
  - `export function createDosenWithAccount(input: CreateDosenInput): Promise<DosenSummary>`
  - `export function createMahasiswaWithAccount(input: CreateMahasiswaInput): Promise<MahasiswaSummary>`
  - `export function updateMahasiswa(nim: string, input: UpdateMahasiswaInput): Promise<MahasiswaSummary>`
  - `export function deleteMasterRecord(entity: 'dosen' | 'mahasiswa' | 'mata_kuliah', id: string | number): Promise<void>`
  - `export function listMasterData(params: { page: number; pageSize: number; q?: string }): Promise<MasterOverview>`

- [ ] **Step 1: Tulis failing test untuk validasi input master & pemetaan error relasi FK**
  - Uji validasi Zod (`nim` > 10 char ditolak, `ips` di luar `0..4.00` ditolak, `sks` di luar `1..6` ditolak) dan fungsi pemeta error PostgreSQL `23503` (FK violation) / `23505` (unique violation) menjadi `AppError(..., 409)`.

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/master-service.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `master-service.ts` dan Route Handlers `/api/admin/*`**
  - Pembuatan `Dosen` dan `Mahasiswa` wajib membungkus `INSERT pengguna` + `INSERT dosen/mahasiswa` dalam satu transaksi `db.transaction(...)`, memastikan `pengguna.username` diisi `nidn` / `nim` dan `password` di-hash `bcryptjs`.
  - Seluruh endpoint daftar mendukung `?page=&pageSize=&q=`, dan **tidak pernah** mengembalikan kolom `pengguna.password`.

- [ ] **Step 4: Bangun `/admin` (ringkasan statistik) & `/admin/master` (`MasterManager.tsx`)**
  - UI tab (`Dosen`, `Mahasiswa`, `Mata Kuliah`) dengan `shadcn/ui` (`Tabs`, `Table`, `Dialog`, `Button`, `FieldGroup`, `AlertDialog` konfirmasi hapus).

- [ ] **Step 5: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/master-service.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement admin master data crud and atomic user provisioning`

---

### Task 6: Modul Admin — Kelola Kelas & Jadwal (Proses 2.0)

**Files:**
- Create: `src/lib/admin/kelas-service.ts`
- Create: `src/app/api/admin/kelas/route.ts`
- Create: `src/app/api/admin/kelas/[id]/route.ts`
- Create: `src/app/(portal)/admin/kelas/page.tsx`
- Create: `src/components/admin/KelasManager.tsx`
- Test: `tests/lib/kelas-service.test.ts`

**Interfaces:**
- Consumes: `db`, `kelas`, `mataKuliah`, `dosen`, `requireRole(['admin'])`, `hasTimeOverlap` (`src/lib/krs/validators.ts` atau shared time helper)
- Produces (`src/lib/admin/kelas-service.ts`):
  - `export function createKelas(input: CreateKelasInput): Promise<KelasRow>`
  - `export function updateKelas(idKelas: number, input: UpdateKelasInput): Promise<KelasRow>`
  - `export function deleteKelas(idKelas: number): Promise<void>`
  - `export function listKelas(params: { page: number; pageSize: number; q?: string }): Promise<PaginatedResult<KelasWithMeta>>`

- [ ] **Step 1: Tulis failing test untuk aturan waktu, kuota, dan bentrok ruang/dosen**
  - Uji: `jam_sel <= jam_mul` ditolak (`422`), `kuota < terisi` saat edit ditolak (`409`), bentrok ruang atau dosen pada `hari` sama dan jam overlap terdeteksi (`409 SCHEDULE_CONFLICT`), sedangkan jam berurutan (`10:00` setelah `08:00–10:00`) lolos.

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/kelas-service.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `kelas-service.ts`, Route Handlers `/api/admin/kelas`, dan UI `KelasManager.tsx`**
  - Pastikan kolom `terisi` hanya dibaca (tidak dapat dimanipulasi manual melewati form Admin), dan hapus kelas yang sudah punya `detail_krs` ditolak bersih (`409`).

- [ ] **Step 4: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/kelas-service.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement admin kelas and schedule management`

### Checkpoint: Modul Admin
- [ ] Admin dapat mengelola Dosen, Mahasiswa, Mata Kuliah, dan Kelas beserta validasi integritas FK dan jadwal.

---

### Task 7: Engine Transaksi KRS Atomik (`SELECT ... FOR UPDATE`) & API Mahasiswa

**Files:**
- Create: `src/lib/krs/validators.ts`
- Create: `src/lib/krs/krs-transaction.ts`
- Create: `src/app/api/krs/current/route.ts`
- Create: `src/app/api/krs/items/route.ts`
- Create: `src/app/api/krs/submit/route.ts`
- Test: `tests/lib/krs-validators.test.ts`
- Test: `tests/integration/krs-concurrency.test.ts`

**Interfaces:**
- Consumes: `pool`, `db`, `mahasiswa`, `mataKuliah`, `kelas`, `krs`, `detailKrs`, `getMaxSksByIps`, `ACTIVE_PERIODE`, `requireRole(['mahasiswa'])`, `AppError`
- Produces (`src/lib/krs/validators.ts`):
  - `export function isScheduleOverlapping(a: { hari: string; jamMul: string; jamSel: string }, b: { hari: string; jamMul: string; jamSel: string }): boolean`
  - `export function evaluateKrsAddRules(params: EvaluateAddParams): void` *(melempar `AppError` jika kuota penuh, `kd_mk` duplikat, bentrok jadwal, atau total SKS melebihi batas)*
- Produces (`src/lib/krs/krs-transaction.ts`):
  - `export function getStudentKrsSnapshot(nim: string, periode?: string): Promise<StudentKrsSnapshot>`
  - `export function mutateKrsItem(params: { nim: string; idKelas: number; action: 'add' | 'cancel'; periode?: string }): Promise<StudentKrsSnapshot>`
  - `export function submitStudentKrs(nim: string, periode?: string): Promise<StudentKrsSnapshot>`

- [ ] **Step 1: Tulis failing unit test (`krs-validators.test.ts`) mencakup semua Review Focus #2–#4**
  - Uji:
    1. `isScheduleOverlapping`: `08:00-10:00` vs `10:00-12:00` pada hari sama → `false`; `08:00-10:00` vs `09:30-11:00` → `true`; beda hari → `false`.
    2. `evaluateKrsAddRules`: kuota penuh → `QUOTA_EXCEEDED`; kelas aktif dengan `kd_mk` sama → `DUPLICATE_COURSE`; total SKS > batas IPS → `SKS_LIMIT_EXCEEDED`; item berstatus `'batal'` diabaikan dari cek duplikasi, bentrok, dan total SKS.

- [ ] **Step 2: Tulis integration test konkurensi (`krs-concurrency.test.ts`) mencakup Review Focus #1–#4**
  - Gunakan `Promise.all([mutateKrsItem(mhsA), mutateKrsItem(mhsB)])` pada kelas dengan `kuota = 1, terisi = 0`: tepat 1 fulfilled dan 1 rejected dengan `code === 'QUOTA_EXCEEDED'`, lalu verifikasi di DB bahwa `terisi === 1` dan jumlah `detail_krs` aktif `=== 1`.
  - Uji juga alur: `add` → `cancel` (`status = 'batal'`, `terisi` kembali turun, `tot_sks` turun) → `add` ulang kelas yang sama (berhasil re-aktivasi `'aktif'`) → `submit` (`'diajukan'`) → coba `mutateKrsItem` lagi harus ditolak `KRS_LOCKED`.
  - *(Test integrasi di-gate dengan `describe.skipIf(!process.env.DATABASE_URL)` agar unit test tetap jalan offline dan test DB otomatis berjalan saat `.env.local` tersedia).*

- [ ] **Step 3: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/krs-validators.test.ts`
  - Expected: FAIL.

- [ ] **Step 4: Implementasikan `validators.ts`, `krs-transaction.ts`, dan Route Handlers `/api/krs/*`**
  - Pastikan `mutateKrsItem` memakai `pool.connect()` (atau `db.transaction` di atas `drizzle-orm/neon-serverless`):
    1. `BEGIN` + `SET LOCAL statement_timeout = '5s'`.
    2. Kunci/ambil `krs` (`FOR UPDATE`), pastikan status `'draft'` atau `'ditolak'` (selain itu `throw AppError('KRS_LOCKED', ..., 409)`).
    3. Kunci baris `kelas` dengan `SELECT ... FROM kelas WHERE id_kelas = ANY($1) ORDER BY id_kelas ASC FOR UPDATE`.
    4. Pada `'add'`: evaluasi seluruh aturan (`evaluateKrsAddRules`), lalu `INSERT ... ON CONFLICT (id_krs, id_kelas) DO UPDATE SET status = 'aktif'` (hanya jika sebelumnya belum `'aktif'`) + `UPDATE kelas SET terisi = terisi + 1`.
    5. Pada `'cancel'`: pastikan baris `detail_krs` aktif ada → `UPDATE detail_krs SET status = 'batal'` + `UPDATE kelas SET terisi = GREATEST(terisi - 1, 0)`.
    6. Hitung ulang `tot_sks` dari `detail_krs` aktif (`JOIN kelas` + `mata_kuliah`), ubah status `'ditolak'` → `'draft'` bila direvisi, simpan `krs`, `COMMIT` (atau `ROLLBACK` di `catch`).

- [ ] **Step 5: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/krs-validators.test.ts tests/integration/krs-concurrency.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement atomic postgres krs transaction engine and api`

---

### Task 8: Portal Mahasiswa — Isi KRS, Jadwal Kuliah, & Cetak Kartu KRS (Output #2, #3, #7)

**Files:**
- Create: `src/app/(portal)/mahasiswa/page.tsx`
- Create: `src/components/mahasiswa/KrsWorkspace.tsx`
- Create: `src/app/(portal)/mahasiswa/jadwal/page.tsx`
- Create: `src/app/(portal)/mahasiswa/cetak-krs/page.tsx`
- Create: `src/components/mahasiswa/PrintKrsButton.tsx`
- Modify: `src/app/globals.css` *(tambahkan utility `@media print` yang menyembunyikan sidebar/navigasi saat cetak)*

**Interfaces:**
- Consumes: `requireRole(['mahasiswa'])`, `getStudentKrsSnapshot`, `POST /api/krs/items`, `POST /api/krs/submit`
- Produces:
  - Halaman `/mahasiswa`: ringkasan IPS, batas SKS, total SKS diambil, status KRS (`draft`/`diajukan`/`disetujui`/`ditolak`), daftar kelas ditawarkan lengkap dengan `kuota`, `terisi`, **sisa kuota** (**Output #7**), tombol Ambil/Batal + tombol Ajukan KRS, dan toast feedback `sonner` / banner error spesifik.
  - Halaman `/mahasiswa/jadwal`: jadwal kuliah mahasiswa terurut per hari (`Senin`–`Sabtu`) dan `jam_mul` (**Output #3**).
  - Halaman `/mahasiswa/cetak-krs`: Kartu KRS resmi (header kampus & periode, identitas mahasiswa & dosen wali, tabel mata kuliah aktif, total SKS, status validasi, kolom tanda tangan) + tombol cetak `window.print()` (**Output #2**).

- [ ] **Step 1: Bangun `KrsWorkspace.tsx` dan `/mahasiswa/page.tsx`**
  - Nonaktifkan tombol Ambil secara visual bila `sisaKuota === 0` atau status KRS `'diajukan'`/`'disetujui'` (namun tetap andalkan validasi server saat submit).
  - Gunakan `AlertDialog` konfirmasi sebelum **Ajukan KRS** karena setelah diajukan pilihan dikunci sampai divalidasi dosen wali.

- [ ] **Step 2: Bangun `/mahasiswa/jadwal/page.tsx`, `/mahasiswa/cetak-krs/page.tsx`, `PrintKrsButton.tsx`, dan aturan `@media print`**
  - Pastikan semua kelas CSS cetak memakai `.print:hidden` dan `@page { size: A4 portrait; margin: 12mm; }` sehingga hasil Ctrl+P / Save as PDF bersih tanpa sidebar atau tombol web.

- [ ] **Step 3: Verifikasi typecheck & build, lalu commit**
  - Run: `npm run typecheck && npm run build`
  - Expected: PASS tanpa error build atau TypeScript.
  - Commit: `feat: build mahasiswa krs workspace, schedule view, and printable krs card`

### Checkpoint: Alur Inti Mahasiswa
- [ ] Uji di Neon: 2 mahasiswa berebut kursi terakhir hanya meloloskan 1; jadwal bentrok & batas SKS terblokir; Jadwal & Kartu KRS tampil rapi dan siap cetak.

---

### Task 9: Portal & API Validasi KRS Dosen Wali (Proses 4.0)

**Files:**
- Create: `src/lib/dosen/validation-service.ts`
- Create: `src/app/api/dosen/krs/route.ts`
- Create: `src/app/api/dosen/krs/[id_krs]/validate/route.ts`
- Create: `src/app/(portal)/dosen/page.tsx`
- Create: `src/components/dosen/ValidationQueue.tsx`
- Test: `tests/lib/dosen-validation.test.ts`

**Interfaces:**
- Consumes: `db`, `krs`, `detailKrs`, `mahasiswa`, `kelas`, `mataKuliah`, `requireRole(['dosen'])`, `AppError`
- Produces (`src/lib/dosen/validation-service.ts`):
  - `export function listAdviseeKrs(idDosen: number, periode?: string): Promise<AdviseeKrsSummary[]>`
  - `export function validateAdviseeKrs(params: { idDosen: number; idKrs: number; decision: 'disetujui' | 'ditolak' }): Promise<{ idKrs: number; status: 'disetujui' | 'ditolak' }>`

- [ ] **Step 1: Tulis failing test untuk anti-IDOR & validasi transisi status oleh Dosen Wali**
  - Uji: dosen A mencoba memvalidasi KRS mahasiswa bimbingan dosen B → melempar `AppError('FORBIDDEN', ..., 403)`; mencoba memvalidasi KRS yang statusnya masih `'draft'` atau sudah `'disetujui'` → melempar `AppError('CONFLICT', ..., 409)`; hanya status `'diajukan'` yang boleh berubah ke `'disetujui'` atau `'ditolak'`.

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/dosen-validation.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `validation-service.ts`, Route Handlers `/api/dosen/krs*`, dan UI `ValidationQueue.tsx`**
  - Tampilkan daftar mahasiswa bimbingan beserta filter status (`diajukan`, `disetujui`, `ditolak`, `draft`), detail mata kuliah yang diambil (`Dialog` rincian kelas & jadwal), dan tombol **Setujui** / **Tolak**.

- [ ] **Step 4: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/dosen-validation.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement dosen wali krs validation queue with idor protection`

---

### Task 10: Query & Halaman 3 Laporan Akademik + Ekspor CSV (Proses 6.0, Output #4, #5, #6)

**Files:**
- Create: `src/lib/reports/report-queries.ts`
- Create: `src/app/api/reports/rekap-sks/route.ts`
- Create: `src/app/api/reports/peserta-kelas/route.ts`
- Create: `src/app/api/reports/persetujuan-dosen/route.ts`
- Create: `src/app/(portal)/admin/laporan/page.tsx`
- Create: `src/app/(portal)/dosen/laporan/page.tsx`
- Create: `src/components/reports/ReportsDashboard.tsx`
- Test: `tests/lib/report-queries.test.ts`

**Interfaces:**
- Consumes: `db`, `mahasiswa`, `dosen`, `kelas`, `mataKuliah`, `krs`, `detailKrs`, `getMaxSksByIps`, `requireRole(['admin', 'dosen'])`
- Produces (`src/lib/reports/report-queries.ts`):
  - `export function getStudentSksReport(params: ReportFilter & { page: number; pageSize: number }): Promise<PaginatedResult<StudentSksReportRow>>` *(Output #4)*
  - `export function getClassQuotaReport(params: ReportFilter & { page: number; pageSize: number }): Promise<PaginatedResult<ClassQuotaReportRow>>` *(Output #5, termasuk daftar NIM/nama peserta aktif)*
  - `export function getAdvisorApprovalReport(params: { periode: string; idDosenFilter?: number }): Promise<AdvisorApprovalReportRow[]>` *(Output #6)*
  - `export function toCsv(headers: string[], rows: (string | number)[][]): string`

- [ ] **Step 1: Tulis failing test untuk utilitas CSV & perhitungan sisa kuota / rekap persetujuan**
  - Uji `toCsv` melakukan escaping tanda kutip/koma/newline dan prefix formula-injection guard (`=`, `+`, `-`, `@` di awal sel) agar aman saat dibuka di Excel; uji agregasi status persetujuan per dosen wali.

- [ ] **Step 2: Jalankan test untuk memverifikasi gagal**
  - Run: `npm test -- tests/lib/report-queries.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implementasikan `report-queries.ts`, 3 Route Handlers laporan, dan `ReportsDashboard.tsx`**
  - **Otorisasi ketat pada Dosen Wali:** jika `session.role === 'dosen'`, `/api/reports/rekap-sks` dan `/api/reports/persetujuan-dosen` otomatis difilter ke `idDosen === session.idDosen`, sedangkan `/admin/laporan` menampilkan seluruh data kampus untuk Admin.
  - Sediakan tab untuk Output #4, Output #5 (dengan modal daftar peserta kelas), dan Output #6, ditambah tombol cetak dan unduh CSV.

- [ ] **Step 4: Verifikasi test & typecheck, lalu commit**
  - Run: `npm test -- tests/lib/report-queries.test.ts && npm run typecheck`
  - Expected: PASS.
  - Commit: `feat: implement academic krs reports, quota drilldown, and csv export`

---

### Task 11: Quality Gate Akhir, Audit Modularitas, & Verifikasi End-to-End

**Files:**
- Modify (jika ada temuan): file terkait
- Update: `tasks/todo.md` *(tandai seluruh item terverifikasi)*

- [ ] **Step 1: Jalankan seluruh test suite, typecheck, lint, dan production build**
  - Run: `npm test && npm run typecheck && npm run lint && npm run build`
  - Expected: Seluruh command exit code 0 tanpa warning/error kritis.

- [ ] **Step 2: Cek batas maksimal 500 baris per file kode di `src/`**
  - Run (PowerShell): `Get-ChildItem -Recurse src -Include *.ts,*.tsx | ForEach-Object { $c = (Get-Content $_.FullName).Count; if ($c -gt 500) { "$($_.FullName): $c lines" } }`
  - Expected: Tidak ada output (semua file `<= 500` baris).

- [ ] **Step 3: Audit keamanan & verifikasi end-to-end di browser**
  - Verifikasi `npm audit`, pastikan `.env.local` tidak masuk `git status`, pastikan tidak ada `password` di payload API, dan verifikasi alur penuh 3 peran (Admin → Mahasiswa isi/cetak KRS → Dosen Wali setujui → Laporan Admin) di browser.

- [ ] **Step 4: Commit final**
  - Commit: `chore: complete final verification and quality gate`
