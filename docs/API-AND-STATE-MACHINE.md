# Kontrak API, State Machine Order & Event WebSocket — Puro

> **Tujuan:** Menjadi spesifikasi tunggal untuk backend (`apps/api`), 3 aplikasi mobile (`buyer-app`, `merchant-app`, `driver-app`), dan Web Admin (`apps/web`). Semua payload request & response wajib dikodekan dengan **Zod** di `packages/shared`.

---

## 1. Konvensi Umum API

- **Base URL Production:** `https://api.puro.id/v1`
- **Base URL Staging:** `https://staging-api.puro.id/v1`
- **Auth Header:** `Authorization: Bearer <access_token>` (JWT 15 menit + Refresh Token 30 hari di httpOnly/SecureStore).
- **Format Response Standar:**
  ```json
  // Sukses
  { "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 45 } }

  // Error
  { "success": false, "error": { "code": "OUT_OF_GEOFENCE", "message": "Puro saat ini khusus melayani wilayah Purworejo." } }
  ```
- **Idempotency Header:** Endpoint pembuatan order (`POST /orders`) & penarikan saldo (`POST /wallets/withdraw`) wajib menerima header `Idempotency-Key: <uuid>`.

---

## 2. State Machine Order (Aturan Transisi Ketat)

Seluruh perubahan status order **WAJIB** melewati `OrderStateMachine.transition()`. Transisi di luar tabel di bawah wajib melempar error `409 INVALID_STATE_TRANSITION`.

| Status Awal | Status Berikutnya | Aktor yang Boleh | Side Effect Wajib |
| :--- | :--- | :--- | :--- |
| `PENDING_PAYMENT` | `WAITING_MERCHANT` | Midtrans Webhook (`PAID`) | Khusus `PURO_FOOD` / `PURO_MART`; kirim push notification + ringtone ke Merchant |
| `PENDING_PAYMENT` | `SEARCHING_DRIVER` | Midtrans Webhook (`PAID`) | Khusus `PURO_KIRIM`; langsung jalankan `DispatchService.startAutoOffer()` |
| `PENDING_PAYMENT` | `CANCELLED` | Buyer / Cron Timeout (15 mnt) | Tutup transaksi Midtrans |
| `WAITING_MERCHANT` | `MERCHANT_PREPARING` | Merchant | **Kunci tombol batal pembeli**; jika `DELIVERY`, mulai cari driver (langsung atau saat siap sesuai estimasi) |
| `WAITING_MERCHANT` | `CANCELLED` | Merchant / Buyer / Cron Timeout (10 mnt) | Jika sudah bayar Non-Tunai → catat `ORDER_REFUND` |
| `MERCHANT_PREPARING` | `READY_FOR_PICKUP` | Merchant | Jika `SELF_PICKUP` → generate **PIN 4-digit** & notif Buyer. Jika `DELIVERY` & belum ada driver → `SEARCHING_DRIVER` |
| `READY_FOR_PICKUP` | `COMPLETED` | Merchant (verifikasi PIN 4-digit) | Khusus `SELF_PICKUP`: jalankan `WalletLedgerService.creditPendingOnOrderCompleted()` |
| `SEARCHING_DRIVER` | `DRIVER_ASSIGNED` | Driver (terima offer ≤ 30 dtk) | Set `driver.isBusy = true`, batalkan job timeout BullMQ, notif Buyer & Merchant |
| `SEARCHING_DRIVER` | `NEEDS_ADMIN_DISPATCH` | Sistem (gagal 5 kandidat / 3 mnt) | Kirim alert real-time ke Web Admin |
| `NEEDS_ADMIN_DISPATCH` | `DRIVER_ASSIGNED` | Admin (manual assign) | Set `driver.isBusy = true`, kirim push notification ke Driver terpilih |
| `NEEDS_ADMIN_DISPATCH` | `CANCELLED` | Admin | Refund otomatis jika Non-Tunai |
| `DRIVER_ASSIGNED` | `DRIVER_AT_PICKUP` | Driver | Validasi jarak GPS driver ≤ 200m dari titik pickup (warning jika jauh) |
| `DRIVER_AT_PICKUP` | `ON_DELIVERY` | Driver (wajib upload `pickupProofPhotoUrl`) | Notif Buyer bahwa pesanan sedang diantar; aktifkan live map tracking |
| `ON_DELIVERY` | `COMPLETED` | Driver (wajib upload `deliveryProofPhotoUrl`) | Set `driver.isBusy = false`; jalankan **Ledger Split Otomatis** (`pending_balance` untuk Non-Tunai / potong `deposit_balance` untuk COD) |
| *(Status Aktif)* | `CANCELLED` | Admin (Force Cancel) | Wajib isi `cancelReason`, catat `AuditLog`, bebaskan `driver.isBusy`, proses refund jika perlu |

---

## 3. Daftar Endpoint Inti REST API

### 3.1 Auth & Reverse WhatsApp Verification (Rp0)
- `POST /auth/google` — Login/daftar 1-klik dengan Google ID Token
- `POST /auth/register-email` · `POST /auth/login-email` — Fallback login email + password / Email OTP
- `POST /auth/refresh` · `POST /auth/logout`
- `POST /auth/wa-verify/request` — Generate kode unik (misal `PURO-48291`, berlaku 10 menit) & kembalikan deep link `https://wa.me/628xxxx?text=VERIFIKASI%20PURO-48291`
- `GET /auth/wa-verify/status` — Cek apakah nomor WA sudah terverifikasi
- `POST /webhooks/meta-whatsapp` — Webhook resmi Meta Cloud API (verifikasi *hub.verify_token* + parsing kode `PH-xxxxx` dari pesan masuk gratis → tandai `user.phoneVerifiedAt = now()`)
- `DELETE /users/me` — Permintaan hapus akun (kepatuhan Google Play Store)

### 3.2 Geofencing, Peta & Estimasi Tarif
- `GET /geofence/check?lat=&lng=` — Cek apakah titik berada di Kabupaten Purworejo & zona Wave aktif (`allowedDelivery`, `allowedSelfPickup`, `zoneName`)
- `POST /pricing/quote` — Hitung jarak via **OSRM self-hosted**, estimasi durasi, ongkir, biaya layanan aplikasi, dan eligibilitas COD (`maxCodAmountRp`)

### 3.3 Buyer App (`apps/buyer-app`)
- `GET /home` — Banner promo, kategori cepat, UMKM terdekat & populer di zona aktif
- `GET /merchants?category=&search=&selfPickupOnly=&lat=&lng=` — Pencarian toko & menu
- `GET /merchants/:id` — Detail toko, jam buka, rating, dan katalog produk + varian
- `GET /addresses` · `POST /addresses` · `PATCH /addresses/:id` · `DELETE /addresses/:id`
- `POST /orders` — Buat order (`PURO_FOOD`, `PURO_MART`, `PURO_KIRIM`), kembalikan Snap Token Midtrans (jika Non-Tunai) atau langsung aktifkan order (jika COD)
- `GET /orders` · `GET /orders/:id` — Daftar & detail order + timeline status
- `POST /orders/:id/cancel` — Batal (hanya valid sebelum `MERCHANT_PREPARING`)
- `POST /orders/:id/reviews` — Beri rating & ulasan untuk Merchant dan/atau Driver

### 3.4 Merchant App (`apps/merchant-app`)
- `POST /merchant/apply` — Daftar UMKM baru (upload KYC KTP & foto toko ke MinIO private via presigned upload URL)
- `GET /merchant/profile` · `PATCH /merchant/profile` — Update jam operasional, toggle `isOpen`, rekening bank
- `GET /merchant/products` · `POST /merchant/products` · `PATCH /merchant/products/:id` · `DELETE /merchant/products/:id`
- `GET /merchant/orders?status=` — Antrean pesanan masuk & riwayat
- `POST /merchant/orders/:id/accept` · `POST /merchant/orders/:id/reject`
- `POST /merchant/orders/:id/ready` — Tandai siap diambil
- `POST /merchant/orders/:id/verify-pickup` — Validasi PIN 4-digit untuk `SELF_PICKUP` → `COMPLETED`
- `GET /merchant/wallet` — Lihat `pendingBalanceRp`, `availableBalanceRp`, & riwayat mutasi
- `POST /merchant/wallet/withdraw` — Ajukan penarikan dari `availableBalanceRp`
- `GET /merchant/analytics?range=day|week|month` — Ringkasan omzet

### 3.5 Driver App (`apps/driver-app`)
- `POST /driver/apply` — Daftar Driver baru (upload KTP, selfie KTP, SIM C, STNK, foto motor ke MinIO private)
- `PATCH /driver/availability` — Toggle `isOnline` (wajib akun `APPROVED`)
- `POST /driver/location` — Heartbeat lokasi GPS (fallback REST selain WebSocket → update Redis `GEOADD`)
- `POST /driver/offers/:offerId/accept` · `POST /driver/offers/:offerId/reject`
- `POST /driver/orders/:id/arrived-pickup`
- `POST /driver/orders/:id/pickup` — Upload foto bukti pickup → `ON_DELIVERY`
- `POST /driver/orders/:id/complete` — Upload foto bukti serah terima (+ konfirmasi uang COD jika COD) → `COMPLETED`
- `GET /driver/wallet` — Lihat `pendingBalanceRp`, `availableBalanceRp`, `depositBalanceRp`, & riwayat mutasi
- `POST /driver/wallet/withdraw` — Ajukan penarikan dari `availableBalanceRp`
- `POST /driver/wallet/topup-deposit` — Top-up deposit COD (via Midtrans atau transfer dari `availableBalanceRp`)

### 3.6 Customer Service & Helpdesk (Pembeli, UMKM & Driver)
- `POST /support/tickets` — Buat tiket komplain baru (opsional `orderId`, kategori, deskripsi, upload foto bukti via `/uploads/presign`)
- `GET /support/tickets` · `GET /support/tickets/:id` — Daftar & detail tiket milik user + riwayat chat CS
- `POST /support/tickets/:id/messages` — Kirim balasan chat ke CS (juga tersedia via WebSocket `support:send`)
- `GET /support/faq` — Daftar FAQ dinamis per role (`BUYER`, `MERCHANT`, `DRIVER`) + nomor/link WhatsApp CS resmi

### 3.7 Webhooks & Media Upload
- `POST /webhooks/midtrans` — Terima notifikasi Midtrans (verifikasi SHA-512, idempotent)
- `POST /uploads/presign` — Dapatkan presigned PUT URL ke MinIO/R2 (pisahkan bucket `public-media` untuk foto produk/bukti antar vs `private-kyc` untuk KTP/SIM/STNK)

### 3.8 Web Admin (`apps/web/admin`)
- `GET /admin/dashboard` — KPI harian (order, GMV, pendapatan bersih, driver online, order butuh fallback, tiket CS terbuka)
- `GET /admin/merchants/pending` · `POST /admin/merchants/:id/verify` (approve/reject + presigned URL 5 menit untuk lihat KYC)
- `GET /admin/drivers/pending` · `POST /admin/drivers/:id/verify`
- `GET /admin/geofence-zones` · `PATCH /admin/geofence-zones/:id` (saklar ON/OFF kecamatan)
- `GET /admin/config` · `PATCH /admin/config` (ubah komisi %, potongan driver %, biaya layanan, ongkir, limit COD)
- `GET /admin/orders/live` · `POST /admin/orders/:id/assign-driver` · `POST /admin/orders/:id/force-cancel`
- `GET /admin/settlements/unsettled-payments` — Daftar transaksi Midtrans `PAID` yang belum masuk batch settlement
- `POST /admin/settlements/batches` · `POST /admin/settlements/batches/:id/confirm` — **Konfirmasi dana Midtrans cair ke bank → otomatis lepas `pendingBalanceRp` → `availableBalanceRp`**
- `GET /admin/withdraws` · `GET /admin/withdraws/export-csv` · `POST /admin/withdraws/:id/complete` · `POST /admin/withdraws/:id/reject`
- `GET /admin/support/tickets?status=&priority=` · `GET /admin/support/tickets/:id` — Inbox & detail tiket CS beserta info order terkait
- `PATCH /admin/support/tickets/:id/assign` — Ambil/tugaskan tiket ke admin CS
- `POST /admin/support/tickets/:id/messages` — Balas chat CS secara real-time
- `PATCH /admin/support/tickets/:id/resolve` — Selesaikan tiket (+ catatan resolusi & catat `AuditLog`)

---

## 4. Kontrak WebSocket Realtime (`Socket.IO`)

Autentikasi koneksi memakai JWT di `handshake.auth.token`.

| Event | Arah | Payload Ringkas | Kegunaan |
| :--- | :--- | :--- | :--- |
| `driver:location:update` | Driver → Server | `{ lat, lng, heading, speed }` | Update Redis GEO tiap 5 detik saat online/antar |
| `order:driver:location` | Server → Buyer & Admin | `{ orderId, lat, lng, etaSec }` | Gerakkan pin motor driver realtime di peta Buyer |
| `order:status:changed` | Server → Buyer/Merchant/Driver | `{ orderId, status, updatedAt }` | Update timeline order tanpa refresh |
| `driver:offer:new` | Server → Driver | `{ offerId, orderSummary, expiresAt }` | Munculkan layar Auto-Offer + alarm 30 detik |
| `driver:offer:expired` | Server → Driver | `{ offerId }` | Tutup layar tawaran otomatis saat timeout |
| `chat:send` | Client → Server | `{ orderId, channel, body, imageUrl? }` | Kirim pesan in-app chat |
| `chat:message` | Server → Room Order | `{ id, senderId, body, createdAt }` | Terima pesan realtime |
| `admin:dispatch:alert` | Server → Web Admin | `{ orderId, orderCode, reason }` | Bunyikan notifikasi fallback manual dispatch |
| `support:ticket:new` | Server → Web Admin CS | `{ ticketId, ticketCode, priority, role }` | Alert tiket CS baru (suara khusus jika `URGENT`) |
| `support:send` | User / Admin → Server | `{ ticketId, body, imageUrl? }` | Kirim pesan di ruang Live Chat CS |
| `support:message` | Server → Room Ticket | `{ id, ticketId, senderId, isAdmin, body, createdAt }` | Terima balasan Live Chat CS secara real-time |
