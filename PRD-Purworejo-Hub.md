# Product Requirements Document (PRD) — Puro

> **Versi:** 1.0 (Baseline MVP — Siap Eksekusi Tim & AI Coding Agent)  
> **Tanggal:** 30 Desember 2026  
> **Pemilik Produk:** Fito & Tim Puro  
> **Target Wilayah:** Khusus Kabupaten Purworejo, Jawa Tengah  
> **Target Platform:** Google Play Store (3 Aplikasi Android) + Web Admin & Landing Page  
> **Identitas Visual:** Preset `Softy` adaptasi Palet Khas Purworejo (Hijau Purworejo · Ungu Manggis Kaligesing · Kuning Emas)

---

## 1. Ringkasan Eksekutif & Visi Produk

### 1.1 Latar Belakang & Masalah
UMKM kuliner dan toko ritel di Kabupaten Purworejo menghadapi kendala utama saat ingin memperluas jangkauan penjualan secara digital:
1. **Komisi aplikasi besar terlalu tinggi (20%–30%)**, memaksa UMKM menaikkan harga jual di aplikasi sehingga pembeli enggan bertransaksi.
2. **Akses lapangan kerja fleksibel bagi kurir/driver lokal** masih terbatas dan terkena potongan ongkir 15%–20% di platform nasional.
3. **Banyak UMKM lokal belum terdigitalisasi**, sementara pembeli di Purworejo membutuhkan satu platform lokal yang ramah, murah, cepat, dan mendukung belanja antar (*delivery*), ambil sendiri (*self-pickup*), maupun kirim barang antar titik.

### 1.2 Visi & Nilai Jual Utama (USP)
**Puro** adalah super-app lokal khusus Purworejo yang menghubungkan **Pembeli**, **UMKM**, dan **Driver lokal** dengan prinsip **ekonomi gotong royong yang adil**:
- **Ramah UMKM:** Komisi hanya **5%** (jauh di bawah kompetitor 20%–30%), sehingga harga menu/barang tetap bersahabat seperti beli langsung di toko.
- **Adil untuk Driver:** Driver membawa pulang **90% ongkir** (potongan platform hanya **10%**).
- **Lengkap sejak Hari Pertama:** Order Makanan, Order Barang UMKM (Delivery & Self-Pickup), dan Kirim Paket Titik-ke-Titik dalam satu ekosistem lokal.
- **100% Fokus Purworejo:** Layanan, peta, promo, dan dukungan pelanggan khusus warga Purworejo.

---

## 2. Arsitektur Ekosistem Aplikasi

Mengadopsi pola arsitektur industri (Grab/Gojek) agar izin sistem Android (*especially Background GPS Location*) patuh terhadap kebijakan ketat Google Play Store, namun dibangun dalam **1 codebase monorepo** agar efisien bagi tim kecil & AI Agent:

| # | Produk | Pengguna Utama | Platform / Distribusi | Fokus & Izin Khusus |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Puro** | Pembeli / Warga Purworejo | Android (Play Store) *(siap iOS)* | Eksplorasi UMKM, belanja makanan/barang, kirim paket, checkout Midtrans/COD, live tracking, in-app chat. Hanya butuh *Foreground Location*. |
| 2 | **PuroMitra** | Pemilik / Kasir UMKM | Android (Play Store) *(siap iOS)* | Kelola toko & katalog, terima/tolak order real-time (ringtone alert), verifikasi Self-Pickup, dompet saldo & withdraw, laporan omzet. |
| 3 | **PuroDriver** | Mitra Driver / Kurir | Android (Play Store) *(siap iOS)* | Toggle Online/Offline, **Background GPS Location**, terima order auto-offer (timer 30 detik), navigasi rute, bukti foto antar, dompet & deposit COD. |
| 4 | **Puro Web (Admin + Landing Page)** | Tim Internal Admin & Publik | Web (Next.js) | **Landing Page** gaya `Softy` (unduh app + daftar mitra) & **Dashboard Admin** (verifikasi mitra, geofencing, tarif/komisi, live dispatch fallback, antrean withdraw). |

---

## 3. Ruang Lingkup Layanan (MVP vs Fase Lanjutan)

### 3.1 Fase 1 (MVP — Rilis Pertama Play Store)
1. **PuroFood (Order Makanan & Minuman):**
   - Pesan makanan/minuman dari warung, kafe, dan kuliner UMKM Purworejo.
   - Mendukung **Delivery Driver** dan **Self-Pickup** (pesan & bayar di app, ambil sendiri tanpa antre).
2. **PuroMart (Order Barang & Toko UMKM):**
   - Belanja kebutuhan harian, sembako, oleh-oleh khas Purworejo, fashion, apotek/toko lokal.
   - Mendukung **Delivery Driver** dan **Self-Pickup**.
3. **PuroKirim (Kirim Paket / Barang Titik-ke-Titik):**
   - Pengiriman barang instan antar lokasi di wilayah Purworejo (ala GrabExpress), misalnya kirim dokumen, makanan rumahan, atau paket belanjaan.
   - Mendukung input titik jemput, titik antar, nama & kontak pengirim/penerima, jenis & estimasi berat barang (maksimal muatan motor, misal ≤ 20 kg), serta foto bukti serah-terima.

### 3.2 Fase 2 (Ekspansi Pasca-MVP)
- **PuroRide (Ojek Penumpang)** — setelah kesiapan regulasi & skema asuransi perjalanan.
- **Payout Otomatis via Midtrans IRIS API** (setelah badan usaha PT/CV & volume transaksi memadai).
- **Ekspansi Zona Geofencing** ke seluruh 16 kecamatan Kabupaten Purworejo.
- **Sistem Voucher, Poin Loyalitas, & Promo Subsidi Ongkir** terotomasi.
- **Rilis iOS App Store** (langsung compile dari codebase Expo React Native yang sama).

---

## 4. Fitur Detail per Aplikasi (Functional Requirements)

### 4.1 App 1: Puro (Pembeli)
- **Autentikasi & Profil (Rp0 Biaya OTP):**
  - Login/daftar utama 1-klik via **Google Sign-In** (gratis tanpa batas di Android) + fallback **Email & Password / Email OTP**.
  - **Verifikasi Nomor WhatsApp Rp0 (*Reverse WA Verification*):** Dilakukan 1x saat melengkapi profil atau mengaktifkan COD — user klik tombol *"Verifikasi via WhatsApp"* yang membuka WA menuju nomor resmi Puro dengan kode unik siap kirim (misal `VERIFIKASI PURO-48291`). Pesan masuk (*user-initiated*) di **WhatsApp Cloud API Resmi (Meta)** gratis 100%, anti-banned, dan langsung memverifikasi akun via webhook dalam 1–2 detik.
  - Manajemen banyak alamat tersimpan (Rumah, Kantor, Kampus) dengan pin peta akurat + catatan patokan alamat.
- **Beranda & Eksplorasi (Gaya `Softy`):**
  - Validasi otomatis geofencing Purworejo berdasarkan lokasi pengguna.
  - 3 kartu layanan utama (*PuroFood*, *PuroMart*, *PuroKirim*), banner promo, kategori cepat (Kuliner, Minuman, Sembako, Oleh-oleh, dll), dan daftar UMKM terdekat + rating tertinggi.
  - Pencarian global berdasarkan nama toko atau nama menu/produk + filter (Buka Sekarang, Terdekat, Mendukung Self-Pickup, Harga).
- **Halaman Toko & Keranjang:**
  - Info toko (status buka/tutup, jarak, estimasi waktu, rating, alamat).
  - Katalog produk dengan foto, deskripsi, stok, dan pilihan varian/topping (misal level pedas, ukuran).
  - Catatan khusus per item (misal *"tanpa sambal"*).
  - Keranjang mendukung 1 toko per transaksi (mencegah logika multi-pickup yang rumit di MVP).
- **Checkout & Pembayaran:**
  - Toggle **Antar Driver (Delivery)** vs **Ambil Sendiri (Self-Pickup)**.
  - Rincian biaya transparan: Subtotal Produk + Ongkir *(Rp0 jika Self-Pickup)* + Biaya Layanan Aplikasi *(Rp2.000 Delivery / Rp1.000 Self-Pickup — configurable)*.
  - Pilih metode bayar: **Non-Tunai (Midtrans Snap: QRIS, E-Wallet, Virtual Account)** atau **Tunai/COD** *(hanya muncul jika total transaksi ≤ batas maksimal COD, default Rp50.000, dan tidak berlaku untuk Self-Pickup berisiko)*.
- **Pelacakan Order & Komunikasi:**
  - Timeline status real-time: `Menunggu Pembayaran` → `Menunggu Konfirmasi Toko` → `Sedang Disiapkan` → `Mencari Driver` → `Driver Menuju Toko` → `Pesanan Diantar` → `Selesai`.
  - Peta live tracking posisi driver (via WebSocket).
  - Untuk **Self-Pickup**: tampilkan **Kode PIN / QR Pengambilan 4-digit** saat status `Siap Diambil`.
  - **In-App Chat Realtime** antara Pembeli ↔ Driver dan Pembeli ↔ Merchant, dilengkapi tombol *fallback* Telepon / WhatsApp.
- **Riwayat, Ulasan & Customer Service (CS):**
  - Riwayat order lengkap + tombol *Pesan Lagi*.
  - Rating bintang (1–5) & ulasan terpisah untuk **Toko (UMKM)** dan **Driver** setelah order selesai.
  - **Pusat Bantuan & CS:** FAQ singkat, tombol **"Laporkan Masalah Order"** (buka tiket komplain + upload foto bukti), **Live Chat CS In-App**, plus tombol cepat **WhatsApp CS Resmi** untuk bantuan darurat.

### 4.2 App 2: PuroMitra (UMKM)
- **Onboarding & Verifikasi:**
  - Registrasi mandiri: data pemilik, foto KTP, nama & kategori toko, foto tampak depan toko, titik koordinat peta, dan data rekening bank/e-wallet pencairan.
  - Status akun `PENDING_VERIFICATION` sampai di-approve Admin di Web Admin.
- **Manajemen Toko & Katalog:**
  - Saklar utama **Buka / Tutup Toko** instan + jadwal jam operasional harian.
  - CRUD Menu/Produk: foto, nama, kategori, harga, deskripsi, stok/toggle *Tersedia/Habis*, dan opsi varian.
- **Manajemen Pesanan Real-Time:**
  - Notifikasi masuk dengan suara dering berulang (*push notification* + *in-app alert*) agar kasir tidak terlewat.
  - Tombol **Terima Pesanan** (dengan estimasi waktu masak/siap) atau **Tolak** (wajib pilih alasan: stok habis / toko sibuk — memicu auto-refund ke saldo pembeli atau pembatalan).
  - Tombol **Pesanan Siap Diambil** (memberi sinyal ke Driver atau Pembeli Self-Pickup).
  - Validasi **PIN 4-digit** saat penyerahan Self-Pickup.
  - In-App Chat dengan Pembeli & Driver.
- **Dompet Saldo & Laporan:**
  - Memisahkan 2 kantong saldo secara transparan: **Saldo Tertahan (*Pending Balance*)** untuk order yang baru selesai & menunggu kliring Midtrans, serta **Saldo Siap Tarik (*Available Balance*)** yang sudah masuk jadwal cair Midtrans (H+1 s/d H+2 hari kerja) dan siap di-withdraw.
  - Riwayat mutasi per transaksi (harga kotor − komisi 5% = bersih masuk) beserta estimasi tanggal cair.
  - Tombol **Tarik Saldo (Withdraw)** dari *Available Balance* ke rekening terdaftar + pelacakan status (`Diminta` → `Diproses` → `Berhasil`).
  - Ringkasan omzet harian, mingguan, dan bulanan.
- **Pusat Bantuan & CS Mitra:** Pengajuan tiket kendala (order bermasalah, selisih saldo/withdraw, perubahan data toko) dengan Live Chat CS In-App & pintasan WhatsApp CS Resmi.

### 4.3 App 3: PuroDriver
- **Onboarding & Verifikasi:**
  - Registrasi mandiri: data diri, foto KTP, selfie dengan KTP, foto SIM C aktif, STNK, foto kendaraan (plat nomor terlihat jelas), dan rekening bank pencairan.
  - Wajib verifikasi & aktivasi manual oleh Admin sebelum bisa *Online*.
- **Mode Kerja & Auto-Offer:**
  - Saklar **Online / Offline** (saat Online, aplikasi mengirim koordinat GPS berkala ke server via Foreground Service + Background Location).
  - Layar **Tawaran Order Masuk (Auto-Offer)** dengan suara alarm & hitung mundur **30 detik**, menampilkan jenis layanan (`PuroFood` / `PuroMart` / `PuroKirim`), lokasi pickup, lokasi dropoff, estimasi jarak, metode bayar (Non-Tunai / COD), dan estimasi pendapatan bersih driver.
  - Tombol **Terima** atau **Tolak**.
- **Eksekusi Pengantaran:**
  - Alur langkah jelas: `Menuju Pickup` → `Tiba di Lokasi Pickup` → `Foto Bukti Pickup & Mulai Antar` → `Tiba di Tujuan` → `Foto Bukti Serah Terima & Selesaikan`.
  - Tombol **Buka Navigasi** (integrasi peta in-app + deep link ke Google Maps/navigasi HP).
  - Jika metode **COD**: tampilkan nominal besar yang harus ditagih ke pembeli + konfirmasi uang diterima.
  - In-App Chat dengan Pembeli & Merchant + tombol *fallback* Telepon/WA.
- **Dompet Driver & Saldo Deposit:**
  - **Saldo Pendapatan (*Pending Balance* vs *Available Balance*):** Hasil ongkir bersih (90%) dari order Non-Tunai langsung tampil real-time di **Saldo Tertahan (*Pending Balance*)**, lalu berpindah ke **Saldo Siap Tarik (*Available Balance*)** mengikuti jadwal settlement Midtrans (**H+1 s/d H+2 hari kerja**) sebelum bisa diajukan **Tarik Saldo (Withdraw)**. *(Catatan: Untuk order COD, driver tetap langsung menerima uang tunai di hari yang sama.)*
  - **Saldo Deposit/Kredit Driver:** Digunakan untuk pemotongan komisi platform 10% (dan nilai talangan/tagihan jika ada order COD). Jika saldo deposit di bawah batas minimum (misal < Rp10.000), driver otomatis tidak menerima order COD sampai melakukan top-up via Midtrans atau potong dari saldo pendapatan.
- **Pusat Bantuan & CS Darurat Driver:** Lapor kendala di jalan (pembeli COD tidak bisa dihubungi, toko tutup mendadak, ban bocor/darurat) via Tiket & Live Chat CS In-App + tombol darurat **WhatsApp / Telepon CS**.

### 4.4 App 4: Web Admin & Landing Page (`Softy`)
- **Landing Page Publik (Gaya `Softy` Purworejo):**
  - Etalase promosi untuk warga Purworejo: tombol download 3 app di Play Store, ajakan gabung UMKM (highlight komisi 5%), ajakan gabung Driver (highlight 90% ongkir), cara kerja 3 langkah, testimoni, FAQ, dan tombol WhatsApp Admin.
- **Dashboard Admin Backoffice:**
  - **Overview KPI:** Total order hari ini, GMV, pendapatan platform, jumlah driver online realtime, order bermasalah.
  - **Verifikasi Mitra:** Antrean persetujuan UMKM baru & Driver baru (cek dokumen KTP/SIM/STNK/foto toko).
  - **Manajemen Geofencing Purworejo:** Peta interaktif dengan saklar ON/OFF per kecamatan/polygon (Wave 1 aktif: Purworejo Kota, Banyuurip, Bayan, Kutoarjo).
  - **Pengaturan Tarif & Komisi Dinamis (Tanpa Update App):**
    - Komisi UMKM (default `5%`)
    - Potongan Ongkir Driver (default `10%`)
    - Biaya Layanan Pembeli Delivery (default `Rp2.000`) & Self-Pickup (default `Rp1.000`)
    - Tarif Ongkir Dasar (misal `Rp6.000` untuk 2 km pertama) + Tarif per km berikutnya (misal `Rp2.500/km`)
    - Batas maksimal nominal COD (default `Rp50.000`) & jarak antar maksimal (default `12 km`)
  - **Live Order Monitor & Manual Dispatch Fallback:** Peta lokasi driver online + tabel order aktif; tombol *Assign Manual ke Driver* jika auto-offer gagal/timeout, serta fitur *Force Cancel & Refund*.
  - **Antrean Pencairan Dana (Settlement Release, Withdraw & Rekonsiliasi):**
    - Fitur **Konfirmasi Batch Settlement Midtrans**: saat dana dari Midtrans benar-benar masuk ke rekening bank Puro (H+1 s/d H+2 hari kerja), Admin mengonfirmasi *settlement batch* sehingga saldo terkait otomatis berpindah dari `Pending Balance` → `Available Balance`.
    - Daftar permintaan tarik saldo UMKM & Driver, export CSV/rekap transfer hari kerja, upload bukti transfer, dan tombol *Tandai Selesai* (mengunci saldo agar tidak pernah terbayar ganda).
  - **Manajemen Konten:** Banner promo home, kategori produk, dan broadcast push notification.
  - **Helpdesk & Customer Service (CS):** Inbox tiket komplain real-time dari Pembeli, UMKM, dan Driver (dilengkapi info order terkait & foto bukti), **Live Chat CS**, penugasan tiket antar-admin, prioritas darurat (*Urgent* untuk order aktif/COD fiktif), aksi cepat *Refund / Penyesuaian Saldo / Blokir COD*, serta riwayat penyelesaian tiket.

---

## 5. Sistem Pembayaran, Dompet Internal (Ledger), & Payout

### 5.1 Arsitektur Aliran Dana (Midtrans + Pending/Available Ledger)

```mermaid
flowchart LR
    B["Pembeli"] -->|"1. Bayar (QRIS / E-Wallet / VA)"| MT["Midtrans Snap"]
    MT -->|"2. Webhook Paid"| LED["Internal Double-Entry Ledger<br/>(Order COMPLETED)"]
    LED -->|"95% Harga Produk"| WMP["Saldo Tertahan (Pending)<br/>UMKM"]
    LED -->|"90% Ongkir"| WDP["Saldo Tertahan (Pending)<br/>Driver"]
    LED -->|"5% UMKM + 10% Driver + Fee"| WP["Pendapatan Platform"]
    MT -->|"3. Settlement H+1–H+2 Hari Kerja"| ESC["Rekening Bank<br/>Puro"]
    ESC -->|"4. Konfirmasi Batch Settlement<br/>(Pending → Available)"| AVAIL["Saldo Siap Tarik (Available)<br/>UMKM & Driver"]
    WMP -.-> AVAIL
    WDP -.-> AVAIL
    AVAIL -->|"5. Klik Tarik Saldo"| ADM["Antrean Withdraw<br/>Web Admin (Hari Kerja)"]
    ADM -->|"6a. MVP: Transfer BI-FAST / Flip"| BANK["Rekening Bank / E-Wallet<br/>UMKM & Driver"]
    ADM -.->|"6b. Fase 2: Auto API"| IRIS["Midtrans IRIS Payouts"]
```

### 5.2 Jadwal Kliring Midtrans & Aturan Pencairan Tanpa Dana Talangan (Zero Cashflow Risk)
Untuk menjaga kesehatan arus kas tim awal tanpa harus menyiapkan dana talangan/modal kerja besar:
1. **Dua Status Saldo di Aplikasi:**
   - **`Pending Balance` (Saldo Tertahan / Proses Kliring):** Langsung bertambah secara real-time detik itu juga saat order berstatus `COMPLETED` agar UMKM & Driver merasa aman dan transparan melihat penghasilannya.
   - **`Available Balance` (Saldo Siap Tarik):** Nominal yang sudah bebas ditarik (*withdraw*) ke rekening bank mitra.
2. **Siklus Pelepasan Saldo (Mengikuti Settlement Midtrans):**
   - Dana transaksi Non-Tunai Midtrans (QRIS, VA, E-Wallet) baru masuk ke rekening bank Puro pada **H+1 hingga H+2 hari kerja (Senin–Jumat)**.
   - Transaksi yang terjadi pada **Sabtu, Minggu, atau hari libur nasional** akan diproses kliringnya pada **hari kerja berikutnya (Senin/Selasa)**.
   - Saldo UMKM & Driver otomatis berpindah dari `Pending Balance` → `Available Balance` setelah dana Midtrans mendarat di rekening Puro dan Admin mengonfirmasi *Settlement Batch* di Web Admin.
   - **Transparansi di UI:** Aplikasi Merchant & Driver wajib menampilkan label kecil yang jelas di bawah Saldo Tertahan, misalnya: *"Dana transaksi non-tunai siap ditarik H+1 s/d H+2 hari kerja (Senin–Jumat) mengikuti kliring bank."*
   - **Kebutuhan Tunai Harian Driver:** Tetap terbantu secara alami oleh pendapatan tunai langsung dari order **COD** (≤ Rp50.000).
   - **Kesiapan Upgrade:** Di Web Admin tersedia konfigurasi *Settlement Release Mode* (`MANUAL_SETTLEMENT_BATCH` di MVP → bisa diubah ke `INSTANT_RELEASE` nanti jika kas/modal kerja Puro sudah besar).

### 5.3 Ketentuan Biaya Midtrans & Regulasi QRIS Bank Indonesia (2026)
- **MDR QRIS 0% (Gratis):** Berdasarkan kebijakan Bank Indonesia yang berlaku di Midtrans:
  - Merchant **Usaha Mikro (UMI):** transaksi QRIS **≤ Rp500.000 = MDR 0%** (> Rp500.000 = 0,3%).
  - Merchant **Reguler (Kecil/Menengah/Besar):** transaksi QRIS **≤ Rp100.000 = MDR 0%** (> Rp100.000 = 0,7%).
- **Larangan Surcharge QRIS:** Aplikasi **tidak boleh** menampilkan/membebankan "biaya admin khusus QRIS" kepada pembeli. Biaya di checkout ditampilkan sebagai **Biaya Layanan Aplikasi (*Platform Fee*)** yang transparan dan seragam.
- **Channel Berbiaya Flat (Virtual Account Rp4.000 / E-Wallet ~2%):** QRIS diposisikan sebagai **metode pembayaran utama (default/rekomendasi)** di UI checkout agar hemat bagi pembeli dan platform. Untuk Virtual Account, biaya admin bank/payment gateway (jika berlaku) ditampilkan transparan di rincian metode bayar.

### 5.4 Simulasi Aliran Rupiah Konkret (Default Config)
**Contoh Order PuroFood (Delivery via QRIS):**
- Harga pesanan di Warung Bu Siti: **Rp30.000**
- Ongkir (jarak 3 km): **Rp8.000**
- Biaya Layanan Aplikasi: **Rp2.000**
- **Total Dibayar Pembeli:** **Rp40.000** *(MDR QRIS = Rp0 karena ≤ Rp100.000)*
- **Pembagian Otomatis di Ledger saat Order `COMPLETED`:**
  - **Saldo UMKM (Bu Siti):** Rp30.000 − 5% (Rp1.500) = **Rp28.500**
  - **Saldo Driver:** Rp8.000 − 10% (Rp800) = **Rp7.200**
  - **Pendapatan Bersih Puro:** Rp1.500 + Rp800 + Rp2.000 = **Rp4.300**

**Contoh Order Self-Pickup (via QRIS):**
- Harga pesanan: **Rp30.000** · Ongkir: **Rp0** · Biaya Layanan Self-Pickup: **Rp1.000**
- **Total Dibayar Pembeli:** **Rp31.000**
- **Pembagian saat PIN diverifikasi Merchant:** Saldo UMKM **Rp28.500**, Platform **Rp2.500**.

### 5.5 Aturan Khusus Pembayaran Tunai (COD)
Agar UMKM dan platform terlindungi dari order fiktif:
1. **Batas Maksimal Nominal COD:** Default **Rp50.000** (configurable di Web Admin). Order di atas Rp50.000 wajib Non-Tunai Midtrans.
2. **Alur COD PuroFood / PuroMart:**
   - Driver membayar harga bersih (atau harga menu) sesuai mekanisme yang ditetapkan ke Merchant, lalu menagih **Total Order (Harga + Ongkir + Biaya Layanan)** tunai dari Pembeli.
   - Saat order `COMPLETED`, sistem memotong **Komisi UMKM (5%) + Potongan Driver (10%) + Biaya Layanan (Rp2.000)** langsung dari **Saldo Deposit Driver** (atau memotong dari Saldo Merchant sesuai model rekonsiliasi: *direkomendasikan untuk MVP agar COD pada PuroFood/PuroMart diselesaikan antara Pembeli → Driver → Merchant dengan potongan platform diambil dari Saldo Deposit Driver + Saldo Merchant tercatat otomatis di ledger*).
   - **Cara Paling Simpel & Aman untuk COD MVP:** Driver bayar tunai ke UMKM sebesar `95%`? Tidak, kasir UMKM bisa bingung hitung 5%! Lebih bersih: **Driver bayar tunai 100% harga barang ke UMKM saat pickup** (untuk order COD kecil ≤ Rp50.000), pembeli bayar tunai 100% total tagihan ke Driver saat sampai, lalu **potongan 10% ongkir + biaya layanan Rp2.000** dipotong otomatis dari **Saldo Deposit Driver** (dan komisi UMKM 5% bisa dibebaskan khusus COD kecil atau dipotong dari saldo non-tunai UMKM). Aturan akuntansi ini dicatat eksplisit dalam tabel `ledger_entries`.
3. **Anti-Order Fiktif:** Akun pembeli yang membatalkan/menolak COD sepihak ≥ 2 kali otomatis dinonaktifkan fitur COD-nya (hanya bisa bayar Non-Tunai).

### 5.6 Prinsip Akuntansi Ledger (Wajib untuk AI Agent)
- Gunakan **Double-Entry / Immutable Ledger (`wallet_transactions`)** dengan pemisahan kolom `pending_balance` dan `available_balance` di tabel `wallets`: **DILARANG** sekadar melakukan `UPDATE wallets SET balance = balance + X` tanpa catatan jurnal.
- Setiap perubahan saldo wajib memakai **Database Transaction (`SERIALIZABLE` / Row-Level Lock `SELECT ... FOR UPDATE`)** dan **`idempotency_key`** (mencegah *double credit* dari webhook Midtrans duplikat atau *double withdraw*).
- Abstraksikan modul pencairan dana memakai pola **Strategy / Adapter (`PayoutProvider`)**:
  - `ManualAdminPayoutAdapter` (Aktif di Fase 1)
  - `MidtransIrisPayoutAdapter` (Tinggal aktifkan via env variable di Fase 2 tanpa ubah alur UI/Ledger).

---

## 6. Mekanisme Dispatch Driver & Geofencing Purworejo

### 6.1 Alur Auto-Offer Berantai + Fallback Admin

```mermaid
stateDiagram-v2
    [*] --> OrderPaid: Pembeli Bayar / Konfirmasi COD
    OrderPaid --> MerchantConfirm: PuroFood / PuroMart
    OrderPaid --> SearchDriver: PuroKirim (Langsung Cari Driver)
    MerchantConfirm --> SearchDriver: Merchant Terima (Delivery)
    MerchantConfirm --> ReadyPickup: Merchant Terima (Self-Pickup)
    ReadyPickup --> Completed: Verifikasi PIN 4-Digit
    SearchDriver --> OfferDriver: Cari Driver Online Terdekat<br/>(Radius 2km → 4km → 6km)
    OfferDriver --> DriverAssigned: Driver Terima (≤ 30 detik)
    OfferDriver --> SearchDriver: Tolak / Timeout 30 detik<br/>(Oper ke Driver Berikutnya)
    SearchDriver --> AdminFallback: Gagal setelah 5 kandidat / 3 menit
    AdminFallback --> DriverAssigned: Admin Assign Manual
    AdminFallback --> CancelledRefund: Batal & Auto-Refund
    DriverAssigned --> PickedUp: Driver Pickup + Foto Bukti
    PickedUp --> Completed: Driver Sampai + Foto Bukti
    Completed --> [*]
```

### 6.2 Strategi Geofencing Khusus Kabupaten Purworejo
- **Hard Boundary (Batas Mutlak):** Seluruh titik pickup & dropoff wajib berada di dalam polygon administratif **Kabupaten Purworejo**. Pengguna di luar Purworejo melihat pesan ramah: *"Puro saat ini hadir khusus untuk wilayah Purworejo."*
- **Zona Aktif Delivery — Peluncuran Bertahap (Configurable di Web Admin):**
  - **Wave 1 (Launch Day — Aktif):** Koridor inti **Kecamatan Purworejo, Banyuurip, Bayan, dan Kutoarjo** (pusat kepadatan UMKM, Alun-Alun, kampus, dan Stasiun Kutoarjo).
  - **Wave 2 & Seterusnya (Tinggal klik ON di Web Admin):** Loano, Gebang, Purwodadi, Kemiri, Bagelen, Butuh, Grabag, Ngombol, Kaligesing, Pituruh, Bruno, Bener.
- **Aturan Self-Pickup:** Pembeli dari kecamatan mana pun di Purworejo bebas memesan dengan metode **Self-Pickup** ke UMKM yang sudah terdaftar di Wave 1.
- **Jarak Antar Maksimal:** Default **12 km** dari titik pickup ke titik dropoff (configurable di Web Admin).

---

## 7. Sistem Desain Visual (`Softy × Purworejo`) & Branding

### 7.1 Adaptasi Preset `Softy` ke Identitas Purworejo
Mempertahankan DNA visual **`Softy`** — *playful tactile neo-brutalism* yang ramah, hangat, bersih, dan sangat menonjol dibanding aplikasi ojol generik:
- **Border & Shadow Khas:** Border solid **`2px`** warna *deep ink* + **hard offset shadow tanpa blur** (`0 4px 0` pada tombol, `0 5px 0` pada kartu, efek tekan `translateY(3px)` saat tombol dipencet).
- **Sudut & Bentuk:** Sudut membulat lembut (`999px` pill untuk tombol/tag, `20px–28px` untuk kartu & panel), kurva bukit organik & pita *marquee* miring untuk banner promo dan Landing Page.

### 7.2 Design Tokens Palet Purworejo
Mengadaptasi warna identitas **Alam/Wiru Purworejo (Hijau)**, **Manggis Kaligesing & Romansa (Ungu)**, serta **Kejayaan/Padi Lambang Purworejo (Kuning Emas)**:

| Token | Kode Hex | Peran Visual |
| :--- | :--- | :--- |
| `--ink` | `#172620` | Teks utama, border `2px` solid, & hard offset shadow (deep forest-charcoal, lebih hangat dari hitam murni) |
| `--primary` | `#1F8A5B` | **Hijau Purworejo** — Warna utama App Pembeli, hero header, tab aktif, tombol sekunder |
| `--primary-deep` | `#146340` | Permukaan gelap (metric card, footer, hover state) |
| `--secondary` | `#6D3BB3` | **Ungu Manggis Kaligesing** — Warna utama App Merchant, eyebrow section, badge promo, focus ring |
| `--accent` | `#F6C945` | **Kuning Emas Purworejo** — Tombol CTA utama, warna identitas App Driver, pita marquee, kartu highlight |
| `--bg-page` | `#FFFFFF` | Latar dasar bersih |
| `--surface-green` | `#EAF7F0` | Latar lembut section, inset box, track pill filter |
| `--surface-purple` | `#F3ECFC` | Latar kartu/badge aksen Ungu Manggis |
| `--surface-yellow` | `#FEF6D8` | Latar kartu highlight / callout informasi |
| `--text-muted` | `#4B6359` | Teks sekunder, subjudul, caption |
| `--danger` | `#E5484D` | Status batal, peringatan error, badge tutup |
| `--success` | `#249F5D` | Status berhasil, lunas, driver online |

### 7.3 Tipografi
- **Display / Headings / Tombol / Harga / Badge:** `'Baloo 2'` (weights `600`, `700`, `800`) — bulat, bersahabat, mudah dibaca di layar HP.
- **Body Copy / Form / Deskripsi:** `'Nunito'` (weights `400`, `600`, `700`, `800`) dengan `tabular-nums` untuk seluruh nominal Rupiah agar angka selalu rata sejajar.

### 7.4 Konsep Logo & 3 Varian Icon Google Play Store
> **Kepatuhan Google Play Store:** Dilarang menggunakan lambang perisai resmi Pemerintah Kabupaten Purworejo secara langsung agar terhindar dari penolakan kebijakan *Government Affiliation / Impersonation*.

- **Konsep Logo Utama:** Logo original bergaya *tactile Softy* (outline tebal rapi) yang memadukan **stilasi modern Bedug Pendowo / siluet buah Manggis & inisial huruf `P`**, dipadukan dengan wordmark bulat **`puro`** tepat di bawahnya.
- **Pembeda 3 Icon Aplikasi di Play Store (Agar Tidak Tertukar di HP Pengguna):**
  1. **Puro (Pembeli):** Latar **Hijau Purworejo (`#1F8A5B`)** + ikon putih/kuning + wordmark `puro`.
  2. **PuroMitra:** Latar **Ungu Manggis (`#6D3BB3`)** + aksen atap toko kecil + teks `MITRA`.
  3. **PuroDriver:** Latar **Kuning Emas (`#F6C945`)** + garis ink gelap + ikon arah/driver + teks `DRIVER`.

---

## 8. Arsitektur Teknis & Infrastruktur (AI-Agent-Ready)

### 8.1 Tech Stack: Full TypeScript Monorepo
Dipilih secara khusus agar **AI Coding Agent** dapat menulis, memverifikasi tipe data *end-to-end*, dan melakukan automated testing tanpa bug ketidaksinkronan antar-bahasa:

- **Monorepo Manager:** `pnpm workspaces` + `Turborepo`
- **3 Aplikasi Mobile:** **React Native (Expo SDK terbaru)** + Expo Router + NativeWind / StyleSheet tokens `Softy` + EAS Build (output `.aab` Google Play Store)
- **Web Admin & Landing Page:** **Next.js (App Router)** + Tailwind CSS + preset design system `Softy`
- **Backend API (Modular Monolith):** **NestJS** (atau Fastify + TypeScript) dengan validasi **Zod** + **Socket.IO** (live tracking & in-app chat)
- **Database Utama:** **PostgreSQL 16 + ekstensi PostGIS** (wajib untuk query *nearest driver* `ST_DWithin` dan polygon geofencing kecamatan Purworejo) + **Prisma** atau **Drizzle ORM**
- **Cache, Realtime GPS & Antrean:** **Redis** (`GEOADD`/`GEOSEARCH` untuk lokasi driver real-time + **BullMQ** untuk timer timeout 30 detik auto-offer & job pengingat)
- **Peta & Routing (Hemat Biaya ala GrabMaps):**
  - Tampilan Peta: **MapLibre GL** + tile **OpenStreetMap** (atau Mapbox tier gratis)
  - Hitung Rute & Jarak Ongkir: **Self-hosted OSRM (Open Source Routing Machine)** memakai peta Pulau Jawa/Jateng di server kakaknya teman Fit → **Rp0 biaya per request rute!**
  - Pencarian Alamat (Geocoding): **Nominatim / Photon** (self-hosted) atau Google Places hanya saat dibutuhkan dengan *debounce* ketat.
- **Notifikasi & Auth (Rp0 Biaya OTP):** **Firebase Cloud Messaging (FCM)** untuk push notification saat layar HP mati, **Google Sign-In** (login utama 1-klik), Email OTP fallback (Resend free tier), dan **WhatsApp Cloud API Resmi (Meta)** khusus *inbound webhook* (*Reverse WhatsApp Verification* — Rp0, resmi, anti-banned).
- **Penyimpanan File (Foto Produk, KTP, Bukti Antar):** **MinIO** (S3-compatible self-hosted di server) atau **Cloudflare R2** (gratis egress).

### 8.2 Struktur Folder Monorepo (Panduan AI Agent)
```text
purworejo-hub/
├── apps/
│   ├── api/                 # Backend NestJS/Fastify + Socket.IO + BullMQ + Prisma
│   ├── buyer-app/           # Expo React Native — Puro (Pembeli)
│   ├── merchant-app/        # Expo React Native — PuroMitra
│   ├── driver-app/          # Expo React Native — PuroDriver
│   └── web/                 # Next.js — Landing Page (Softy) + Web Admin Dashboard
├── packages/
│   ├── shared/              # Zod schemas, TypeScript DTOs, enum status order, kalkulator tarif
│   ├── ui-softy/            # Design tokens Purworejo & komponen UI Softy reusable
│   └── config/              # ESLint, TypeScript, Tailwind shared configs
├── infra/
│   ├── docker-compose.yml   # API, Web, PostgreSQL+PostGIS, Redis, MinIO, OSRM, Nginx/Caddy
│   └── osrm/                # Data peta PBF Jawa Tengah untuk routing lokal
└── docs/
    └── PRD-Purworejo-Hub.md
```

### 8.3 Skema Database Inti (ERD Ringkas)

```mermaid
erDiagram
    USERS ||--o| MERCHANTS : owns
    USERS ||--o| DRIVERS : registers_as
    USERS ||--o{ WALLETS : has
    USERS ||--o{ ORDERS : places
    MERCHANTS ||--o{ PRODUCTS : lists
    MERCHANTS ||--o{ ORDERS : receives
    DRIVERS ||--o{ ORDERS : delivers
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o| PAYMENTS : paid_via
    ORDERS ||--o{ CHAT_MESSAGES : has
    WALLETS ||--o{ WALLET_TRANSACTIONS : records
    WALLETS ||--o{ WITHDRAW_REQUESTS : requests
    GEOFENCE_ZONES ||--o{ MERCHANTS : covers
```

### 8.4 Spesifikasi Minimum Server (Server Kakaknya Teman)
Untuk menampung seluruh stack Docker (API + Web + PostgreSQL PostGIS + Redis + MinIO + OSRM Jawa Tengah) secara nyaman hingga ribuan order/hari:
- **CPU:** Minimal 4 vCPU (rekomendasi 6–8 vCPU)
- **RAM:** Minimal 8 GB (rekomendasi 16 GB agar OSRM + Postgres + Redis lega)
- **Storage:** Minimal 100 GB SSD/NVMe + backup harian otomatis database PostgreSQL ke storage terpisah (misal Google Drive / Cloudflare R2).
- **Jaringan & Keamanan:** IP Publik statis + domain (misal `puro.id` / `api.puro.id`) + HTTPS otomatis via **Caddy / Nginx + Let's Encrypt** + firewall hanya buka port `80/443`.

---

## 9. Keamanan, Kepatuhan Play Store & Mitigasi Risiko

### 9.1 Checklist Wajib Lolos Review Google Play Store
1. **Deklarasi *Background Location* Khusus App Driver:** Hanya `driver-app` yang meminta `ACCESS_BACKGROUND_LOCATION`. Wajib sertakan *prominent in-app disclosure* (popup penjelasan jelas sebelum meminta izin GPS) + video demo singkat untuk tim review Google Play.
2. **Kebijakan Penghapusan Akun (*Account Deletion*):** Wajib sediakan tombol "Hapus Akun" di dalam ketiga aplikasi & halaman web penghapusan akun (syarat wajib Google Play sejak 2024).
3. **Kebijakan Privasi (*Privacy Policy*) & Syarat Ketentuan:** Wajib tersedia di URL publik (di-host di Landing Page `apps/web/privacy`).
4. **Akun Demo untuk Reviewer Google:** Sediakan 1 akun pembeli, 1 akun merchant terverifikasi, dan 1 akun driver terverifikasi (tanpa terkunci OTP) khusus tim review Play Store.
5. **Testing Tertutup 14 Hari (Akun Google Play Personal):** Jika mendaftar akun Google Play Developer perorangan baru, siapkan minimal **12–20 tester** internal (teman, calon driver, UMKM) selama **14 hari berturut-turut** sebelum bisa rilis *Production* di Play Store.

### 9.2 Keamanan Teknis & Finansial
- **Verifikasi Webhook Midtrans:** Validasi wajib `SHA-512(order_id + status_code + gross_amount + SERVER_KEY)` di backend sebelum mengubah status order menjadi `PAID`.
- **Proteksi Data Sensitif (KTP/SIM/STNK):** File KYC disimpan di bucket **privat** MinIO/R2 (tidak boleh URL publik terbuka!), diakses di Web Admin menggunakan *Signed URL* berbatas waktu (misal 5 menit).
- **Rate Limiting & Anti-Fraud:** Batasi permintaan kode *Reverse WA Verification* & Email OTP (maks 3x per 15 menit per akun/IP) dan lindungi endpoint login/withdraw dengan rate limiter Redis.

### 9.3 Risiko Operasional & Mitigasi
| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| **Masalah *Chicken & Egg* (Pembeli sepi / UMKM sedikit / Driver jarang)** | Order tidak terlayani di hari pertama | Rekrut minimal **25–40 UMKM favorit** & **15–25 driver aktif** di koridor Purworejo–Kutoarjo **sebelum** buka publik di Play Store. |
| **Order Fiktif COD** | Driver / UMKM rugi | Batasi COD maks Rp50.000; auto-blokir COD bagi pembeli yang batal sepihak 2x; wajib lolos *Reverse WA Verification* (Rp0). |
| **Driver tidak tersedia saat hujan / jam sibuk** | Pembatalan order tinggi | Fallback manual assign di Web Admin + notifikasi ke grup koordinasi driver lokal. |
| **Server mati / listrik padam di lokasi server** | Seluruh aplikasi down | Pasang UPS + monitoring uptime (Uptime Kuma) + backup otomatis PostgreSQL harian ke cloud storage eksternal. |

---

## 10. Roadmap Eksekusi (Siap Dikerjakan AI Coding Agent) & KPI

### 10.1 Tahapan Pengembangan (Estimasi 10–12 Minggu)
- **Sprint 1 — Fondasi Monorepo, Infra & Design System (Minggu 1–2):**
  - Setup `pnpm` + `Turborepo`, `docker-compose.yml` (Postgres PostGIS, Redis, MinIO, OSRM Jateng).
  - Setup `packages/shared` (skema Zod & kalkulator ongkir/komisi) dan `packages/ui-softy` (token warna Purworejo, font `Baloo 2` + `Nunito`, komponen border `2px` + hard shadow).
  - Desain 3 icon aplikasi Play Store & asset branding.
- **Sprint 2 — Backend Core, Ledger, Midtrans & Geofencing (Minggu 3–4):**
  - Auth (Google Sign-In + Email fallback + Reverse WA Verification via Meta Cloud API), CRUD Merchant/Produk, PostGIS Geofencing Wave 1, OSRM hitung jarak & ongkir.
  - Integrasi Midtrans Snap (Sandbox) + Webhook verifier + Internal Double-Entry Ledger + Withdraw Queue.
  - Engine Auto-Offer berantai (Redis GEO + BullMQ timer 30 detik) + Socket.IO Live Tracking & Chat.
- **Sprint 3 — Web Admin & Landing Page `Softy` (Minggu 5–6):**
  - Landing Page publik `Softy` Puro (daftar UMKM/Driver + link Play Store + Privacy Policy).
  - Web Admin lengkap (Verifikasi Mitra, saklar Polygon Geofencing, Pengaturan Komisi/Tarif, Live Order Fallback Dispatch, Antrean Withdraw Harian).
- **Sprint 4 — 3 Aplikasi Mobile Expo React Native (Minggu 7–9):**
  - `buyer-app` (PuroFood, PuroMart, PuroKirim, Delivery/Self-Pickup, Midtrans WebView/Snap, Live Map, Chat).
  - `merchant-app` (Kelola katalog, alarm order masuk, verifikasi PIN Self-Pickup, Dompet & Withdraw).
  - `driver-app` (Background GPS, layar Auto-Offer 30 detik, navigasi, foto bukti, COD & Dompet).
- **Sprint 5 — QA End-to-End, Closed Beta Purworejo & Publish Play Store (Minggu 10–12):**
  - Uji coba transaksi nyata di lingkungan Sandbox → Production Midtrans (QRIS, VA, COD, Withdraw).
  - Closed Testing Play Store (14 hari bersama 20+ tester lokal: tim, UMKM pilot, driver pilot di Purworejo–Kutoarjo).
  - Peluncuran resmi ke Google Play Store (*Soft Launch* Wave 1).

### 10.2 Target KPI 90 Hari Pertama Pasca-Launch
- **Akuisisi Mitra UMKM:** ≥ 50 UMKM terverifikasi aktif di koridor Purworejo Kota – Banyuurip – Bayan – Kutoarjo.
- **Armada Driver:** ≥ 30 mitra driver terverifikasi dengan minimal 15 driver aktif harian.
- **Performa Layanan:** *Order Completion Rate* ≥ 90%, rata-rata waktu dapat driver < 90 detik, rating Play Store ≥ 4,5★.
- **Transaksi & Finansial:** ≥ 50–100 order/hari pada bulan ke-3, 100% pencairan withdraw harian tuntas < 24 jam tanpa selisih rekonsiliasi ledger.
