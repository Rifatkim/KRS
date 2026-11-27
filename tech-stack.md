# Dokumentasi Arsitektur & Tech Stack (`tech-stack.md`)
# Sistem KRS (Kartu Rencana Studi) Kampus

- **Versi Dokumen:** 1.1
- **Tanggal:** 2026-11-27
- **Pendekatan Arsitektur:** Fullstack Monolith Web App (Next.js App Router + Neon Serverless PostgreSQL)
- **Acuan Fungsional:** [prd.md](file:///d:/KULIAH/Semester_5/SBD/WEB/prd.md) & [SBD_M3_Kelompok 3.pdf](file:///d:/KULIAH/Semester_5/SBD/WEB/SBD_M3_Kelompok%203.pdf)

---

## 1. Ringkasan Tech Stack Utama

Sesuai keputusan pengembangan terbaru, implementasi web beralih dari rekomendasi awal laporan M3 (*MySQL + PHP native/Laravel*) ke **Next.js + Neon Serverless PostgreSQL**, tanpa mengubah struktur konseptual 7 tabel pada laporan M3.

| Layer / Komponen | Teknologi Terpilih | Peran & Alasan Pemilihan |
|---|---|---|
| **Fullstack Framework** | **Next.js (App Router)** + **TypeScript** | Satu codebase untuk UI (Server Components + Client Components), Server Actions / Route Handlers, serta type-safety penuh dari database sampai form UI. |
| **Database** | **Neon (`neon.com`) — Serverless PostgreSQL** | Managed PostgreSQL cloud dengan dukungan *connection pooling*, *branching* untuk dev/demo, dan transaksi ACID penuh (`SELECT ... FOR UPDATE`). |
| **Database Driver & ORM** | **`@neondatabase/serverless` (`Pool`) + Drizzle ORM** | `Pool` (WebSocket) mendukung transaksi interaktif multi-statement (`BEGIN` → `FOR UPDATE` → cek bentrok/SKS → `COMMIT`/`ROLLBACK`). Drizzle menjaga query terparameterisasi, ringan, dan dekat dengan SQL asli (nilai plus untuk mata kuliah SBD). |
| **Autentikasi & Sesi** | **Custom Auth (`bcryptjs` + `jose` JWT Cookie)** | Mendukung login NPM (Mahasiswa) & ID Dosen/Staff langsung di atas tabel `pengguna` dari laporan M3 tanpa memerlukan tabel auth eksternal tambahan. |
| **Validasi Input** | **Zod** | Validasi skema payload di seluruh batas sistem (API/Server Actions & form input). |
| **Styling & UI** | **Tailwind CSS + shadcn/ui + Lucide Icons** | Komponen tabel, dialog, badge status, dan form yang rapi, konsisten, dan aksesibel; plus CSS `@media print` untuk Kartu KRS & Jadwal. |

---

## 2. Pemilihan Skill Engineering yang Digunakan

Dari kumpulan skill pada `d:\KULIAH\Semester_5\PW\StrideTix\.agents\skills`, berikut skill yang **dipilih** untuk mengembangkan proyek ini:

| Skill | Peran dalam Pengembangan Sistem KRS |
|---|---|
| **`using-agent-skills`** | Menjaga kejelasan asumsi, konsistensi terhadap laporan M3, kesederhanaan arsitektur (tetap 7 tabel), dan verifikasi nyata sebelum selesai. |
| **`supabase-postgres-best-practices`** | Panduan langsung untuk **Neon PostgreSQL**: penamaan `snake_case` huruf kecil, tipe data & `CHECK` constraint, indeks foreign key, *connection pooling*, transaksi singkat, dan pencegahan *deadlock* (`ORDER BY id_kelas ASC` saat `FOR UPDATE`). |
| **`api-and-interface-design`** | Desain kontrak Route Handlers / Server Actions yang konsisten, format error JSON seragam, validasi di boundary (`zod`), serta paginasi pada data master dan laporan. |
| **`security-and-hardening`** | Hashing password (`bcryptjs`), sesi `httpOnly` + `sameSite: 'lax'`, kontrol otorisasi per peran & anti-IDOR (`mahasiswa` hanya baca/ubah KRS sendiri, `dosen` hanya mahasiswa bimbingannya), rate limiting login, dan proteksi `.env.local`. |
| **`shadcn` & `ui-styling`** | Komposisi komponen `shadcn/ui` (`FieldGroup`/`Field`, `Table`, `Badge`, `Card`, `Dialog`, `Alert`) dengan token semantik Tailwind. |
| **`ui-ux-pro-max`** | Penataan keterbacaan tabel KRS, hierarki status kuota/bentrok, aksesibilitas form, dan tata letak dashboard akademik. |
| **`planning-and-task-breakdown`** | Digunakan pada tahap berikutnya untuk memecah PRD ini menjadi `tasks/plan.md` dan `tasks/todo.md` secara *vertical slicing*. |
| **`code-review-and-quality` & `debugging-and-error-recovery`** | Quality gate 5-axis, batas modularitas file, dan verifikasi error transaksi / bug UI sebelum demo. |
| **`browser-testing-with-devtools`** *(opsional saat QA)* | Verifikasi UI 3 peran, *race condition*, dan pratinjau cetak Kartu KRS langsung di browser. |

*Skill yang sengaja tidak dipakai:* `supabase` (diganti Neon), `slides`, `banner-design`, `logo-design`, `brand`, `mobile-native`, `caveman`, `antislop-copywriting`, `emil-design-eng`, `hallmark`, `ponytail` karena tidak relevan dengan aplikasi web akademik ini.

---

## 3. Arsitektur Database di Neon PostgreSQL

### 3.1 Strategi Koneksi Neon di Next.js (Kritis!)
Neon menyediakan dua cara koneksi: HTTP (`neon()`) dan WebSocket Pool (`Pool` dari `@neondatabase/serverless`).
- **Wajib menggunakan `Pool` (`drizzle-orm/neon-serverless`) untuk logika transaksi KRS:** Fitur pengisian/pembatalan KRS membutuhkan transaksi interaktif (`SELECT ... FOR UPDATE` → pengecekan bentrok & batas SKS di aplikasi → `INSERT`/`UPDATE` → `COMMIT` atau `ROLLBACK`) dalam **satu koneksi yang sama**. Driver HTTP stateless tidak mendukung kunci baris lintas query.
- **Connection Pooling Neon:** Gunakan *pooled connection string* (`-pooler` endpoint pada `DATABASE_URL`) untuk runtime aplikasi Next.js agar tidak menghabiskan kuota koneksi Postgres saat serverless function berjalan paralel, dan *direct/unpooled connection string* (`DATABASE_URL_UNPOOLED`) khusus untuk `drizzle-kit push` / migrasi skema.
- **Transaksi Singkat (`lock-short-transactions`):** Autentikasi, parsing `zod`, dan pengambilan rule batas SKS dijalankan **sebelum** `BEGIN`. Di dalam transaksi hanya dilakukan query kunci, validasi database, dan mutasi dengan `SET LOCAL statement_timeout = '5s'`.

### 3.2 Pemetaan Tipe Data Laporan M3 (MySQL) → PostgreSQL (Neon)
Semua nama tabel dan kolom menggunakan huruf kecil `snake_case` (`schema-lowercase-identifiers`) agar tidak memerlukan tanda kutip ganda di PostgreSQL maupun Drizzle.

| Tabel | Kolom & Tipe di Laporan M3 (MySQL) | Adaptasi PostgreSQL (Neon) | Catatan Integritas |
|---|---|---|---|
| `pengguna` | `id_user` (INT), `nama`, `username`, `password`, `role` | `id_user INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `nama VARCHAR(50)`, `username VARCHAR(30) UNIQUE`, `password VARCHAR(255)`, `role TEXT CHECK (role IN ('admin','dosen','mahasiswa'))` | `username` menyimpan NPM (mahasiswa), NIDN/ID (dosen), atau ID Staff (admin). |
| `dosen` | `id_dosen` (INT), `nidn`, `nama`, `id_user` | `id_dosen INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `nidn VARCHAR(20) UNIQUE`, `nama VARCHAR(50)`, `id_user INTEGER UNIQUE REFERENCES pengguna(id_user)` | Indeks pada `id_user`. |
| `mahasiswa` | `nim` CHAR(8), `nama` VARCHAR(50), `prodi` VARCHAR(30), `smt` TINYINT, `ips` DECIMAL(3,2), `id_dosen` INT, `id_user` INT | `nim VARCHAR(10) PRIMARY KEY`, `nama VARCHAR(50)`, `prodi VARCHAR(30)`, `smt SMALLINT CHECK (smt BETWEEN 1 AND 14)`, `ips NUMERIC(3,2) CHECK (ips BETWEEN 0.00 AND 4.00)`, `id_dosen INTEGER REFERENCES dosen(id_dosen)`, `id_user INTEGER UNIQUE REFERENCES pengguna(id_user)` | `VARCHAR(10)` dipilih menggantikan `CHAR(8)` agar aman dari *blank-padding* PostgreSQL. Indeks pada `id_dosen` & `id_user`. |
| `mata_kuliah` | `kd_mk` CHAR(8), `nm_mk` VARCHAR(60), `sks` TINYINT, `smt` TINYINT | `kd_mk VARCHAR(10) PRIMARY KEY`, `nm_mk VARCHAR(60)`, `sks SMALLINT CHECK (sks BETWEEN 1 AND 6)`, `smt SMALLINT CHECK (smt BETWEEN 1 AND 14)` | `VARCHAR(10)` aman dari *blank-padding* dan mendukung kode 8 karakter maupun variasi kode. |
| `kelas` | `id_kelas` INT, `kd_mk` CHAR(8), `id_dosen` INT, `hari` VARCHAR(10), `jam_mul` TIME, `jam_sel` TIME, `ruang` VARCHAR(10), `kuota` SMALLINT, `terisi` SMALLINT | `id_kelas INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `kd_mk VARCHAR(10) REFERENCES mata_kuliah(kd_mk)`, `id_dosen INTEGER REFERENCES dosen(id_dosen)`, `hari VARCHAR(10)`, `jam_mul TIME`, `jam_sel TIME`, `ruang VARCHAR(10)`, `kuota SMALLINT CHECK (kuota > 0)`, `terisi SMALLINT NOT NULL DEFAULT 0 CHECK (terisi >= 0 AND terisi <= kuota)` | `CHECK (jam_sel > jam_mul)`, indeks pada `kd_mk` dan `id_dosen`. |
| `krs` | `id_krs` INT, `nim` CHAR(8), `periode` VARCHAR(10), `tgl` DATE, `tot_sks` TINYINT, `status` ENUM('draft','diajukan','disetujui','ditolak') | `id_krs INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `nim VARCHAR(10) REFERENCES mahasiswa(nim)`, `periode VARCHAR(10)`, `tgl DATE NOT NULL DEFAULT CURRENT_DATE`, `tot_sks SMALLINT NOT NULL DEFAULT 0 CHECK (tot_sks >= 0)`, `status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','diajukan','disetujui','ditolak'))` | `UNIQUE (nim, periode)` (sesuai super key di Bagian 6 PDF) + indeks pada `nim`. |
| `detail_krs` | `(id_krs, id_kelas)` PK, `status` ENUM('aktif','batal') | `id_krs INTEGER REFERENCES krs(id_krs) ON DELETE CASCADE`, `id_kelas INTEGER REFERENCES kelas(id_kelas)`, `status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif','batal'))`, `PRIMARY KEY (id_krs, id_kelas)` | Indeks pada `id_kelas` (untuk laporan peserta kelas & JOIN cepat). |

### 3.3 SQL DDL Lengkap untuk Neon PostgreSQL
```sql
CREATE TABLE pengguna (
  id_user  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama     VARCHAR(50) NOT NULL,
  username VARCHAR(30) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role     TEXT NOT NULL CHECK (role IN ('admin', 'dosen', 'mahasiswa'))
);

CREATE TABLE dosen (
  id_dosen INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nidn     VARCHAR(20) NOT NULL UNIQUE,
  nama     VARCHAR(50) NOT NULL,
  id_user  INTEGER NOT NULL UNIQUE REFERENCES pengguna(id_user) ON DELETE RESTRICT
);

CREATE TABLE mahasiswa (
  nim      VARCHAR(10) PRIMARY KEY,
  nama     VARCHAR(50) NOT NULL,
  prodi    VARCHAR(30) NOT NULL,
  smt      SMALLINT NOT NULL CHECK (smt BETWEEN 1 AND 14),
  ips      NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (ips BETWEEN 0.00 AND 4.00),
  id_dosen INTEGER NOT NULL REFERENCES dosen(id_dosen) ON DELETE RESTRICT,
  id_user  INTEGER NOT NULL UNIQUE REFERENCES pengguna(id_user) ON DELETE RESTRICT
);

CREATE TABLE mata_kuliah (
  kd_mk VARCHAR(10) PRIMARY KEY,
  nm_mk VARCHAR(60) NOT NULL,
  sks   SMALLINT NOT NULL CHECK (sks BETWEEN 1 AND 6),
  smt   SMALLINT NOT NULL CHECK (smt BETWEEN 1 AND 14)
);

CREATE TABLE kelas (
  id_kelas INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kd_mk    VARCHAR(10) NOT NULL REFERENCES mata_kuliah(kd_mk) ON DELETE RESTRICT,
  id_dosen INTEGER NOT NULL REFERENCES dosen(id_dosen) ON DELETE RESTRICT,
  hari     VARCHAR(10) NOT NULL CHECK (hari IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu')),
  jam_mul  TIME NOT NULL,
  jam_sel  TIME NOT NULL,
  ruang    VARCHAR(10) NOT NULL,
  kuota    SMALLINT NOT NULL CHECK (kuota > 0),
  terisi   SMALLINT NOT NULL DEFAULT 0 CHECK (terisi >= 0 AND terisi <= kuota),
  CONSTRAINT kelas_jam_valid CHECK (jam_sel > jam_mul)
);

CREATE TABLE krs (
  id_krs  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nim     VARCHAR(10) NOT NULL REFERENCES mahasiswa(nim) ON DELETE RESTRICT,
  periode VARCHAR(10) NOT NULL,
  tgl     DATE NOT NULL DEFAULT CURRENT_DATE,
  tot_sks SMALLINT NOT NULL DEFAULT 0 CHECK (tot_sks >= 0),
  status  TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'diajukan', 'disetujui', 'ditolak')),
  CONSTRAINT krs_nim_periode_unique UNIQUE (nim, periode)
);

CREATE TABLE detail_krs (
  id_krs   INTEGER NOT NULL REFERENCES krs(id_krs) ON DELETE CASCADE,
  id_kelas INTEGER NOT NULL REFERENCES kelas(id_kelas) ON DELETE RESTRICT,
  status   TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'batal')),
  PRIMARY KEY (id_krs, id_kelas)
);

-- Indeks Foreign Key (Wajib di PostgreSQL)
CREATE INDEX mahasiswa_id_dosen_idx ON mahasiswa (id_dosen);
CREATE INDEX kelas_kd_mk_idx ON kelas (kd_mk);
CREATE INDEX kelas_id_dosen_idx ON kelas (id_dosen);
CREATE INDEX detail_krs_id_kelas_idx ON detail_krs (id_kelas);
```

---

## 4. Arsitektur Aplikasi Next.js & Desain Keamanan

### 4.1 Lapisan Aplikasi (`App Router`)
- **Server Components (RSC):** Mengambil data awal dashboard, katalog kelas, jadwal kuliah, kartu KRS cetak, dan laporan langsung dari server tanpa mengekspos endpoint SQL ke klien.
- **Client Components:** Digunakan untuk interaktivitas form KRS (pilih/batal kelas, feedback error bentrok/kuota secara instan), dialog CRUD Admin, konfirmasi persetujuan Dosen Wali, serta tombol `window.print()`.
- **Route Handlers (`src/app/api/...`) & Server Actions:**
  - `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
  - `/api/admin/master/*` (Pengguna, Dosen, Mahasiswa, Mata Kuliah, Kelas)
  - `/api/krs/current`, `/api/krs/items` (mutasi kelas atomik), `/api/krs/submit`
  - `/api/dosen/krs` & `/api/dosen/krs/[id_krs]/validate`
  - `/api/reports/*` (Rekap SKS, Peserta & Kuota Kelas, Persetujuan Dosen Wali)
- **Kontrak Error Konsisten:** Seluruh endpoint error mengembalikan format tunggal:
  ```json
  {
    "error": {
      "code": "SCHEDULE_CONFLICT",
      "message": "Jadwal bentrok dengan mata kuliah Sistem Basis Data (Senin 08:00-10:00).",
      "details": { "conflictingClassId": 12 }
    }
  }
  ```

### 4.2 Alur Keamanan & Anti-IDOR
1. **Login Identitas Kampus:** Form login menerima `identifier` (NPM mahasiswa / NIDN dosen / ID staff) dan `password`. Server mencocokkan `pengguna.username = identifier`, lalu memverifikasi `bcryptjs.compare()`.
2. **Rate Limiting (*Best-Effort* / Single-Instance):** Endpoint login diberi batas percobaan (mis. maks 10 percobaan / 15 menit per IP/identifier) untuk demo/single-instance Node.js. *(Catatan sesuai skill `security-and-hardening`: jika nanti dideploy ke lingkungan serverless multi-instance pada skala produksi, rate limiter perlu dipindahkan ke shared store seperti Redis/Upstash agar terhitung lintas instance.)*
3. **Sesi Cookie:** Token JWT (`jose`, HS256) disimpan pada cookie `krs_session` (`httpOnly: true`, `sameSite: 'lax'`, `secure` pada `NODE_ENV === 'production'`).
4. **Otorisasi di Setiap Boundary:**
   - Middleware/Proxy Next.js mengarahkan user yang belum login dari rute terproteksi (`/mahasiswa/*`, `/dosen/*`, `/admin/*`).
   - **Setiap Route Handler & Server Component wajib memverifikasi ulang `session.role` dan kepemilikan:**
     - `mahasiswa` hanya boleh mengubah/melihat `krs` yang `krs.nim === session.nim`.
     - `dosen` hanya boleh memvalidasi `krs` milik mahasiswa dengan `mahasiswa.id_dosen === session.idDosen`.
     - `admin` memiliki akses CRUD master data dan seluruh laporan.

### 4.3 Logika Transaksi Pengisian KRS (Anti-Race Condition & Anti-Deadlock)
```
[Client: Klik Ambil / Batal Kelas]
       │
       ▼
[Next.js Route Handler: /api/krs/items]
  1. Verifikasi sesi & role === 'mahasiswa'
  2. Validasi payload dengan Zod (action: 'add' | 'cancel', id_kelas, periode)
  3. Hitung batas SKS dari src/config/sks-rules.ts berdasarkan IPS mahasiswa
       │
       ▼
[Neon Pool Transaction (BEGIN ... COMMIT/ROLLBACK)]
  4. SET LOCAL statement_timeout = '5s'
  5. SELECT ... FROM krs WHERE nim = $1 AND periode = $2 FOR UPDATE
     (Jika belum ada dan action === 'add', INSERT draft KRS)
     Tolak jika status NOT IN ('draft', 'ditolak')
  6. Ambil seluruh kelas yang akan dicek/dikunci dengan:
     SELECT * FROM kelas WHERE id_kelas = ANY($ids) ORDER BY id_kelas ASC FOR UPDATE
  7. Jika 'add':
     - Cek kelas.terisi < kelas.kuota (gagal → ROLLBACK 409 QUOTA_EXCEEDED)
     - Ambil detail_krs aktif saat ini + join kelas & mata_kuliah
     - Cek kd_mk belum ada di detail_krs aktif (gagal → ROLLBACK 409 DUPLICATE_COURSE)
     - Cek tidak ada bentrok hari & jam (gagal → ROLLBACK 409 SCHEDULE_CONFLICT)
     - Cek (tot_sks_aktif + mk.sks) <= batas_sks (gagal → ROLLBACK 422 SKS_LIMIT_EXCEEDED)
     - UPSERT detail_krs (status = 'aktif') & UPDATE kelas SET terisi = terisi + 1
  8. Jika 'cancel':
     - Pastikan baris detail_krs aktif ada
     - UPDATE detail_krs SET status = 'batal' & UPDATE kelas SET terisi = GREATEST(terisi - 1, 0)
  9. Hitung ulang krs.tot_sks dari SUM(mk.sks) detail_krs aktif; jika status sebelumnya 'ditolak', ubah ke 'draft'
 10. COMMIT
```

---

## 5. Daftar Library (Minimal & Tepat Guna)

| Kategori | Package | Alasan |
|---|---|---|
| **Framework & Language** | `next`, `react`, `react-dom`, `typescript` | Fondasi fullstack & type-safety. |
| **Neon & ORM** | `@neondatabase/serverless`, `drizzle-orm`, `ws` *(dev/Node pool fallback bila Node < 22)* | Transaksi PostgreSQL stateful via `Pool` + query type-safe. |
| **Schema & Migration** | `drizzle-kit` *(devDependency)*, `tsx` *(devDependency untuk script seed)* | Push/migrasi DDL dan seed data demo ke Neon. |
| **Auth & Security** | `bcryptjs`, `jose`, `zod` | Hash password, JWT cookie `httpOnly`, dan validasi input boundary. |
| **UI & Styling** | `tailwindcss`, `lucide-react`, `clsx`, `tailwind-merge`, `sonner`, komponen `shadcn/ui` | Antarmuka tabel/form akademik yang bersih, notifikasi toast transaksi KRS (`sonner`), dan halaman siap cetak (`@media print`). |

*Catatan:* Untuk Kartu KRS cetak dan jadwal kuliah, digunakan **halaman React khusus + CSS `@media print`** (bisa langsung Ctrl+P / Save as PDF) agar tidak menambah dependensi PDF generator yang berat dan menjaga ukuran proyek ramping.

---

## 6. Struktur Folder Proyek (Modular, Maks. 500 Baris/File)

```text
src/
├── app/
│   ├── (auth)/login/page.tsx             # Login terpadu (NPM / ID Dosen / ID Staff)
│   ├── (portal)/
│   │   ├── mahasiswa/
│   │   │   ├── page.tsx                  # Ringkasan kuota, batas SKS & pengisian KRS
│   │   │   ├── jadwal/page.tsx           # Output #3: Jadwal Kuliah Mahasiswa
│   │   │   └── cetak-krs/page.tsx        # Output #2: Kartu KRS siap cetak (@media print)
│   │   ├── dosen/
│   │   │   ├── page.tsx                  # Proses 4.0: Antrean validasi KRS bimbingan
│   │   │   └── laporan/page.tsx          # Output #6: Laporan persetujuan dosen wali
│   │   └── admin/
│   │       ├── page.tsx                  # Ringkasan & info kuota/SKS
│   │       ├── master/page.tsx           # Proses 1.0: Pengguna, Dosen, Mahasiswa, MK
│   │       ├── kelas/page.tsx            # Proses 2.0: Kelas & Jadwal
│   │       └── laporan/page.tsx          # Output #4, #5, #6: Laporan terpusat + ekspor CSV
│   └── api/                              # Route Handlers (auth, admin, krs, dosen, reports)
├── config/
│   └── sks-rules.ts                      # Konfigurasi batas SKS per rentang IPS & periode aktif
├── db/
│   ├── index.ts                          # Neon Pool + Drizzle instance
│   ├── schema.ts                         # 7 tabel PostgreSQL sesuai laporan M3
│   └── seed.ts                           # Data awal demo (Admin, Dosen, Mahasiswa, MK, Kelas)
├── lib/
│   ├── auth/                             # Password hash, JWT cookie session, guard RBAC
│   ├── krs/                              # Transaksi atomik KRS, cek bentrok, cek batas SKS
│   └── api-response.ts                   # Helper format respons sukses & APIError seragam
└── components/
    ├── ui/                               # Komponen shadcn/ui
    └── ...                               # Komponen modular per fitur (< 500 baris/file)
```

---

## 7. Konfigurasi Environment (`.env.local` & `.env.example`)

Seluruh kredensial disimpan di `.env.local` (wajib ada di `.gitignore`) dan hanya placeholder yang masuk ke `.env.example`:

```env
# Neon Pooled Connection (untuk runtime Next.js & transaksi Pool)
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require"

# Neon Direct/Unpooled Connection (untuk drizzle-kit push / migrate)
DATABASE_URL_UNPOOLED="postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"

# Secret penandatangan session cookie JWT (min. 32 karakter acak)
AUTH_SECRET="ganti-dengan-string-acak-minimal-32-karakter"

# Periode akademik aktif default
ACTIVE_PERIODE="2026/2027G"
```

---

## 8. Panduan Singkat Setup Neon (Pengalaman Pertama Kali)

1. Buat akun dan project baru di [neon.com](https://neon.com/), pilih region terdekat (misalnya `Singapore / ap-southeast-1`).
2. Di Dashboard Neon → **Connection Details**:
   - Salin connection string dengan opsi **Pooled connection** aktif ke `DATABASE_URL`.
   - Salin connection string **Direct connection** (tanpa `-pooler`) ke `DATABASE_URL_UNPOOLED`.
3. Saat inisialisasi proyek nanti, jalankan `npx drizzle-kit push` untuk membentuk 7 tabel beserta constraint dan indeks di Neon, lalu jalankan skrip seed untuk mengisi akun demo Admin, Dosen Wali, dan Mahasiswa.
