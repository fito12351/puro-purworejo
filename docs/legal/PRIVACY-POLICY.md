# Kebijakan Privasi — Puro, PuroMitra & PuroDriver

> **URL Target Publik:** `https://puro.id/privacy` *(Wajib diisi di Google Play Console untuk ketiga aplikasi: Puro, PuroMitra, dan PuroDriver)*  
> **Tanggal Berlaku:** 1 Januari 2027  
> **Pengelola:** Tim Pengelola Aplikasi **Puro** — Kabupaten Purworejo, Jawa Tengah  
> **Kontak CS & Perlindungan Data:** `halo@puro.id` · WhatsApp CS Resmi: `+62 8xx-xxxx-xxxx` *(isi nomor resmi saat aktif)*

---

## 1. Pendahuluan
Kebijakan Privasi ini menjelaskan bagaimana ekosistem aplikasi **Puro** (mencakup aplikasi **Puro** untuk Pembeli, **PuroMitra** untuk UMKM, **PuroDriver** untuk Mitra Driver, serta situs web `puro.id`) mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda sesuai **Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)** dan kebijakan data pengguna **Google Play Store**.

---

## 2. Data yang Kami Kumpulkan

### 2.1 Seluruh Pengguna (Puro, PuroMitra, PuroDriver)
- **Data Akun & Identitas Dasar:** Nama lengkap, alamat email (via Google Sign-In atau pendaftaran email), foto profil, dan nomor WhatsApp terverifikasi.
- **Data Transaksi & Komunikasi:** Riwayat pesanan (*PuroFood*, *PuroMart*, *PuroKirim*), metode pembayaran (tanpa menyimpan nomor kartu/PIN bank Anda), pesan in-app chat terkait pesanan, ulasan/rating, serta tiket Customer Service beserta foto bukti yang Anda kirimkan.
- **Data Perangkat & Teknis:** Token notifikasi (*Firebase Cloud Messaging*), jenis perangkat, versi aplikasi, dan log error untuk menjaga stabilitas layanan.

### 2.2 Khusus Pengguna Aplikasi Puro (Pembeli)
- **Lokasi Saat Aplikasi Dibuka (*Foreground Location*):** Digunakan hanya saat Anda membuka aplikasi untuk mendeteksi zona layanan Kabupaten Purworejo, menampilkan UMKM terdekat, memilih titik alamat antar, dan menghitung jarak ongkir. **Aplikasi Puro (Pembeli) TIDAK mengakses lokasi latar belakang (*Background Location*).**

### 2.3 Khusus Mitra UMKM (PuroMitra)
- **Data Usaha & Verifikasi (KYC):** Foto KTP pemilik usaha, foto tampak depan warung/toko, titik koordinat toko, katalog menu/produk, serta data rekening bank/e-wallet untuk pencairan pendapatan.
- **Aplikasi PuroMitra TIDAK mengakses lokasi latar belakang (*Background Location*).**

### 2.4 Khusus Mitra Driver (PuroDriver) — Pengungkapan Lokasi Latar Belakang (*Background Location Disclosure*)
- **Data Verifikasi (KYC) & Kendaraan:** Foto KTP, swafoto dengan KTP, foto SIM C aktif, STNK, foto kendaraan beserta plat nomor, dan data rekening pencairan.
- **Data Lokasi Latar Belakang (*ACCESS_BACKGROUND_LOCATION*):**
  > **PuroDriver mengumpulkan data lokasi bahkan saat aplikasi ditutup atau tidak sedang digunakan di layar depan, HANYA ketika Mitra Driver mengaktifkan saklar status `ONLINE` atau sedang menjalankan pengantaran aktif.** Data ini digunakan secara eksklusif untuk: (1) mencocokkan order terdekat di wilayah Purworejo secara adil, (2) menampilkan pergerakan pengantaran secara *real-time* kepada Pembeli dan Admin demi keamanan paket/pesanan, dan (3) menghitung jarak pengantaran secara akurat. Pengumpulan lokasi latar belakang **langsung berhenti** saat Mitra Driver mematikan saklar ke status `OFFLINE`.

---

## 3. Tujuan Penggunaan Data
1. Memproses pemesanan makanan, belanja barang UMKM, *self-pickup*, dan pengiriman paket di wilayah Kabupaten Purworejo.
2. Memverifikasi keaslian identitas Mitra UMKM & Mitra Driver untuk mencegah penipuan dan akun fiktif.
3. Memproses pembayaran non-tunai melalui penyedia gerbang pembayaran berizin Bank Indonesia (**Midtrans**) dan pencairan saldo mitra.
4. Menyediakan dukungan **Customer Service (CS)**, menangani komplain/refund, serta mencegah penyalahgunaan pembayaran tunai (COD).
5. Mengirim notifikasi status pesanan secara *real-time*.

---

## 4. Penyimpanan, Keamanan & Pihak Ketiga
- **Perlindungan Dokumen KYC:** Seluruh foto KTP, swafoto KTP, SIM C, dan STNK disimpan di penyimpanan objek terenkripsi bersifat **privat** (tidak pernah dapat diakses melalui tautan publik) dan hanya dapat dilihat oleh admin verifikasi melalui tautan bertanda tangan (*presigned URL*) berbatas waktu maksimal 5 menit.
- **Kami TIDAK Pernah Menjual Data Anda:** Data pribadi hanya dibagikan secara terbatas kepada pihak yang diperlukan untuk menyelesaikan pesanan Anda:
  - **Midtrans (PT Midtrans):** Pemrosesan pembayaran QRIS, Virtual Account, dan E-Wallet.
  - **Google / Firebase:** Autentikasi *Google Sign-In* dan pengiriman push notification (*FCM*).
  - **Meta WhatsApp Cloud API:** Verifikasi nomor WhatsApp berbasis pesan masuk (*user-initiated*).
  - **Pihak dalam Pesanan:** Nama, alamat antar, dan kontak terkait pesanan hanya ditampilkan kepada UMKM & Driver yang sedang menangani pesanan aktif tersebut.

---

## 5. Hak Pengguna & Penghapusan Akun
Anda berhak untuk mengakses, memperbarui, menarik persetujuan izin lokasi/notifikasi di pengaturan perangkat, maupun meminta **penghapusan akun permanen** kapan saja melalui menu **Profil → Hapus Akun** di dalam aplikasi atau melalui halaman web `https://puro.id/delete-account`.

---

## 6. Perubahan Kebijakan & Kontak
Jika ada pembaruan signifikan pada Kebijakan Privasi ini, kami akan memberitahukannya melalui aplikasi atau email. Pertanyaan atau pengaduan terkait privasi dapat disampaikan ke **CS Puro** melalui email `halo@puro.id` atau menu **Pusat Bantuan** di dalam aplikasi.
