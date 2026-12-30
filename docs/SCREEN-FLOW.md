# Daftar Layar & Alur Navigasi (*Screen Flow*) — Puro

> **Panduan UI untuk AI Coding Agent:** Semua layar di bawah wajib menggunakan komponen dan token warna dari `packages/ui-softy` (**border `2px solid #172620`**, **hard offset shadow tanpa blur**, font **`Baloo 2` + `Nunito`**, sudut membulat lembut).

---

## 1. App 1: Puro — Pembeli (`apps/buyer-app`)
**Warna Dominan:** Hijau Purworejo (`#1F8A5B`) + CTA Kuning Emas (`#F6C945`) + Aksen Ungu Manggis (`#6D3BB3`).

| Kode | Layar | Komponen & Fungsi Kunci |
| :--- | :--- | :--- |
| `B-01` | **Splash & Onboarding** | Logo `Puro` gaya Softy, 3 slide singkat (Dukung UMKM lokal · Ongkir hemat · Delivery & Self-Pickup). |
| `B-02` | **Login / Daftar** | Tombol utama **Masuk dengan Google (1-Klik)** + tautan fallback Email/Password. |
| `B-03` | **Verifikasi WA Rp0** | Muncul 1x saat melengkapi nomor HP/aktifkan COD: tombol *"Kirim Kode via WhatsApp"* → auto-detect status terverifikasi. |
| `B-04` | **Beranda (Home)** | Header pilih alamat + badge status zona Purworejo; search bar; 3 kartu layanan utama (**PuroFood**, **PuroMart**, **PuroKirim**) ber-hard shadow; banner promo; strip kategori cepat; daftar UMKM terdekat. |
| `B-05` | **Eksplorasi & Pencarian** | Hasil cari toko/menu + pill filter (`Buka Sekarang`, `Terdekat`, `Bisa Self-Pickup`, `Harga`). |
| `B-06` | **Detail Toko & Katalog** | Cover foto toko, badge jarak & rating, info buka/tutup, daftar menu per kategori, tombol `+ Tambah`, bottom sheet pilih varian/topping + catatan, floating cart bar kuning. |
| `B-07` | **Checkout (Food/Mart)** | Toggle besar **Antar Driver** vs **Ambil Sendiri (Self-Pickup)**; pilih alamat; ringkasan item; rincian harga (`Subtotal + Ongkir + Biaya Layanan Aplikasi`); pilih bayar (**QRIS Direkomendasikan**, E-Wallet, VA, atau **COD** jika ≤ Rp50rb & WA terverifikasi); tombol **Bayar Sekarang**. |
| `B-08` | **Form PuroKirim** | Pilih titik jemput & titik antar di peta Purworejo (validasi geofencing), data pengirim/penerima, deskripsi & berat barang (≤ 20 kg), estimasi jarak & ongkir otomatis, pilih pembayaran, konfirmasi. |
| `B-09` | **Pembayaran Midtrans** | WebView/Snap checkout Midtrans (QRIS bisa disimpan/di-screenshot, VA copy nomor, deep link GoPay/e-wallet) + countdown 15 menit. |
| `B-10` | **Live Order Tracking** | Peta live posisi driver (MapLibre), timeline status bergaya Softy, kartu info Driver/Toko, tombol **In-App Chat** & fallback Telepon/WA. Untuk `SELF_PICKUP`: kartu besar kuning berisi **PIN Pengambilan 4-Digit**. |
| `B-11` | **In-App Chat** | Chat realtime dengan Driver atau Merchant + kirim foto patokan rumah. |
| `B-12` | **Riwayat Order & Rating** | Tab *Aktif* & *Selesai*, tombol *Pesan Lagi*, modal rating bintang (1–5) & ulasan terpisah untuk Toko & Driver. |
| `B-13` | **Profil & Alamat** | Daftar alamat tersimpan (peta pin), status verifikasi WA, link Pusat Bantuan CS, Kebijakan Privasi, dan tombol **Hapus Akun** (wajib Play Store). |
| `B-14` | **Pusat Bantuan & CS** | FAQ singkat, daftar tiket komplain, form **"Laporkan Masalah Order"** (+ foto bukti), **Live Chat CS In-App**, dan tombol darurat **WhatsApp CS Resmi**. |

---

## 2. App 2: PuroMitra — UMKM (`apps/merchant-app`)
**Warna Dominan:** Ungu Manggis Kaligesing (`#6D3BB3`) + CTA Kuning Emas (`#F6C945`) + Status Hijau (`#1F8A5B`).

| Kode | Layar | Komponen & Fungsi Kunci |
| :--- | :--- | :--- |
| `M-01` | **Login & Daftar UMKM** | Login Google/Email; wizard pendaftaran 3 langkah (Data Toko & Pin Peta Purworejo → Upload KTP & Foto Warung → Rekening Pencairan). |
| `M-02` | **Status Verifikasi** | Tampilan ramah saat `PENDING_VERIFICATION` / alasan perbaikan jika `REJECTED` + tombol hubungi Admin WA. |
| `M-03` | **Dashboard Pesanan (Home)** | Saklar besar **BUKA / TUTUP TOKO** di atas; tab *Baru Masuk* (dengan alert suara berulang), *Disiapkan*, *Siap Diambil*, *Selesai*. |
| `M-04` | **Detail Pesanan Masuk** | Rincian menu, varian, catatan pembeli, badge `Delivery` atau `Self-Pickup`, metode bayar (`Lunas Non-Tunai` / `COD`), tombol **Terima Pesanan** / **Tolak** (wajib pilih alasan), tombol **Pesanan Siap**, dan tombol **Verifikasi PIN 4-Digit** (untuk Self-Pickup). |
| `M-05` | **Kelola Katalog & Stok** | Daftar produk dengan toggle cepat *Tersedia/Habis*, tombol `+ Tambah Produk`, form foto, harga, kategori, dan grup varian/topping. |
| `M-06` | **Dompet & Pencairan** | **2 kartu saldo jelas:** Kartu *Saldo Tertahan (Pending)* + catatan *"Cair H+1–H+2 hari kerja mengikuti kliring bank"* dan Kartu *Saldo Siap Tarik (Available)* + tombol **Tarik Saldo**; riwayat mutasi (harga kotor − 5% = bersih) & status withdraw. |
| `M-07` | **Laporan Omzet & Pengaturan** | Grafik/ringkasan penjualan harian/mingguan/bulanan, jam operasional, data rekening bank, tombol Hapus Akun. |
| `M-08` | **Pusat Bantuan & CS Mitra** | FAQ UMKM, buat tiket kendala (order/saldo/withdraw), **Live Chat CS In-App**, dan pintasan **WhatsApp CS Resmi**. |

---

## 3. App 3: PuroDriver (`apps/driver-app`)
**Warna Dominan:** Kuning Emas (`#F6C945`) + Ink Deep Forest (`#172620`) + Status Online Hijau (`#1F8A5B`).

| Kode | Layar | Komponen & Fungsi Kunci |
| :--- | :--- | :--- |
| `D-01` | **Login & Daftar Driver** | Login Google/Email; wizard daftar 3 langkah (Data Diri & Motor → Upload KTP, Selfie KTP, SIM C, STNK, Foto Motor → Rekening Pencairan). |
| `D-02` | **Prominent Disclosure GPS** | Layar penjelasan wajib Play Store sebelum meminta izin *Background Location* ("PuroDriver menggunakan lokasi latar belakang saat kamu Online agar bisa menerima order terdekat & menampilkan posisi antar ke pembeli"). |
| `D-03` | **Beranda Peta & Mode Online** | Peta posisi driver di Purworejo, saklar besar **ONLINE / OFFLINE**, ringkasan order hari ini, pendapatan hari ini, dan indikator saldo deposit COD. |
| `D-04` | **Overlay Tawaran Order (Auto-Offer)** | Layar penuh kontras tinggi dengan suara alarm + progress bar **30 detik**: jenis layanan (`PuroFood`/`PuroMart`/`PuroKirim`), jarak pickup & dropoff, estimasi ongkir bersih (90%), badge `Non-Tunai` / `COD RpXX.XXX`, tombol besar **TERIMA** & **Tolak**. |
| `D-05` | **Order Aktif (Stepper)** | Peta rute + tombol **Buka Navigasi**; panduan langkah demi langkah: `Tiba di Pickup` → `Ambil Foto Bukti Pickup` → `Tiba di Tujuan` → `Ambil Foto Bukti Serah Terima` (+ layar konfirmasi uang tunai besar jika COD); tombol **In-App Chat** & Telepon/WA. |
| `D-06` | **Dompet & Deposit COD** | **3 kartu transparan:** *Saldo Tertahan (Pending — kliring H+1–H+2 hari kerja)*, *Saldo Siap Tarik (Available)* + tombol **Tarik Saldo**, dan *Saldo Deposit COD* + tombol **Top-Up Deposit**. |
| `D-07` | **Riwayat & Profil Driver** | Daftar perjalanan selesai, rating bintang, data kendaraan, link Pusat Bantuan CS, tombol Hapus Akun. |
| `D-08` | **Pusat Bantuan & CS Darurat** | Tombol cepat lapor kendala di jalan (COD fiktif/order bermasalah/darurat), **Live Chat CS In-App**, plus tombol **WhatsApp & Telepon CS Darurat**. |

---

## 4. App 4: Web Landing Page (`Softy`) & Admin Dashboard (`apps/web`)

### 4.1 Landing Page Publik (`puro.id`) — 100% Mengikuti Struktur Preset `Softy`
1. **Sticky Navbar (`78px`):** Logo Puro, link *Layanan*, *Daftar UMKM*, *Daftar Driver*, *FAQ*, CTA pill kuning **Download Aplikasi**.
2. **Split Hero + Kurva Bukit Organik + Pita Marquee Miring (`-1.2deg`):** Latar Hijau Purworejo, headline besar (`Baloo 2`), tombol Download Play Store + Daftar Mitra, mockup HP gaya Softy, pita marquee kuning (*"Komisi UMKM Cuma 5% · Driver Terima 90% Ongkir · Khusus Purworejo · Delivery & Self-Pickup"*).
3. **3-Column Value Highlights:** Ikon bulat pastel (Ramah UMKM 5% · Ongkir Adil Driver 90% · 100% Lokal Purworejo).
4. **3 Layanan Utama (Kartu `.hard`):** PuroFood, PuroMart (+ Self-Pickup), dan PuroKirim.
5. **Full-Bleed 3-Step Cara Pakai** (latar pastel `#EAF7F0` + kurva cekung atas + 3 mockup HP).
6. **Duo Kartu Kemitraan (`.hard`):** Kartu Ungu Manggis ajakan **Gabung Mitra UMKM** + Kartu Deep Forest ajakan **Gabung Mitra Driver** dengan angka KPI jelas.
7. **FAQ Accordion 2-Kolom** (menjawab soal komisi, kliring H+1–H+2 hari kerja, COD, dan zona Purworejo) + **Pre-Footer CTA Kuning** + **Deep Footer** (termasuk link wajib `/privacy`, `/terms`, `/delete-account`) + **Expandable WA CS FAB**.

### 4.2 Web Admin Dashboard (`puro.id/admin`)
- `A-01` **Login Admin** (Email + Password + 2FA/Role check).
- `A-02` **Dashboard KPI & Live Map:** Angka order hari ini, GMV, pendapatan platform, peta posisi driver online di Purworejo, panel alert order `NEEDS_ADMIN_DISPATCH`.
- `A-03` **Antrean Verifikasi Mitra:** Tab *UMKM Pending* & *Driver Pending*, viewer dokumen KYC via *presigned URL* 5 menit, tombol **Approve** / **Reject (+ alasan)**.
- `A-04` **Live Order Monitor & Manual Dispatch:** Filter status order, modal detail + tombol **Assign Driver Manual** & **Force Cancel**.
- `A-05` **Keuangan — Settlement Batch Midtrans:** Daftar transaksi Midtrans `PAID` yang belum cair → buat batch & klik **Konfirmasi Dana Cair ke Bank** → otomatis pindahkan `pendingBalanceRp` → `availableBalanceRp`.
- `A-06` **Keuangan — Antrean Withdraw Harian:** Daftar permintaan tarik saldo UMKM & Driver, tombol **Export CSV**, upload bukti transfer BI-FAST/Flip, tombol **Tandai Selesai** / **Tolak**.
- `A-07` **Geofencing & Pengaturan Tarif:** Peta polygon 16 kecamatan Purworejo dengan saklar ON/OFF (Wave 1 aktif: Purworejo Kota, Banyuurip, Bayan, Kutoarjo) + form pengaturan `SystemConfig` (komisi %, potongan driver %, biaya layanan, ongkir, limit COD).
- `A-08` **Konten & Audit Log:** Kelola banner promo Home & log seluruh aksi admin.
- `A-09` **Helpdesk & Customer Service (CS):** Inbox tiket real-time (filter `OPEN` / `IN_PROGRESS` / `URGENT`), panel konteks order & foto bukti di sebelah kanan, **Live Chat CS** dengan pelapor, tombol aksi cepat (*Force Cancel / Refund / Blokir COD*), dan tandai `RESOLVED`.
