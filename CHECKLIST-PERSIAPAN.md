# Checklist Persiapan Pre-Build — Puro

> **Tujuan:** Daftar kerja konkret yang wajib diberesin Fit & tim **sebelum dan sambil** AI Coding Agent mulai membangun kode Puro, agar peluncuran ke Google Play Store & operasional di Purworejo mulus tanpa macet di tengah jalan.  
> **Referensi Utama:** [PRD-Purworejo-Hub.md](./PRD-Purworejo-Hub.md)

---

## 1. Administrasi, Legalitas & Akun Eksternal *(Prioritas #1 — Mulai Minggu Ini!)*
> Bagian ini paling memakan waktu verifikasi pihak ketiga. Kerjakan paling duluan!

- [ ] **Buka Rekening Bank Khusus Puro** *(terpisah total dari rekening pribadi, untuk penampungan escrow Midtrans & transfer withdraw)*.
- [ ] **Buat NIB Perorangan di OSS (`oss.go.id`)** — *Gratis (Rp0), ±15 menit jadi*; mempermudah lolos verifikasi Midtrans Production & meningkatkan kepercayaan UMKM.
- [ ] **Daftar Akun Midtrans:**
  - [ ] Aktifkan **Midtrans Sandbox** *(langsung bisa dipakai AI Agent untuk coding & testing)*.
  - [ ] Ajukan verifikasi **Midtrans Production** (siapkan KTP, NPWP, NIB, foto rekening khusus, dan link Landing Page).
  - [ ] Pastikan aktivasi **QRIS** (MDR 0% untuk nominal ≤ Rp100rb/Rp500rb sesuai kategori), E-Wallet, dan Virtual Account.
- [ ] **Daftar Akun Google Play Console** *(~Rp400.000 / \$25 sekali bayar)* — wajib punya kartu debit/kredit berlogo Visa/Mastercard (Jago/Blu/Jenius bisa).
- [ ] **Beli Domain Resmi** *(misal `puro.id` atau `puroapp.id`, ~Rp200rb–Rp250rb/tahun)* + buat email resmi (misal `halo@puro.id`).
- [ ] **Siapkan 1 Nomor SIM / WhatsApp Resmi Khusus Puro:**
  - [ ] Dipakai untuk CS Admin & dihubungkan ke **WhatsApp Cloud API Resmi (Meta)** untuk *Reverse WA Verification* (pesan masuk Rp0, resmi, anti-banned).
- [ ] **Buat Firebase Project (Gratis / Spark Plan):**
  - [ ] Aktifkan **Firebase Cloud Messaging (FCM)** untuk push notification 3 app.
  - [ ] Aktifkan **Google Sign-In** (OAuth Android SHA-1/SHA-256) untuk login 1-klik Rp0.

---

## 2. Audit & Kesiapan Server (Server Kakaknya Teman)
- [ ] **Konfirmasi Spesifikasi Server:** Minimal 4 vCPU, 8–16 GB RAM, 100 GB SSD/NVMe *(cukup untuk API, Web, PostgreSQL+PostGIS, Redis, MinIO, dan OSRM Jawa Tengah)*.
- [ ] **Konfirmasi IP Publik Statis & Akses SSH** untuk tim teknis.
- [ ] **Konfirmasi Kestabilan Listrik & Internet** *(kalau server rumahan, pastikan pakai **UPS** biar nggak mati mendadak pas listrik padam)*.
- [ ] **Install Docker & Docker Compose** di server.
- [ ] **Setup Subdomain & HTTPS (Caddy / Nginx + Let's Encrypt):**
  - [ ] `puro.id` → Landing Page & Web Admin
  - [ ] `api.puro.id` → Production API
  - [ ] `staging-api.puro.id` → Staging/Testing API *(pisah database dari Production!)*
- [ ] **Setup Backup Otomatis Harian Database PostgreSQL** ke cloud luar gratis/murah (misal **Cloudflare R2** free tier 10 GB atau Google Drive) — *nyawa data saldo UMKM & Driver!*
- [ ] **Unduh Peta Pulau Jawa/Jateng (`.osm.pbf` dari Geofabrik)** untuk engine routing lokal **OSRM** (Rp0 biaya API jarak/ongkir).

---

## 3. Kitab Panduan & Aset Desain untuk AI Coding Agent *(Sebelum Mulai Ngoding)*
- [ ] **Review & Sepakati [PRD-Purworejo-Hub.md](./PRD-Purworejo-Hub.md)** bersama seluruh teman satu tim (pastikan semua setuju soal komisi 5%, driver 10%, kliring H+1–H+2 hari kerja, dan zona Wave 1).
- [ ] **Buat `AGENTS.md` di Root Repo:** Berisi aturan keras untuk AI Agent (aturan Monorepo, wajib double-entry ledger + row locking, wajib validasi Zod, wajib pakai token `ui-softy`).
- [ ] **Kunci Skema Database (`schema.prisma`) & State Machine Order:** Pastikan nama tabel, kolom (`pending_balance` vs `available_balance`), dan alur status order terkunci sebelum bikin kode UI.
- [ ] **Kunci Daftar Layar (*Screen Flow*)** untuk `buyer-app`, `merchant-app`, `driver-app`, dan `web-admin`.
- [ ] **Buat Aset Visual Branding (`Softy × Purworejo`):**
  - [ ] Logo utama original terinspirasi ikon Purworejo (Bedug Pendowo / Manggis + inisial `P` + wordmark `puro`) — **bukan lambang resmi Pemkab**.
  - [ ] **3 Varian Icon Play Store (`512×512 px`):** Pembeli (Hijau Purworejo `#1F8A5B`), Merchant (Ungu Manggis `#6D3BB3`), Driver (Kuning Emas `#F6C945`).
  - [ ] **Feature Graphic Play Store (`1024×500 px`)** & Splash Screen untuk masing-masing app.

---

## 4. SOP Operasional, Legalitas Aplikasi & Pembagian Peran Tim
- [ ] **Tentukan Pembagian Peran Tim Internal:**
  - [ ] PIC Tech & AI Agent (kelola repo, server, build Play Store)
  - [ ] PIC Keuangan & Admin (konfirmasi batch settlement Midtrans & transfer withdraw hari kerja)
  - [ ] PIC Rekrutmen & Pendampingan UMKM
  - [ ] PIC Rekrutmen & Koordinasi Driver
  - [ ] PIC CS & Media Sosial
- [ ] **Siapkan Dokumen Kebijakan Wajib Google Play Store (Dipasang di Landing Page):**
  - [ ] Halaman **Kebijakan Privasi (*Privacy Policy*)** — `/privacy`
  - [ ] Halaman **Syarat & Ketentuan (*Terms of Service*)** — `/terms`
  - [ ] Halaman **Permintaan Hapus Akun (*Account Deletion*)** — `/delete-account`
- [ ] **Susun SOP & Perjanjian Singkat Mitra (1 Halaman Jelas):**
  - [ ] **SOP UMKM:** Komisi 5%, pencairan H+1–H+2 hari kerja, harga di app disarankan sama dengan warung, aturan stok habis/penolakan order.
  - [ ] **SOP Driver:** Potongan 10%, batas COD Rp50.000, aturan saldo deposit, tanggung jawab makanan tumpah/rusak di jalan, daftar barang terlarang di PuroKirim (barang ilegal, hewan hidup, uang tunai, barang pecah belah tanpa packing, nilai > Rp500rb).
  - [ ] **SOP Pembeli:** Pembatalan otomatis terkunci begitu UMKM klik *Terima*; blokir COD otomatis jika batal sepihak 2x.
- [ ] **Tentukan Jadwal Tetap Operasional Harian:**
  - [ ] Jam layanan CS Admin (misal 08.00–21.00 WIB).
  - [ ] Jam proses *Batch Settlement & Transfer Withdraw* (misal Senin–Jumat pukul 15.00–17.00 WIB).

---

## 5. Validasi Lapangan & Strategi *Cold-Start* Purworejo *(Jalan Paralel Sambil Coding)*
- [ ] **Survei Cepat (Validasi 5 UMKM + 5 Calon Driver):** Pastikan mereka nyaman dengan skema komisi 5%, potongan driver 10%, dan kliring non-tunai H+1–H+2 hari kerja.
- [ ] **Rekrut Awal 25–40 UMKM Pilot** di koridor **Purworejo Kota – Banyuurip – Bayan – Kutoarjo**:
  - [ ] Kumpulkan nama warung, titik koordinat, daftar menu + harga, dan foto makanan/produk asli (bantu fotoin kalau perlu biar tampilan app langsung menggugah selera!).
- [ ] **Rekrut Awal 15–25 Calon Driver Pilot:**
  - [ ] Kumpulkan data KTP, SIM C, STNK, dan masukkan ke 1 grup WA **Driver Puro Kloter 1**.
- [ ] **Siapkan 20+ Email Tester Google Play (Syarat Wajib 14 Hari Closed Testing):**
  - [ ] Daftarkan email Gmail tim, teman, UMKM pilot, dan driver pilot agar begitu aplikasi selesai, proses testing 14 hari bisa langsung jalan tanpa nunggu nyari tester!
- [ ] **Siapkan Akun Demo Reviewer Google Play:** 1 akun Pembeli, 1 akun Merchant terverifikasi, 1 akun Driver terverifikasi (bisa login tanpa terkunci verifikasi WA) + rekam video pendek demo *Background Location* khusus App Driver.
- [ ] **Buat Media Sosial & Materi Promosi Lokal:**
  - [ ] Akun Instagram & TikTok resmi (`@puro.purworejo`).
  - [ ] Desain stiker *"Tersedia di Puro — Pesan Antar / Ambil Sendiri"* untuk ditempel di kaca/gerobak UMKM pilot.

---

## 6. Ringkasan Estimasi Modal Awal (Non-Server)

| Item | Estimasi Biaya | Sifat |
| :--- | :--- | :--- |
| Server + OSRM Peta + Database + MinIO | **Rp0** *(server kakaknya teman)* | Rutin |
| Login Google Sign-In + Reverse WA Verification (Meta Cloud API) | **Rp0** | Rutin |
| NIB Perorangan (OSS) | **Rp0** | Sekali |
| Pendaftaran Midtrans (QRIS ≤ Rp100rb/Rp500rb = MDR 0%) | **Rp0** | Sekali |
| Akun Google Play Developer Console | **~Rp400.000** (\$25) | Sekali bayar selamanya |
| Domain `.id` / `.com` | **~Rp200.000 – Rp250.000** | Per tahun |
| Kartu SIM / Masa Aktif Nomor WA Resmi CS | **~Rp20.000 – Rp50.000** | Per bulan |
| Cetak Stiker Logo untuk 30 UMKM Pilot *(opsional, sangat efektif)* | **~Rp100.000 – Rp200.000** | Sekali (Promo awal) |
| **Total Estimasi Awal** | **± Rp750.000 – Rp900.000** | *(Bisa patungan tim!)* |
