# SOP Operasional 1 Halaman — Mitra, Pembeli, CS & Keuangan Puro

> **Kegunaan:** Dokumen panduan praktis untuk dibagikan saat *onboarding* UMKM pilot, *briefing* grup WA Driver kloter 1, serta pegangan kerja harian Tim Internal **Puro**.

---

## 1. SOP Mitra UMKM (**PuroMitra**)
1. **Jam Buka & Stok:** Selalu nyalakan saklar **BUKA** saat warung beroperasi dan matikan (**TUTUP**) saat istirahat/habis agar tidak mendapat order saat tutup. Matikan toggle produk yang sedang habis.
2. **Harga Jujur & Komisi 5%:** Komisi Puro hanya **5%** — sangat disarankan menyamakan harga di aplikasi dengan harga asli di warung agar pembeli Purworejo makin sering pesan ulang.
3. **Respon Cepat Order Masuk:** Terima/tolak order maksimal dalam **5 menit** (sistem otomatis membatalkan di menit ke-10 jika tidak direspons).
4. **Kemasan Aman:** Pastikan kuah/minuman diikat rapat & dipisah rapi agar tidak tumpah saat dibawa motor driver.
5. **Serah Terima Self-Pickup:** Wajib minta & masukkan **PIN 4-digit** dari HP pembeli sebelum menyerahkan pesanan agar saldo langsung tercatat.
6. **Pencairan Pendapatan:** Saldo transaksi Non-Tunai langsung masuk **Saldo Tertahan** saat order selesai, lalu pindah ke **Saldo Siap Tarik** dalam **H+1 s/d H+2 hari kerja (Senin–Jumat)** mengikuti kliring bank/Midtrans. Ajukan *Tarik Saldo* kapan saja dari Saldo Siap Tarik.

---

## 2. SOP Mitra Driver (**PuroDriver**)
1. **Siap Narik & GPS:** Aktifkan status **ONLINE** hanya saat benar-benar siap menerima order dan pastikan izin lokasi latar belakang aktif serta baterai HP memadai.
2. **Respon Tawaran 30 Detik:** Setiap tawaran order punya batas **30 detik**. Tolak secara sopan jika memang tidak bisa mengambil, jangan biarkan menggantung berulang kali.
3. **Wajib Foto Bukti 2 Kali:**
   - **Foto 1 (Saat Pickup):** Foto pesanan/paket sebelum berangkat dari warung/pengirim.
   - **Foto 2 (Saat Serah Terima):** Foto pesanan diterima pembeli/penerima (atau diletakkan di titik aman atas izin pembeli).
4. **Aturan COD (Maks. Rp50.000):**
   - Pastikan **Saldo Deposit COD** minimal **Rp10.000** agar tetap bisa menerima order COD.
   - Bayar 100% harga pesanan ke warung saat pickup, lalu tagih 100% total tagihan (harga + ongkir + biaya layanan) ke pembeli saat sampai. Potongan ongkir 10% + biaya layanan otomatis terpotong dari Saldo Deposit Driver.
   - Jika pembeli COD tidak bisa dihubungi > 10 menit di lokasi tujuan, **JANGAN dibatalkan sepihak** — langsung klik **Hubungi CS Darurat** dan kirim bukti chat/panggilan!
5. **PuroKirim (Keamanan Paket):** Wajib cek kesesuaian berat (≤ 20 kg) dan tolak tegas paket yang dicurigai berisi barang terlarang/berbahaya.
6. **Pencairan Ongkir Non-Tunai:** Ongkir bersih (**90%**) langsung tercatat di Saldo Tertahan dan pindah ke Saldo Siap Tarik dalam **H+1 s/d H+2 hari kerja (Senin–Jumat)**.

---

## 3. SOP Penanganan Masalah Lapangan & Customer Service (CS)

**Jam Layanan CS:** Setiap hari pukul **08.00 – 21.00 WIB** *(SLA respon pertama: ≤ 5 menit untuk order aktif/darurat, ≤ 2 jam untuk tiket umum).*

| Kasus di Lapangan | Bukti yang Dicek CS | Keputusan Standar |
| :--- | :--- | :--- |
| **Makanan tumpah / rusak di jalan** | Foto pickup vs foto tiba | Jika kemasan warung rapi namun tumpah di jalan → mediasi ganti sebagian/penuh dari driver/dana cadangan CS + edukasi driver. Jika kemasan warung buruk → edukasi/koreksi UMKM. |
| **Item kurang / salah menu dari warung** | Foto pesanan diterima + struk/detail order | Refund parsial senilai item yang kurang ke Pembeli; saldo UMKM disesuaikan via `ADMIN_ADJUSTMENT` ber-audit. |
| **Pembeli COD fiktif / tidak bisa dihubungi > 15 menit** | Bukti panggilan/chat driver + GPS tiba di lokasi | Admin CS lakukan *Force Cancel*, catat **Strike #1/#2** pada akun Pembeli (**2x strike = auto-blokir COD permanen**), dan bantu lindungi driver agar tidak rugi besar. |
| **Order gagal dapat driver (status `NEEDS_ADMIN_DISPATCH`)** | Alert Web Admin | Admin CS kontak grup WA Driver terdekat untuk *Manual Assign* dalam 5 menit; jika tetap nihil, hubungi Pembeli untuk konfirmasi batal & refund 100%. |
| **Komplain saldo / withdraw belum masuk** | Cek mutasi `WalletTransaction` + bukti transfer BI-FAST/Flip | Kirim bukti transfer ke mitra; jika rekening salah/gagal transfer, lakukan `WITHDRAW_REJECTED_REVERSAL` agar saldo kembali ke `Available Balance`. |

---

## 4. Jadwal Rutin Harian Tim Keuangan Admin (Senin – Jumat)
1. **Pukul 14.00 – 15.00 WIB (Rekonsiliasi Midtrans):**
   - Cek mutasi rekening bank khusus **Puro** terhadap pelimpahan dana (*settlement*) dari dashboard **Midtrans MAP**.
   - Cocokkan jumlah transaksi di Web Admin → buat **`SettlementBatch`** → klik **Konfirmasi Dana Cair ke Bank** → saldo UMKM & Driver terkait otomatis berpindah dari *Pending* → *Available*.
2. **Pukul 15.00 – 17.00 WIB (Eksekusi Withdraw Mitra):**
   - Buka menu **Antrean Withdraw** di Web Admin → klik **Export CSV** → lakukan transfer via BI-FAST / Flip Business → upload bukti transfer & klik **Tandai Selesai** untuk tiap permintaan.
3. **Sabtu, Minggu & Tanggal Merah:** Layanan CS & pemantauan order **tetap buka**; proses kliring bank & transfer withdraw mengikuti hari kerja berikutnya (Senin/Selasa).
