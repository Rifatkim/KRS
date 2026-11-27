# Task List: Sistem KRS Kampus (Next.js + Neon PostgreSQL)

Acuan rencana detail: [tasks/plan.md](file:///d:/KULIAH/Semester_5/SBD/WEB/tasks/plan.md) · Spesifikasi: [prd.md](file:///d:/KULIAH/Semester_5/SBD/WEB/prd.md) · Arsitektur: [tech-stack.md](file:///d:/KULIAH/Semester_5/SBD/WEB/tech-stack.md)

---

## Phase 1: Fondasi Proyek, Skema Neon PostgreSQL, & Konfigurasi

### Task 1: Inisialisasi Proyek Next.js, Konfigurasi Batas SKS, & Helper API
**Description:** Menyiapkan proyek Next.js App Router, Tailwind CSS, `shadcn/ui`, konfigurasi Vitest, aturan batas SKS berdasarkan IPS (`src/config/sks-rules.ts`), dan helper respons/error API seragam (`src/lib/api-response.ts`).

**Acceptance criteria:**
- [x] Next.js App Router + TypeScript + Tailwind + komponen dasar `shadcn/ui` terpasang dan terkonfigurasi.
- [x] `getMaxSksByIps()` mengembalikan batas SKS sesuai rentang IPS PRD (24/21/18/15, dan 20 untuk semester 1 IPS 0).
- [x] `AppError`, `ok()`, `fail()`, dan `handleApiError()` mengikuti satu format error JSON standar.

**Verification:**
- [x] Tests pass: `npm test -- tests/config/sks-rules.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** None  
**Files likely touched:** `package.json`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `src/config/sks-rules.ts`, `src/lib/api-response.ts`, `tests/config/sks-rules.test.ts`  
**Estimated scope:** M (3-5+ config/helper files)

---

### Task 2: Skema 7 Tabel Drizzle, Neon Pool, & Script Seed Demo
**Description:** Mendefinisikan tepat 7 tabel PostgreSQL sesuai laporan M3 (`pengguna`, `dosen`, `mahasiswa`, `mata_kuliah`, `kelas`, `krs`, `detail_krs`) beserta constraint dan indeks FK di Drizzle, mengonfigurasi `Pool` Neon (`drizzle-orm/neon-serverless`), dan menulis script seed demo idempoten.

**Acceptance criteria:**
- [x] `src/db/schema.ts` memiliki tepat 7 tabel dengan `nim` & `kd_mk` bertipe `VARCHAR(10)`, `UNIQUE (nim, periode)`, seluruh `CHECK` constraint, dan 4 indeks FK.
- [x] `src/db/index.ts` memakai `@neondatabase/serverless` `Pool` untuk transaksi stateful.
- [x] `src/db/seed.ts` mengisi akun Admin, 2 Dosen Wali, 3 Mahasiswa (variasi IPS), Mata Kuliah, dan Kelas secara idempoten.

**Verification:**
- [x] Tests pass: `npm test -- tests/db/schema.test.ts`
- [x] Push & seed ke Neon berhasil: `npm run db:push && npm run db:seed`

**Dependencies:** Task 1  
**Files likely touched:** `drizzle.config.ts`, `src/db/schema.ts`, `src/db/index.ts`, `src/db/seed.ts`, `tests/db/schema.test.ts`  
**Estimated scope:** M (5 files)

---

## Checkpoint: After Tasks 1-2 (Foundation)
- [x] Unit test foundation & `npm run typecheck` lulus.
- [x] 7 tabel terbentuk di Neon PostgreSQL beserta data awal demo.
- [x] Review dengan user sebelum masuk ke fitur autentikasi & modul.

---

## Phase 2: Autentikasi NPM/ID & Proteksi RBAC

### Task 3: Utilitas Autentikasi, Sesi Cookie JWT, & Guard RBAC
**Description:** Membangun modul password hashing (`bcryptjs`), penandatanganan & verifikasi cookie sesi JWT `httpOnly` (`jose`), rate limiter best-effort untuk login, serta helper `requireSession()` dan `requireRole()`.

**Acceptance criteria:**
- [x] Password di-hash dan diverifikasi menggunakan `bcryptjs` tanpa log plaintext.
- [x] Cookie `krs_session` menggunakan `httpOnly`, `sameSite: 'lax'`, dan `secure` di production.
- [x] `requireRole()` menolak peran yang tidak sesuai dengan status `401`/`403`.

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/auth.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** Task 1  
**Files likely touched:** `src/lib/auth/password.ts`, `src/lib/auth/session.ts`, `src/lib/auth/rate-limit.ts`, `src/lib/auth/guard.ts`, `tests/lib/auth.test.ts`  
**Estimated scope:** M (5 files)

---

### Task 4: API Auth, Middleware Proteksi Rute, & Halaman Login Kampus
**Description:** Membangun endpoint `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, middleware proteksi rute multi-role, layout portal (`PortalShell.tsx`), dan halaman `/login` terpadu untuk NPM (Mahasiswa), NIDN/ID (Dosen), dan ID Staff (Admin).

**Acceptance criteria:**
- [x] Login mahasiswa via NPM + password, dosen via NIDN + password, dan admin via ID Staff + password berfungsi dan redirect sesuai role.
- [x] Login gagal selalu mengembalikan `401 INVALID_CREDENTIALS` tanpa membocorkan field penyebab maupun data password.
- [x] `src/middleware.ts` memblokir akses unauthenticated dan lintas-role ke `/admin/*`, `/dosen/*`, `/mahasiswa/*`. *(Implementasi Next.js 16 menggunakan `src/proxy.ts` + server layout guard)*

**Verification:**
- [x] Tests pass: `npm test -- tests/api/auth-login.test.ts`
- [ ] Manual check: Login & logout ketiga role di browser berfungsi normal.

**Dependencies:** Task 2, Task 3  
**Files likely touched:** `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/me/route.ts`, `src/middleware.ts`, `src/app/page.tsx`, `src/app/(auth)/login/page.tsx`, `src/components/auth/LoginForm.tsx`, `src/components/layout/PortalShell.tsx`, `tests/api/auth-login.test.ts`  
**Estimated scope:** L (perlu dijaga tetap fokus: backend auth route & UI login terpisah modulnya)

---

## Phase 3: Modul Admin — Data Master & Jadwal Kelas (Proses 1.0 & 2.0)

### Task 5: Modul Admin — Kelola Data Master (Proses 1.0)
**Description:** Mengimplementasikan service, Route Handlers, dan halaman Admin untuk CRUD `Dosen`, `Mahasiswa`, dan `Mata_Kuliah`, termasuk pembuatan akun `Pengguna` terkait secara atomik dalam satu transaksi.

**Acceptance criteria:**
- [x] Pembuatan Mahasiswa/Dosen otomatis membuat akun `Pengguna` (`username` = `nim`/`nidn`) dalam satu transaksi.
- [x] Daftar master mendukung pencarian & paginasi dan tidak pernah mengembalikan `password`.
- [x] Penghapusan record yang masih direferensikan `Kelas` atau `KRS` mengembalikan `409 CONFLICT` dengan pesan jelas.

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/master-service.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** Task 4  
**Files likely touched:** `src/lib/admin/master-service.ts`, `src/app/api/admin/dosen/*`, `src/app/api/admin/mahasiswa/*`, `src/app/api/admin/mata-kuliah/*`, `src/app/(portal)/admin/page.tsx`, `src/app/(portal)/admin/master/page.tsx`, `src/components/admin/MasterManager.tsx`, `tests/lib/master-service.test.ts`  
**Estimated scope:** L (pertimbangkan split UI tab jika mendekati batas baris)

---

### Task 6: Modul Admin — Kelola Kelas & Jadwal (Proses 2.0)
**Description:** Mengimplementasikan service, Route Handlers, dan UI Admin untuk CRUD `Kelas` (`kd_mk`, `id_dosen`, `hari`, `jam_mul`, `jam_sel`, `ruang`, `kuota`) dengan validasi rentang jam, batas `kuota >= terisi`, dan pencegahan bentrok ruang/dosen.

**Acceptance criteria:**
- [x] Validasi menolak `jam_sel <= jam_mul`, `kuota <= 0`, dan `kuota < terisi`.
- [x] Sistem mendeteksi bentrok jadwal ruang atau dosen pada hari dan jam yang tumpang tindih.
- [x] Penghapusan kelas yang sudah memiliki `detail_krs` ditolak bersih (`409 CONFLICT`).

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/kelas-service.test.ts`
- [ ] Manual check: Admin dapat membuka kelas baru dan melihatnya langsung di katalog.

**Dependencies:** Task 5  
**Files likely touched:** `src/lib/admin/kelas-service.ts`, `src/app/api/admin/kelas/*`, `src/app/(portal)/admin/kelas/page.tsx`, `src/components/admin/KelasManager.tsx`, `tests/lib/kelas-service.test.ts`  
**Estimated scope:** M (5 files)

---

## Checkpoint: After Tasks 3-6 (Auth & Admin Master/Kelas)
- [x] Seluruh unit test & typecheck lulus.
- [ ] Admin dapat login, menambah dosen/mahasiswa/MK/kelas, dan akun baru bisa login.

---

## Phase 4: Modul Mahasiswa — Transaksi KRS, Jadwal, & Cetak (Proses 3.0 & 5.0)

### Task 7: Engine Transaksi KRS Atomik (`SELECT ... FOR UPDATE`) & API Mahasiswa
**Description:** Membangun validator aturan KRS dan engine transaksi PostgreSQL menggunakan `Pool` (`SELECT ... FROM kelas ... ORDER BY id_kelas ASC FOR UPDATE`, cek kuota, cek duplikasi `kd_mk`, cek bentrok jadwal, cek batas SKS per IPS, kelola `'aktif'`/`'batal'`, serta pengajuan KRS).

**Acceptance criteria:**
- [x] Uji konkurensi membuktikan 2 request paralel pada `kuota = 1` hanya meloloskan 1 mahasiswa (`terisi = 1`) dan 1 ditolak `409 QUOTA_EXCEEDED`.
- [x] Kelas yang pernah dibatalkan (`'batal'`) bisa diambil ulang (re-aktivasi `'aktif'`) tanpa error duplikat PK, dan item `'batal'` tidak memicu bentrok atau menambah `tot_sks`.
- [x] KRS berstatus `'diajukan'` atau `'disetujui'` menolak perubahan (`409 KRS_LOCKED`); KRS `'ditolak'` dapat direvisi kembali.

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/krs-validators.test.ts tests/integration/krs-concurrency.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** Task 6  
**Files likely touched:** `src/lib/krs/validators.ts`, `src/lib/krs/krs-transaction.ts`, `src/app/api/krs/current/route.ts`, `src/app/api/krs/items/route.ts`, `src/app/api/krs/submit/route.ts`, `tests/lib/krs-validators.test.ts`, `tests/integration/krs-concurrency.test.ts`  
**Estimated scope:** M (7 files)

---

### Task 8: Portal Mahasiswa — Workspace KRS, Jadwal Kuliah, & Cetak Kartu KRS
**Description:** Membangun UI pengisian KRS mahasiswa (lengkap dengan info sisa kuota kelas & batas SKS — Output #7), halaman jadwal kuliah mingguan terurut (Output #3), dan halaman Kartu KRS siap cetak dengan aturan CSS `@media print` (Output #2).

**Acceptance criteria:**
- [x] Dashboard mahasiswa menampilkan IPS, batas SKS, total SKS aktif, status KRS, serta sisa kuota setiap kelas.
- [x] Pesan error bentrok jadwal, kuota habis, duplikasi MK, dan batas SKS ditampilkan jelas via alert/toast `sonner`.
- [x] Halaman `/mahasiswa/jadwal` dan `/mahasiswa/cetak-krs` tampil bersih serta hasil print/PDF tidak memuat sidebar navigasi web.

**Verification:**
- [x] Build succeeds: `npm run typecheck && npm run build`
- [x] Manual check: Simulasi isi KRS, bentrok jadwal, batas SKS, ajukan KRS, dan Print Preview Kartu KRS (terverifikasi via live E2E script).

**Dependencies:** Task 7  
**Files likely touched:** `src/app/(portal)/mahasiswa/page.tsx`, `src/components/mahasiswa/KrsWorkspace.tsx`, `src/app/(portal)/mahasiswa/jadwal/page.tsx`, `src/app/(portal)/mahasiswa/cetak-krs/page.tsx`, `src/components/mahasiswa/PrintKrsButton.tsx`, `src/app/globals.css`  
**Estimated scope:** M (6 files)

---

## Checkpoint: After Tasks 7-8 (Core KRS & Student Outputs)
- [x] Transaksi KRS atomik dan uji race-condition pada Neon lulus 100%.
- [x] Output #2 (Cetak KRS), #3 (Jadwal), dan #7 (Info Sisa Kuota & Batas SKS) berjalan end-to-end.

---

## Phase 5: Modul Dosen Wali & Laporan Akademik (Proses 4.0 & 6.0)

### Task 9: Portal & API Validasi KRS Dosen Wali (Proses 4.0)
**Description:** Membangun service, Route Handlers, dan UI antrean validasi KRS bagi Dosen Wali untuk meninjau rincian mata kuliah mahasiswa bimbingannya lalu menyetujui (`'disetujui'`) atau menolak (`'ditolak'`).

**Acceptance criteria:**
- [x] Dosen Wali hanya dapat melihat dan memvalidasi KRS mahasiswa dengan `mahasiswa.id_dosen === session.idDosen` (anti-IDOR `403 FORBIDDEN`).
- [x] Hanya KRS berstatus `'diajukan'` yang dapat diubah ke `'disetujui'` atau `'ditolak'`.
- [x] Setelah `'disetujui'`, KRS terkunci di portal mahasiswa dan berstatus sah pada Kartu KRS cetak.

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/dosen-validation.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** Task 8  
**Files likely touched:** `src/lib/dosen/validation-service.ts`, `src/app/api/dosen/krs/route.ts`, `src/app/api/dosen/krs/[id_krs]/validate/route.ts`, `src/app/(portal)/dosen/page.tsx`, `src/components/dosen/ValidationQueue.tsx`, `tests/lib/dosen-validation.test.ts`  
**Estimated scope:** M (6 files)

---

### Task 10: Query & Halaman 3 Laporan Akademik + Ekspor CSV (Proses 6.0)
**Description:** Mengimplementasikan query SQL laporan, endpoint terotorisasi, ekspor CSV aman, dan dashboard laporan untuk Output #4 (Rekap SKS per Mahasiswa), Output #5 (Peserta & Kuota per Kelas), dan Output #6 (Persetujuan KRS oleh Dosen Wali).

**Acceptance criteria:**
- [x] Admin dapat mengakses ketiga laporan lintas seluruh prodi dan dosen wali dengan filter & paginasi.
- [x] Dosen Wali pada `/dosen/laporan` hanya melihat data mahasiswa bimbingan dan rekap miliknya sendiri.
- [x] Ekspor CSV menangani escaping dan formula injection guard dengan aman.

**Verification:**
- [x] Tests pass: `npm test -- tests/lib/report-queries.test.ts`
- [x] Typecheck passes: `npm run typecheck`

**Dependencies:** Task 9  
**Files likely touched:** `src/lib/reports/report-queries.ts`, `src/app/api/reports/rekap-sks/route.ts`, `src/app/api/reports/peserta-kelas/route.ts`, `src/app/api/reports/persetujuan-dosen/route.ts`, `src/app/(portal)/admin/laporan/page.tsx`, `src/app/(portal)/dosen/laporan/page.tsx`, `src/components/reports/ReportsDashboard.tsx`, `tests/lib/report-queries.test.ts`  
**Estimated scope:** M (8 small files)

---

## Phase 6: Quality Gate Akhir & Verifikasi End-to-End

### Task 11: Audit Kualitas, Keamanan, Modularitas, & Verifikasi End-to-End
**Description:** Menjalankan seluruh suite test, typecheck, lint, production build, pemeriksaan batas maksimal 500 baris per file, audit dependency (`npm audit`), dan verifikasi alur 3 role secara menyeluruh sebelum presentasi/demo.

**Acceptance criteria:**
- [x] `npm test`, `npm run typecheck`, `npm run lint`, dan `npm run build` seluruhnya lulus tanpa error.
- [x] Seluruh file kode di `src/` berukuran `<= 500` baris.
- [x] Tidak ada rahasia di git diff dan seluruh 6 proses DFD serta 7 output laporan M3 terverifikasi berjalan.

**Verification:**
- [x] Command: `npm test && npm run typecheck && npm run lint && npm run build`
- [x] Manual / browser check seluruh flow Admin → Mahasiswa → Dosen Wali → Cetak KRS → Laporan (terverifikasi via live production E2E test `verify-e2e.mjs`).

**Dependencies:** Task 10  
**Files likely touched:** `tasks/todo.md`  
**Estimated scope:** S
