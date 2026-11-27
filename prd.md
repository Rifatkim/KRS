# Product Requirements Document (PRD)
# Sistem KRS (Kartu Rencana Studi) Kampus

- **Versi:** 1.1
- **Tanggal:** 2026-11-27
- **Status:** Final (Siap Review Persetujuan)
- **Sumber Acuan:** [SBD_M3_Kelompok 3.pdf](file:///d:/KULIAH/Semester_5/SBD/WEB/SBD_M3_Kelompok%203.pdf) — *Perancangan Basis Data Sistem KRS Kampus* (Kelompok 3: Alina Prafasya Laili, Muhamad Adib Ilman Mubarok, Muhammad Rifat Hakim, Hanif Nurrifky)
- **Target Platform:** Web Fullstack (Next.js App Router + Neon Serverless PostgreSQL)

---

## 1. Ringkasan Eksekutif (TL;DR)

**Sistem KRS Kampus** adalah aplikasi web berbasis basis data relasional 3NF untuk mendigitalisasi alur pengisian, validasi, pencetakan, dan pelaporan Kartu Rencana Studi (KRS) mahasiswa. Sistem melayani tiga peran pengguna—**Admin Akademik**, **Dosen Wali**, dan **Mahasiswa**—dan dibangun secara konsisten di atas **7 tabel inti** dari laporan M3 (`Pengguna`, `Dosen`, `Mahasiswa`, `Mata_Kuliah`, `Kelas`, `KRS`, `Detail_KRS`).

Keunggulan inti sistem terletak pada **integritas transaksi KRS berbasis PostgreSQL (`SELECT ... FOR UPDATE`)** yang mencegah perebutan kursi terakhir melebihi kuota, mendeteksi bentrok jadwal (`hari` + `jam_mul`–`jam_sel`) secara otomatis, membatasi total SKS berdasarkan IPS mahasiswa, serta mempercepat alur persetujuan dosen wali dan pencetakan kartu KRS.

---

## 2. Konteks, Masalah, dan Batas Sistem

### 2.1 Masalah yang Diselesaikan (Dari Laporan M3)
Berdasarkan analisis kebutuhan pada dokumen perancangan M3:
1. **Pengisian KRS manual dan antre:** Proses tatap muka/kertas menyulitkan mahasiswa dan staf saat periode KRS dibuka.
2. **Kuota kelas tidak sinkron:** Tanpa penguncian tingkat baris (*row-level locking*), dua mahasiswa dapat mengambil kursi terakhir secara bersamaan sehingga kelas kelebihan peserta (`terisi > kuota`).
3. **Jadwal bentrok baru ketahuan belakangan:** Mahasiswa baru menyadari tabrakan hari dan jam kuliah setelah formulir dikumpulkan.
4. **Batas SKS dihitung manual:** Rawan salah hitung terhadap jatah SKS yang ditentukan oleh IPS semester sebelumnya.
5. **Persetujuan dosen wali lambat:** Tidak ada antrean terstruktur untuk memeriksa, menyetujui, atau menolak KRS mahasiswa bimbingan.

### 2.2 Batas Sistem (Scope Boundary)
Sesuai Bagian 2 dokumen M3:
- **Di dalam batas sistem:** Pengelolaan data master & jadwal kelas, pengisian KRS oleh mahasiswa, validasi atomik (kuota, bentrok jadwal, batas SKS), pengajuan & persetujuan KRS oleh dosen wali, cetak Kartu KRS dan jadwal kuliah, serta pembuatan laporan & info kuota.
- **Di luar batas sistem:** Pengelolaan nilai/KHS, pembayaran UKT/keuangan, dan pencatatan presensi kuliah. Nilai `IPS` mahasiswa diinput pada master data `Mahasiswa` hanya sebagai data pembatas SKS.

---

## 3. Target Pengguna & Kebijakan Login

### 3.1 Peran Pengguna
| Peran (`role`) | Entitas Terkait | Kebutuhan Utama |
|---|---|---|
| **Admin Akademik (`admin`)** | `Pengguna` | Mengelola data master pengguna, dosen, mahasiswa, dan mata kuliah; membuka kelas beserta jadwal dan kuota; memantau seluruh laporan akademik. |
| **Dosen Wali (`dosen`)** | `Pengguna`, `Dosen` | Melihat daftar KRS mahasiswa bimbingannya (`Mahasiswa.id_dosen`), meninjau mata kuliah yang diambil, menyetujui atau menolak KRS, dan melihat laporan persetujuan. |
| **Mahasiswa (`mahasiswa`)** | `Pengguna`, `Mahasiswa` | Melihat sisa kuota kelas dan batas SKS berdasarkan IPS, mengisi/mengubah KRS secara valid, mengajukan KRS ke dosen wali, serta mencetak Kartu KRS dan jadwal kuliah. |

### 3.2 Kebijakan Autentikasi & Login
Sesuai kebutuhan sistem kampus dan skema tabel `Pengguna`:
- **Tidak ada registrasi publik mandiri:** Seluruh akun pengguna dibuat/dikelola oleh Admin Akademik agar setiap akun terhubung sah ke data `Dosen` atau `Mahasiswa`.
- **Login Mahasiswa:** Menggunakan **NPM (`Mahasiswa.nim`, `VARCHAR(10)`)** sebagai identifier (`Pengguna.username = Mahasiswa.nim`) + kata sandi (`Pengguna.password`).
- **Login Dosen Wali:** Menggunakan **ID Dosen / NIDN (`Dosen.nidn` atau kode ID dosen)** sebagai identifier (`Pengguna.username`) + kata sandi.
- **Login Admin / Staff Akademik:** Menggunakan **ID Staff** (`Pengguna.username`) + kata sandi.
- **Antarmuka Login:** Satu halaman login terpadu dengan label identifier **`NPM / ID Dosen / ID Staff`** dan **`Kata Sandi`**.

> **Keputusan Autentikasi (Terkonfirmasi):** Seluruh peran (Mahasiswa, Dosen, dan Staff Akademik) login menggunakan identifier masing-masing beserta kata sandi yang diverifikasi terhadap hash `pengguna.password` (`bcryptjs`), menjaga konsistensi penuh dengan tabel `Pengguna` pada laporan M3 dan standar keamanan aplikasi web. Untuk kebutuhan demo dan pengujian, disediakan akun *seed* siap pakai.

---

## 4. Arsitektur Data (Konsisten 7 Tabel Laporan M3)

Seluruh struktur basis data mempertahankan **tepat 7 tabel ternormalisasi (3NF)** sesuai Bagian 7–9 laporan M3, dengan penyesuaian dialek tipe data ke **PostgreSQL (Neon)** dan penamaan `snake_case` huruf kecil agar portabel di PostgreSQL.

> **Catatan Konsistensi Dokumen M3:** Diagram visual pada Bagian 11 laporan M3 (4 entitas sederhana) diperlakukan sebagai ilustrasi awal; sumber kebenaran implementasi adalah **pemetaan 7 relasi 3NF pada Bagian 6, 7, 8, dan 9**.

### 4.1 Daftar 7 Tabel Inti
| No | Tabel | Primary Key | Foreign Key | Kolom Lengkap |
|---:|---|---|---|---|
| 1 | `pengguna` | `id_user` | — | `id_user`, `nama`, `username` *(UNIQUE: NPM / NIDN / ID Staff)*, `password`, `role` (`'admin' \| 'dosen' \| 'mahasiswa'`) |
| 2 | `dosen` | `id_dosen` | `id_user → pengguna(id_user)` | `id_dosen`, `nidn` *(UNIQUE)*, `nama`, `id_user` |
| 3 | `mahasiswa` | `nim` (`VARCHAR(10)`) | `id_dosen → dosen(id_dosen)`, `id_user → pengguna(id_user)` | `nim`, `nama`, `prodi`, `smt`, `ips`, `id_dosen`, `id_user` |
| 4 | `mata_kuliah` | `kd_mk` (`VARCHAR(10)`) | — | `kd_mk`, `nm_mk`, `sks`, `smt` |
| 5 | `kelas` | `id_kelas` | `kd_mk → mata_kuliah(kd_mk)`, `id_dosen → dosen(id_dosen)` | `id_kelas`, `kd_mk`, `id_dosen`, `hari`, `jam_mul`, `jam_sel`, `ruang`, `kuota`, `terisi` |
| 6 | `krs` | `id_krs` | `nim → mahasiswa(nim)` | `id_krs`, `nim`, `periode` *(UNIQUE bersama `nim`)*, `tgl`, `tot_sks`, `status` (`'draft' \| 'diajukan' \| 'disetujui' \| 'ditolak'`) |
| 7 | `detail_krs` | `(id_krs, id_kelas)` | `id_krs → krs(id_krs)`, `id_kelas → kelas(id_kelas)` | `id_krs`, `id_kelas`, `status` (`'aktif' \| 'batal'`) |

### 4.2 Aturan Batas SKS per IPS (Konfigurasi Aplikasi)
Sesuai catatan Bagian 10 laporan M3 (*"sebaiknya disimpan sebagai tabel atau konfigurasi, bukan ditulis langsung di kode"*), agar jumlah tabel di database tetap tepat **7 tabel**, aturan batas SKS disimpan sebagai **konfigurasi terstruktur** (`src/config/sks-rules.ts`):

| Rentang IPS | Maksimal SKS Diambil |
|---|---|
| `IPS >= 3.00` | `24 SKS` |
| `2.50 <= IPS < 3.00` | `21 SKS` |
| `2.00 <= IPS < 2.50` | `18 SKS` |
| `IPS < 2.00` | `15 SKS` |

*(Catatan: Untuk mahasiswa semester 1 atau jika `IPS = 0.00` sebagai mahasiswa baru, dapat ditetapkan paket default `20 SKS` atau mengikuti rentang konfigurasi—dapat diubah di satu file config).*

---

## 5. Alur Pengguna & State Machine KRS

### 5.1 Siklus Status KRS (`KRS.status`)
```mermaid
stateDiagram-v2
    [*] --> draft: Mahasiswa mulai isi KRS periode aktif
    draft --> draft: Tambah / batalkan kelas (terisi & tot_sks diperbarui atomik)
    draft --> diajukan: Mahasiswa klik Ajukan KRS (min. 1 kelas aktif)
    diajukan --> disetujui: Dosen Wali menyetujui (KRS terkunci, siap cetak)
    diajukan --> ditolak: Dosen Wali menolak
    ditolak --> draft: Mahasiswa revisi pilihan kelas
    ditolak --> diajukan: Mahasiswa ajukan ulang setelah revisi
```

### 5.2 Alur Transaksi Pengisian KRS (Proses 3.0)
Saat mahasiswa menyimpan/mengubah pilihan kelas pada KRS periode aktif, seluruh operasi dijalankan dalam **1 transaksi PostgreSQL (`BEGIN` ... `COMMIT`/`ROLLBACK`)**:
1. Kunci baris `KRS` milik mahasiswa terkait (atau buat `KRS` berstatus `'draft'` jika belum ada untuk `periode` aktif). Tolak jika `KRS.status === 'disetujui'` atau `'diajukan'` (harus berstatus `'draft'` atau `'ditolak'`).
2. Urutkan daftar `id_kelas` target secara menaik (`ORDER BY id_kelas ASC`) untuk mencegah *deadlock*.
3. Jalankan `SELECT ... FROM kelas WHERE id_kelas = ANY(...) ORDER BY id_kelas ASC FOR UPDATE`.
4. Untuk kelas baru yang ditambahkan:
   - Pastikan kuota tersedia (`terisi < kuota`). Jika penuh → `ROLLBACK` dengan error `QUOTA_EXCEEDED`.
   - Pastikan mahasiswa tidak mengambil dua kelas berbeda dengan `kd_mk` yang sama dalam `KRS` yang sama → `ROLLBACK` dengan `DUPLICATE_COURSE`.
   - Cek bentrok jadwal terhadap seluruh kelas aktif pada `KRS` tersebut: `hari` sama dan interval waktu tumpang tindih (`jam_mul_baru < jam_sel_lama AND jam_mul_lama < jam_sel_baru`) → `ROLLBACK` dengan `SCHEDULE_CONFLICT`.
5. Hitung ulang total SKS seluruh `detail_krs` berstatus `'aktif'` dan bandingkan dengan batas SKS dari `IPS` mahasiswa. Jika melebihi batas → `ROLLBACK` dengan `SKS_LIMIT_EXCEEDED`.
6. Simpan/perbarui `detail_krs` (`'aktif'` / `'batal'`), update `kelas.terisi` (`+1` untuk kelas baru diaktifkan, `-1` untuk kelas yang diubah ke `'batal'`), simpan `krs.tot_sks` & `krs.tgl`, lalu `COMMIT`.

---

## 6. Pemetaan 6 Proses DFD & 7 Output (User Stories & Functional Requirements)

### 6.1 Proses 1.0 — Kelola Data Master (Admin)
- **US-01:** Sebagai Admin Akademik, saya ingin mengelola data Pengguna, Dosen, Mahasiswa (termasuk `smt`, `ips`, dan `id_dosen` wali), serta Mata Kuliah agar sistem memiliki referensi data yang akurat.
- **FR-MST-01:** Admin dapat membuat, melihat, mengubah, dan menonaktifkan/menghapus data `Pengguna`, `Dosen`, `Mahasiswa`, dan `Mata_Kuliah`.
- **FR-MST-02:** Pembuatan data `Mahasiswa` atau `Dosen` otomatis membuat akun `Pengguna` terkait (`username = nim` untuk mahasiswa, `username = nidn` untuk dosen) dalam satu transaksi atomik agar relasi `id_user` selalu sinkron.
- **FR-MST-03:** Sistem memvalidasi penghapusan data master (mencegah penghapusan jika masih direferensikan oleh `Kelas` atau `KRS` aktif, dengan pesan error yang jelas).

### 6.2 Proses 2.0 — Kelola Kelas dan Jadwal (Admin)
- **US-02:** Sebagai Admin Akademik, saya ingin membuka kelas perkuliahan untuk tiap mata kuliah beserta dosen pengampu, hari, jam mulai–selesai, ruang, dan kuota.
- **FR-KLS-01:** Admin dapat CRUD `Kelas` (`kd_mk`, `id_dosen`, `hari`, `jam_mul`, `jam_sel`, `ruang`, `kuota`). Nilai `terisi` dikelola oleh sistem (inisial `0`, tidak diedit sembarangan di atas `kuota`).
- **FR-KLS-02:** Sistem memvalidasi `jam_sel > jam_mul` dan `kuota > 0`, serta memperingatkan/mencegah bentrok jadwal ruang atau dosen pada hari dan jam yang sama.

### 6.3 Proses 3.0 — Isi KRS & Informasi Kuota/Batas SKS (Mahasiswa — Output #7)
- **US-03:** Sebagai Mahasiswa, saya ingin melihat daftar kelas yang ditawarkan beserta sisa kuota dan jatah batas SKS saya, lalu memilih kelas tanpa khawatir jadwal bentrok atau salah hitung SKS.
- **FR-KRS-01:** Dashboard Mahasiswa menampilkan profil akademik (`NIM`, `Nama`, `Prodi`, `Semester`, `IPS`, `Dosen Wali`), **Batas Maksimal SKS**, **Total SKS Diambil**, serta sisa SKS yang masih tersedia (**Output #7**).
- **FR-KRS-02:** Katalog kelas yang ditawarkan menampilkan `kd_mk`, `nm_mk`, `sks`, `smt`, dosen pengampu, jadwal (`hari`, `jam_mul`–`jam_sel`, `ruang`), serta `kuota`, `terisi`, dan **sisa kuota** secara akurat (**Output #7**).
- **FR-KRS-03:** Mahasiswa dapat menambah kelas ke KRS atau membatalkan kelas (`Detail_KRS.status = 'batal'`) selama `KRS.status` bernilai `'draft'` atau `'ditolak'`.
- **FR-KRS-04:** Seluruh validasi kuota (`SELECT ... FOR UPDATE`), bentrok jadwal, duplikasi MK, dan batas SKS wajib dieksekusi di server dalam satu transaksi database.
- **FR-KRS-05:** Mahasiswa dapat menekan **Ajukan KRS** (`draft` / `ditolak` → `diajukan`) apabila minimal 1 kelas aktif telah dipilih.

### 6.4 Proses 4.0 — Validasi KRS (Dosen Wali)
- **US-04:** Sebagai Dosen Wali, saya ingin melihat daftar mahasiswa bimbingan beserta status KRS-nya dan menyetujui atau menolak pengajuan KRS dengan cepat.
- **FR-VAL-01:** Halaman Dosen Wali hanya menampilkan mahasiswa yang `Mahasiswa.id_dosen` sesuai dengan dosen yang sedang login (anti-IDOR).
- **FR-VAL-02:** Dosen Wali dapat membuka rincian kelas yang diambil mahasiswa bimbingan (`tot_sks`, `ips`, jadwal masing-masing kelas) untuk KRS berstatus `'diajukan'`.
- **FR-VAL-03:** Dosen Wali dapat memilih **Setujui** (`status → 'disetujui'`) atau **Tolak** (`status → 'ditolak'`).
- **FR-VAL-04:** KRS yang sudah `'disetujui'` tidak dapat diubah lagi oleh mahasiswa maupun divalidasi ulang secara tidak sah.

### 6.5 Proses 5.0 — Cetak Kartu KRS & Jadwal Kuliah (Mahasiswa — Output #2 & #3)
- **US-05:** Sebagai Mahasiswa, saya ingin melihat jadwal kuliah mingguan yang sudah tersusun rapi serta mencetak Kartu KRS resmi.
- **FR-CTK-01:** Halaman **Jadwal Kuliah Mahasiswa** menampilkan daftar kelas aktif pada KRS periode berjalan yang terurut berdasarkan hari dan jam mulai (**Output #3**).
- **FR-CTK-02:** Halaman **Cetak Kartu KRS** menyajikan dokumen formal berisi header kampus/periode, identitas mahasiswa (`NIM`, `Nama`, `Prodi`, `Semester`, `IPS`, `Dosen Wali`), tabel mata kuliah & kelas aktif, `Total SKS`, `Status Persetujuan`, dan area tanda tangan mahasiswa + dosen wali, siap cetak via `window.print()` / Save as PDF dengan styling `@media print` yang bersih (**Output #2**).

### 6.6 Proses 6.0 — Buat Laporan Akademik (Admin & Dosen Wali — Output #4, #5, #6)
- **US-06:** Sebagai Admin Akademik (dan Dosen Wali untuk bimbingannya), saya ingin melihat laporan rekap KRS, peserta kelas, dan status persetujuan untuk memantau kelancaran pengisian KRS.
- **FR-LAP-01 (Output #4):** **Laporan KRS & Rekap SKS per Mahasiswa** — filter per periode/prodi/status, menampilkan `NIM`, `Nama`, `Prodi`, `IPS`, `Batas SKS`, `Total SKS Diambil`, dan `Status KRS`.
- **FR-LAP-02 (Output #5):** **Laporan Peserta dan Kuota per Kelas** — menampilkan daftar kelas, `kuota`, `terisi`, `sisa kuota`, persentase keterisian, dan drill-down daftar mahasiswa berstatus `'aktif'` pada kelas tersebut.
- **FR-LAP-03 (Output #6):** **Laporan Persetujuan KRS oleh Dosen Wali** — menampilkan rekap per dosen wali (jumlah bimbingan total, sudah `'disetujui'`, menunggu `'diajukan'`, `'ditolak'`, serta belum mengajukan/`'draft'`).
- **FR-LAP-04:** Setiap laporan mendukung filter pencarian, paginasi, dan tombol cetak/ekspor CSV sederhana untuk kebutuhan demo dan evaluasi SBD.

---

## 7. Non-Functional Requirements (NFR)

### 7.1 Integritas & Konkurensi Data (NFR-DATA)
- **NFR-DATA-01:** Tidak boleh terjadi *overselling* kuota (`terisi > kuota`) meskipun dua atau lebih request pengisian KRS ke kelas yang sama masuk secara bersamaan (dibuktikan dengan uji konkurensi `SELECT ... FOR UPDATE`).
- **NFR-DATA-02:** `KRS.tot_sks` dan `Kelas.terisi` harus selalu konsisten dengan jumlah baris `Detail_KRS` berstatus `'aktif'`.
- **NFR-DATA-03:** Seluruh kunci asing (*foreign keys*) wajib memiliki indeks di PostgreSQL untuk menjaga performa `JOIN` pada laporan dan halaman jadwal.

### 7.2 Keamanan (NFR-SEC)
- **NFR-SEC-01:** Password di-hash menggunakan `bcryptjs` (cost factor ≥ 10/12). Tidak ada password plaintext di database atau log.
- **NFR-SEC-02:** Sesi login disimpan di cookie `httpOnly`, `sameSite: 'lax'`, `secure` (pada production HTTPS), ditandatangani dengan `AUTH_SECRET`.
- **NFR-SEC-03:** Validasi otorisasi peran (`admin`, `dosen`, `mahasiswa`) dan kepemilikan data (anti-IDOR) wajib dijalankan di sisi server pada setiap Server Action dan Route Handler.
- **NFR-SEC-04:** Seluruh query SQL terparameterisasi melalui ORM/driver; tidak ada penggabungan string input ke SQL.
- **NFR-SEC-05:** Kredensial database Neon (`DATABASE_URL`) hanya berada di server environment variables (`.env.local`), tidak pernah dikirim ke browser.

### 7.3 Usability & Performa (NFR-USA & NFR-PERF)
- **NFR-USA-01:** Antarmuka responsif untuk layar desktop maupun mobile, berbahasa Indonesia yang jelas, dengan pesan error validasi spesifik (mis. *"Jadwal bentrok dengan Pemrograman Web (Senin 08:00–10:00)"* atau *"Total SKS (25) melebihi batas SKS Anda (24 SKS untuk IPS 3.45)"*).
- **NFR-PERF-01:** Halaman daftar kelas, jadwal, dan laporan memuat data dalam waktu ≤ 2 detik dengan paginasi yang terukur dan connection pooling Neon.

---

## 8. Scope & Prioritas (MoSCoW)

### Must Have (MVP Tugas Mata Kuliah SBD)
- Autentikasi login berbasis NPM (Mahasiswa) & ID (Dosen/Staff) dengan sesi terenkripsi dan RBAC 3 role.
- Skema PostgreSQL Neon tepat 7 tabel sesuai laporan M3 + seed data demo realistis (Admin, 2+ Dosen Wali, beberapa Mahasiswa dengan variasi IPS, Mata Kuliah, dan Kelas).
- Proses 1.0: CRUD Data Master (Pengguna, Dosen, Mahasiswa, Mata Kuliah) oleh Admin.
- Proses 2.0: CRUD Kelas & Jadwal oleh Admin.
- Proses 3.0: Pengisian & pembatalan kelas KRS Mahasiswa dalam transaksi atomik (`SELECT ... FOR UPDATE`, cek bentrok, cek batas SKS, cek duplikasi MK) + ajukan KRS.
- Proses 4.0: Validasi KRS (Setujui / Tolak) oleh Dosen Wali untuk mahasiswa bimbingannya.
- Proses 5.0: Tampilan Jadwal Kuliah & Cetak Kartu KRS siap print (`@media print`).
- Proses 6.0: 3 Laporan utama (Rekap SKS Mahasiswa, Peserta & Kuota Kelas, Persetujuan Dosen Wali) + Info Sisa Kuota & Batas SKS.

### Should Have
- Ekspor CSV pada laporan peserta kelas dan rekap KRS.
- Pengujian otomatis / skrip simulasi *race condition* dua mahasiswa memperebutkan 1 kursi terakhir untuk pembuktian demo SBD.

### Could Have
- Filter periode akademik (mis. `2026/2027-1`, `2026/2027-2`) dengan selector periode aktif.

### Won't Have (Out of Scope Sesuai Batas Sistem M3)
- Nilai/KHS dan transkrip nilai.
- Modul pembayaran UKT/tagihan.
- Modul presensi / absensi perkuliahan.
- Integrasi SSO kampus eksternal atau payment gateway.

---

## 9. Keputusan Desain yang Ditolak & Alasannya

1. **Menambah tabel ke-8 untuk aturan batas SKS atau tabel pembayaran/absensi**
   - *Alasan ditolak:* Pengguna menetapkan konsistensi mutlak terhadap **7 tabel laporan M3** dan batas sistem pada Bagian 2 (pembayaran & presensi di luar batas sistem). Aturan batas SKS ditempatkan di konfigurasi aplikasi sesuai opsi yang diizinkan Bagian 10 laporan M3.
2. **Menggunakan gambar ERD Bagian 11 (4 entitas) sebagai skema database**
   - *Alasan ditolak:* Bagian 11 belum memiliki `Pengguna` (autentikasi/role), `Dosen`, dan `Kelas` (jadwal/kuota). Pemetaan 7 tabel pada Bagian 7 & 9 jauh lebih lengkap dan sudah ternormalisasi 3NF.
3. **Menggunakan `neon()` HTTP stateless driver untuk transaksi KRS**
   - *Alasan ditolak:* Transaksi `SELECT ... FOR UPDATE` membutuhkan koneksi stateful multi-step dalam satu transaksi (`BEGIN` → cek kondisional → `UPDATE` → `COMMIT`/`ROLLBACK`). Harus memakai `@neondatabase/serverless` `Pool` (WebSocket).
4. **Menggunakan `CHAR(8)` ketat pada PostgreSQL untuk `nim` dan `kd_mk`**
   - *Alasan ditolak:* Di PostgreSQL, tipe `CHAR(8)` melakukan *right blank-padding* (menambah spasi di akhir string bila panjangnya < 8 karakter) yang berisiko memicu mismatch perbandingan string. Menggunakan `VARCHAR(10)` tetap mendukung penuh format 8 karakter pada laporan M3 (`50424933`, `AK045216`) sekaligus aman untuk variasi panjang kode.
