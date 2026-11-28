# Design System & UI/UX Specification — Sistem KRS Kampus

Dokumen ini mendefinisikan bahasa desain, token CSS, pola interaksi, serta pemetaan antarmuka untuk **Sistem KRS Kampus** (Next.js 16 App Router + Tailwind CSS v4 + `shadcn/ui` Base UI + PostgreSQL Neon), mengadaptasi referensi visual akademik (*Academic Editorial / Stanford Carta Style*) ke seluruh modul yang sudah dibangun pada codebase saat ini.

---

## 1. Filosofi Desain & Prinsip UX

1. **Academic Editorial Clarity:** Kontras tinggi di atas permukaan putih bersih (`#FFFFFF`), aksen **Crimson Akademik (`#8C1515`)** untuk identitas kampus dan aksi utama, serta **Teal Verifikasi (`#147D6F`)** untuk status aktif, kuota tersedia, dan persetujuan Dosen Wali.
2. **Tactile & Purposeful Motion (Emil Design Engineering):**
   - Setiap tombol interaktif memiliki umpan balik tekan (`transform: scale(0.98)` saat `:active`) dan transisi properti spesifik (`transform`, `background-color`, `border-color`, `color`) dengan kurva `--ease-out-ui: cubic-bezier(0.23, 1, 0.32, 1)`.
   - Popover/dropdown muncul dari titik pemicu (`origin-top-right`), modal menggunakan `scale(0.96) -> scale(1)`, dan seluruh animasi menghormati `@media (prefers-reduced-motion: reduce)`.
3. **Tabular Precision:** Seluruh angka akademik (NPM/NIM, NIDN, kode mata kuliah, SKS, IPS, jam kuliah, okupansi kuota) memakai `font-mono` dan `font-variant-numeric: tabular-nums` agar kolom tabel dan ringkasan SKS sejajar rapi.
4. **Zero-Surprise Guardrails:** Mahasiswa dapat melihat pratinjau bentrok jadwal, sisa kuota, dan progres beban SKS secara langsung di browser sebelum menekan tombol, sementara validasi transaksional PostgreSQL tetap menjadi sumber kebenaran di server.

---

## 2. Token Desain (`src/app/globals.css`)

### 2.1 Palet Warna

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `--brand-crimson` | `#8C1515` | Aksen utama kampus, header/footer login, CTA utama, border tab aktif, badge peringatan/penuh |
| `--brand-crimson-hover` | `#721111` | State hover tombol utama crimson |
| `--brand-crimson-light` | `#A51C1C` | Gradasi hero / aksen sekunder |
| `--brand-teal` | `#147D6F` | Status disetujui/diambil, progress bar SKS aman, aksi **Setujui** Dosen Wali |
| `--brand-teal-hover` | `#0F6559` | State hover tombol teal |
| `--surface-stone` | `#F5F4F0` | Card form login, panel detail terpilih, ringkasan biodata Cetak KRS |
| `--surface-subtle` | `#F7F7F7` | Header tabel, latar belakang halaman cetak A4, popover header |
| `--surface-charcoal` | `#1A1A1A` | Bagian kontras gelap / aksen editorial |
| `--background` | `#FFFFFF` | Latar utama workspace dan kartu |
| `--foreground` | `#18181B` (`zinc-900`) | Teks utama |
| `--muted-foreground` | `#52525B` (`zinc-600`) | Label sekunder, metadata jadwal |
| `--border` | `#E4E4E7` (`zinc-200`) | Garis pemisah panel, tabel, dan kartu |

### 2.2 Tipografi & Skala

- **Sans UI:** `var(--font-geist-sans)` (`Geist`), default seluruh antarmuka.
- **Monospace Akademik:** `var(--font-geist-mono)` (`Geist Mono`) + `.tabular-nums` untuk NPM (`50424933`), NIDN (`0312088901`), kode MK (`AK045329`), jam (`08:00–10:30`), dan angka kuota (`0 / 40`).
- **Serif Brand:** `.font-serif-brand` (`Georgia, 'Times New Roman', serif`) untuk wordmark **Kampus | KRS** dan kop dokumen resmi Cetak KRS.

### 2.3 Kurva Gerak & Utilitas CSS

- `--ease-out-ui: cubic-bezier(0.23, 1, 0.32, 1)`
- `.btn-press`: `transition: transform 120ms var(--ease-out-ui), background-color 150ms ease, color 150ms ease, border-color 150ms ease;` dan `:active:not(:disabled) { transform: scale(0.98); }`
- `.input-field`: focus ring crimson `box-shadow: 0 0 0 3px rgba(140, 21, 21, 0.14); border-color: var(--brand-crimson);`
- `.animate-pop-in` (`160ms`) & `.animate-modal-in` (`180ms`) untuk popover profil, toast, dan dialog konfirmasi.

---

## 3. Pemetaan Arsitektur Codebase Saat Ini

Aplikasi dibangun di atas **7 tabel PostgreSQL** (`pengguna`, `dosen`, `mahasiswa`, `mata_kuliah`, `kelas`, `krs`, `detail_krs`) dan 3 peran terisolasi melalui `src/proxy.ts`:

### 3.1 Shell & Navigasi (`src/components/layout/PortalShell.tsx`)
- **Top Bar Sticky (`h-14`):** Wordmark SVG + `Kampus | KRS`, navigasi peran dengan garis bawah aktif (`#8C1515` untuk Mahasiswa/Admin, `#147D6F` untuk Dosen Wali), serta **Profile Popover** interaktif (`nama`, `username`, status sesi, dan tombol **Keluar** yang memanggil `POST /api/auth/logout`).
- **Menu per Peran (`NAV_BY_ROLE`):**
  - **Mahasiswa:** `/mahasiswa` (*Isi KRS*), `/mahasiswa/jadwal` (*Jadwal Kuliah*), `/mahasiswa/cetak-krs` (*Cetak KRS*)
  - **Dosen Wali:** `/dosen` (*Validasi KRS*), `/dosen/laporan` (*Laporan Bimbingan*)
  - **Admin Akademik:** `/admin` (*Ringkasan*), `/admin/master` (*Data Master*), `/admin/kelas` (*Kelas & Jadwal*), `/admin/laporan` (*Laporan*)

### 3.2 Landing Page (`/`) & Autentikasi (`/login`)
- **Landing Page (`/` — `src/app/page.tsx`):** Halaman depan bergaya editorial akademik (Hero Crimson + Pratinjau Jadwal Semester, 3 kartu Portal Pengguna dengan deep-link `/login?role=...`, 4 kartu Keunggulan Sistem di atas permukaan Charcoal `#1A1A1A`, split Ketentuan Pengisian & Aturan Batas SKS, CTA periode aktif, dan Footer Crimson). Jika pengguna sudah login, tombol CTA otomatis berubah menjadi **Buka Portal**.
- **Login (`/login` — `src/app/(auth)/login/page.tsx`, `src/components/auth/LoginForm.tsx`):** Layout 2 kolom (*Warm Stone Box* `#F5F4F0` + Informasi Keamanan) dengan 3 tab peran (**Mahasiswa**, **Dosen Wali**, **Admin**) yang otomatis menyesuaikan label input (`NPM / NIM`, `NIDN / ID Dosen`, `ID Staff / Username`), tombol Lihat/Sembunyikan Sandi, serta tombol cepat **Isi Demo**, terhubung ke `POST /api/auth/login`.

### 3.3 Portal Mahasiswa
1. **Workspace Pengisian KRS (`/mahasiswa` — `src/components/mahasiswa/KrsWorkspace.tsx`):**
   - **Panel Ringkasan & Progres SKS:** Menampilkan identitas mahasiswa, IPS, batas SKS otomatis (`src/config/sks-rules.ts`), **progress bar SKS** (`totSks / maxSks`), status KRS (`draft` / `diajukan` / `disetujui` / `ditolak`), dan nama Dosen Wali.
   - **Kalender Mingguan Visual (Senin–Jumat, 08:00–18:00) + Daftar Kelas Diambil:** Menampilkan blok jadwal kelas yang sudah diambil secara visual; klik blok menyorot kelas terkait, disertai tab switching antara *Kalender Mingguan* dan *Daftar Diambil*.
   - **Katalog Kelas Interaktif:** Pencarian real-time (kode MK, nama MK, dosen, ruang), filter **Hari**, **SKS**, dan **Status Kuota** (*Semua / Tersedia / Penuh*), tombol **Reset Filter**, deteksi pratinjau **Bentrok Jadwal**, dan panel detail/aksi **Ambil** / **Batalkan** (`POST /api/krs/items`) serta modal konfirmasi **Ajukan KRS** (`POST /api/krs/submit`).
2. **Jadwal Kuliah (`/mahasiswa/jadwal` — `src/app/(portal)/mahasiswa/jadwal/page.tsx`):**
   - Tabel jadwal terurut hari & jam dengan badge status KRS.
3. **Cetak KRS Formal A4 (`/mahasiswa/cetak-krs` — `src/app/(portal)/mahasiswa/cetak-krs/page.tsx` & `PrintKrsButton.tsx`):**
   - Kartu resmi dengan garis atas crimson `#8C1515`, kop akademik serif, kotak biodata `#F5F4F0`, tabel mata kuliah dengan `tabular-nums`, ringkasan total/batas/sisa SKS, kolom tanda tangan Dosen Wali & Mahasiswa, serta `@media print` A4 portrait.

### 3.4 Portal Dosen Wali
1. **Antrean Validasi KRS (`/dosen` — `src/components/dosen/ValidationQueue.tsx`):**
   - Filter tab status dengan jumlah dinamis (`Semua`, `Diajukan`, `Disetujui`, `Ditolak`, `Draft`) + kotak pencarian NPM/Nama mahasiswa bimbingan.
   - Dialog rincian mata kuliah per mahasiswa + aksi **Setujui** (`#147D6F`) dan **Tolak** (`#8C1515`) yang memanggil `POST /api/dosen/krs/[id_krs]/validate`.
2. **Laporan Bimbingan (`/dosen/laporan` — `src/app/(portal)/dosen/laporan/page.tsx`):**
   - Menggunakan `ReportsDashboard` terfilter khusus mahasiswa perwalian (`idDosenFilter`), mendukung pencarian, cetak, dan ekspor CSV.

### 3.5 Portal Admin Akademik
1. **Ringkasan (`/admin` — `src/app/(portal)/admin/page.tsx`):** Kartu metrik (`Total Dosen`, `Total Mahasiswa`, `Mata Kuliah`, `Kelas Dibuka`, `KRS Menunggu Validasi`) dengan aksen crimson/teal dan hover interaktif.
2. **Data Master (`/admin/master` — `MasterManager.tsx`, `DosenPanel.tsx`, `MahasiswaPanel.tsx`, `MataKuliahPanel.tsx`):** Tab CRUD Dosen, Mahasiswa (beserta pembuatan akun `pengguna` otomatis), dan Mata Kuliah via `/api/admin/*`.
3. **Kelas & Jadwal (`/admin/kelas` — `KelasManager.tsx`):** Pembukaan dan pengelolaan jadwal kelas paralel, ruang, dosen pengampu, dan kuota peserta.
4. **Laporan Akademik (`/admin/laporan` — `ReportsDashboard.tsx`):** 3 tab laporan (*Rekap SKS Mahasiswa*, *Peserta & Kuota Kelas*, *Persetujuan Dosen Wali*), pencarian, paginasi, dialog daftar peserta kelas, cetak laporan, dan unduh CSV (`/api/reports/*`).

---

## 4. Aksesibilitas & Print Rules

- Semua kontrol interaktif dapat diakses via keyboard (`focus-visible` ring crimson, `Escape` menutup popover/modal).
- Kontras teks memenuhi rasio keterbacaan WCAG AA pada permukaan `#FFFFFF`, `#F5F4F0`, `#F7F7F7`, dan `#8C1515`.
- Elemen navigasi, filter, dan tombol aksi wajib disembunyikan saat pencetakan (`print:hidden`) agar output A4 bersih.
