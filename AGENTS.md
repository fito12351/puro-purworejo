# AGENTS.md — Puro Engineering & AI Agent Constitution

> **BACA FILE INI PERTAMA KALI** sebelum menulis, mengubah, atau meng-generate satu baris kode pun di repositori **Puro**.  
> Semua AI Coding Agent & developer wajib mematuhi aturan di dokumen ini dan menyelaraskan implementasi dengan:
> - [PRD-Purworejo-Hub.md](./PRD-Purworejo-Hub.md)
> - [docs/schema.prisma](./docs/schema.prisma)
> - [docs/API-AND-STATE-MACHINE.md](./docs/API-AND-STATE-MACHINE.md)
> - [docs/SCREEN-FLOW.md](./docs/SCREEN-FLOW.md)

---

## 1. Arsitektur Monorepo (Full TypeScript)

```text
purworejo-hub/
├── apps/
│   ├── api/                 # Backend NestJS/Fastify + Socket.IO + BullMQ + Prisma
│   ├── buyer-app/           # Expo React Native — Puro (Pembeli)
│   ├── merchant-app/        # Expo React Native — PuroMitra
│   ├── driver-app/          # Expo React Native — PuroDriver
│   └── web/                 # Next.js App Router — Landing Page (Softy) + Web Admin
├── packages/
│   ├── shared/              # SINGLE SOURCE OF TRUTH: Zod schemas, DTOs, enums, fee calculator
│   ├── ui-softy/            # Design tokens Purworejo & komponen UI Softy lintas app
│   └── config/              # Shared ESLint, TypeScript, Tailwind configs
├── infra/                   # Docker Compose, Caddy/Nginx, OSRM, skrip backup Postgres
└── docs/                    # PRD, schema.prisma, API contract, Screen Flow, SOP & Legal
```

### Aturan Ketat Monorepo
1. **Single Source of Truth (`packages/shared`):**
   - Seluruh tipe request/response API, enum status order, konstanta tarif default, dan skema validasi **WAJIB** didefinisikan sekali di `packages/shared` menggunakan **Zod**, lalu diimpor oleh `apps/api`, `apps/web`, dan ketiga mobile app.
   - **DILARANG** menduplikasi interface DTO atau enum status secara manual di masing-masing app.
2. **Type Safety Ketat:**
   - `strict: true` wajib aktif di seluruh `tsconfig.json`.
   - **DILARANG** memakai `any` (kecuali wrapper library eksternal dengan komentar alasan jelas).
   - Setiap perubahan kode wajib lolos `pnpm typecheck`, `pnpm lint`, dan `pnpm test` sebelum dianggap selesai.

---

## 2. Aturan Keras Finansial, Ledger & Pembayaran (ZERO-TOLERANCE)

Kesalahan pada logika uang berakibat langsung pada kerugian nyata UMKM & Driver. Patuhi tanpa pengecualian:

1. **Integer Rupiah Only:**
   - Semua nominal uang disimpan sebagai **`Int` / `BigInt` Rupiah bulat** (contoh: `30000`, BUKAN `30000.00` float/decimal yang rawan *floating-point rounding error*).
2. **Double-Entry / Immutable Ledger Wajib:**
   - **DILARANG KERAS** melakukan `UPDATE wallets SET pending_balance = ...` atau `available_balance = ...` secara telanjang tanpa mencatat baris mutasi yang sesuai di tabel `wallet_transactions` dalam **1 database transaction** yang sama.
   - Baris di `wallet_transactions` bersifat **append-only (immutable)** — tidak boleh di-`UPDATE` atau di-`DELETE`. Jika ada koreksi/refund, buat entri pembalik (*reversal entry*).
3. **Concurrency & Anti-Double-Spend:**
   - Semua mutasi saldo (`creditPending`, `releaseSettlementBatch`, `requestWithdraw`, `completeWithdraw`, `deductDriverDeposit`) **WAJIB** menggunakan database transaction dengan row-level lock (`SELECT ... FOR UPDATE` pada baris `wallets`) dan **`idempotency_key` unik**.
4. **Pemisahan `pending_balance` vs `available_balance` (Tanpa Dana Talangan):**
   - Saat order Non-Tunai berstatus `COMPLETED`, hak UMKM (95%) & hak Driver (90% ongkir) **WAJIB** masuk ke `pending_balance` terlebih dahulu.
   - Saldo hanya boleh berpindah ke `available_balance` ketika Admin mengonfirmasi **`SettlementBatch`** (dana Midtrans H+1 s/d H+2 hari kerja telah mendarat di rekening bank Puro), kecuali `SystemConfig.settlement_release_mode` diubah ke `INSTANT_RELEASE` di fase lanjutan.
   - Penarikan dana (*Withdraw*) **HANYA** boleh memotong `available_balance` (tidak pernah `pending_balance`).
5. **Verifikasi Webhook Midtrans:**
   - Endpoint webhook Midtrans **WAJIB** memverifikasi `SHA-512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` sebelum memproses perubahan status.
   - Wajib *idempotent*: jika Midtrans mengirim webhook `settlement` 2x untuk order yang sama, kredit/perubahan status hanya terjadi 1x.
6. **Kepatuhan Regulasi QRIS Bank Indonesia:**
   - **DILARANG** menampilkan label *"Biaya Admin QRIS"* atau membebankan surcharge khusus QRIS kepada pembeli.
   - Gunakan label **`Biaya Layanan Aplikasi`** yang seragam dan transparan.
7. **Tarif & Komisi Tidak Boleh Hardcode:**
   - Semua angka (komisi UMKM `5%`, potongan driver `10%`, platform fee Delivery `Rp2.000`, Self-Pickup `Rp1.000`, ongkir dasar, ongkir/km, limit COD `Rp50.000`, jarak maks `12 km`) **WAJIB** dibaca dari tabel `system_configs` dan di-snapshot ke kolom order saat transaksi dibuat (agar perubahan tarif di masa depan tidak merusak angka order lama!).
8. **Abstraksi Payout Provider:**
   - Modul pencairan dana harus melalui interface `PayoutProvider` dengan `ManualAdminPayoutAdapter` aktif di MVP dan stub siap pakai `MidtransIrisPayoutAdapter` untuk Fase 2.

---

## 3. Aturan Keamanan, Auth & Kepatuhan Google Play Store

1. **Auth Rp0 Biaya OTP:**
   - Login utama via **Google Sign-In** + fallback Email/Password (Email OTP via Resend free tier).
   - Verifikasi nomor WA memakai **Reverse WhatsApp Verification** via webhook **Meta WhatsApp Cloud API Resmi** (pesan masuk *user-initiated* = Rp0). **DILARANG** mengintegrasikan library WA unofficial (Baileys/WAHA) untuk spam OTP keluar.
2. **Isolasi Izin Android (Kritis untuk Lolos Play Store):**
   - `ACCESS_BACKGROUND_LOCATION` dan Foreground Location Service **HANYA** boleh ada di `apps/driver-app`.
   - **DILARANG** menambahkan izin background location ke `apps/buyer-app` atau `apps/merchant-app`.
   - `apps/driver-app` wajib menampilkan layar *Prominent Disclosure* sebelum meminta izin lokasi latar belakang.
3. **Proteksi Dokumen KYC Sensitif:**
   - Foto KTP, selfie KTP, SIM C, dan STNK **WAJIB** disimpan di bucket MinIO/R2 **PRIVATE**.
   - **DILARANG** menyimpan atau mengekspos URL publik permanen untuk file KYC — Web Admin wajib mengaksesnya melalui *Presigned URL* berdurasi maks 5 menit.
4. **Kepatuhan Penghapusan Akun Play Store:**
   - Ketiga mobile app & `apps/web/delete-account` wajib menyediakan alur hapus akun (soft-delete + anonimisasi PII sambil tetap mempertahankan catatan akuntansi `wallet_transactions` yang dianonimkan untuk audit).
5. **Larangan Lambang Resmi Pemerintah:**
   - **DILARANG** memakai lambang perisai resmi Pemkab Purworejo di ikon, splash screen, atau materi aplikasi agar tidak ditolak kebijakan *Government Affiliation* Play Store.

---

## 4. Aturan Desain Visual (`Softy × Purworejo`)

Seluruh UI di 3 Mobile App, Landing Page, dan Web Admin wajib mengambil token dari `packages/ui-softy`:

- **Palet Wajib:**
  - `--ink: #172620` (teks utama, border `2px solid`, hard offset shadow)
  - `--primary: #1F8A5B` (Hijau Purworejo — dominan App Pembeli)
  - `--primary-deep: #146340`
  - `--secondary: #6D3BB3` (Ungu Manggis Kaligesing — dominan App Merchant & aksen eyebrow)
  - `--accent: #F6C945` (Kuning Emas Purworejo — tombol CTA utama & dominan App Driver)
  - `--surface-green: #EAF7F0` · `--surface-purple: #F3ECFC` · `--surface-yellow: #FEF6D8`
- **Karakter Tactile `Softy`:**
  - Border **`2px solid #172620`** pada kartu utama, tombol CTA, dan badge.
  - **Hard offset shadow tanpa blur** (`0 4px 0 #172620` pada tombol, `0 5px 0 #172620` pada kartu; pada React Native gunakan layer backdrop solid dengan offset `top: 4, left: 0` karena Android `elevation` tidak bisa menghasilkan zero-blur hard shadow!).
  - Font bulat **`Baloo 2`** (heading, tombol, harga `tabular-nums`) + **`Nunito`** (body copy).
  - Radius membulat ramah (`999px` pill, `20px–28px` kartu).

---

## 5. Aturan Geofencing, Maps & Real-Time Dispatch

1. **Geofencing Khusus Kabupaten Purworejo:**
   - Validasi setiap alamat antar (*Delivery* & *PuroKirim*) menggunakan PostGIS `ST_Contains` terhadap polygon `geofence_zones` yang berstatus `is_active = true`.
   - Untuk **Self-Pickup**, hanya alamat toko (`merchant`) yang wajib berada di zona aktif; pembeli dari mana saja di dalam batas Kabupaten Purworejo boleh memesan.
   - Jarak rute dihitung via **self-hosted OSRM** (fallback Haversine × 1.35 hanya jika OSRM sementara *unreachable* + log alert).
2. **Auto-Offer Dispatch Berantai:**
   - Lokasi driver online disimpan di **Redis GEO** (`drivers:online:geo`) dengan TTL heartbeat 90 detik agar driver yang putus sinyal otomatis tidak ditawari order.
   - Setiap tawaran order dicatat di `order_offers` dan dijadwalkan timeout **30 detik** via **BullMQ**.
   - Jika gagal setelah `max_offer_attempts` (default 5 kandidat atau 3 menit), status order masuk `NEEDS_ADMIN_DISPATCH` dan memicu alert real-time di Web Admin.
3. **Integritas State Machine Order:**
   - Perubahan status order **WAJIB** melewati service terpusat `OrderStateMachine.transition(orderId, nextStatus, actor)` — dilarang mengubah kolom `orders.status` langsung dari controller.
   - Setelah Merchant klik **Terima (`MERCHANT_ACCEPTED`)**, pembeli **TIDAK BOLEH** membatalkan order secara sepihak.

---

## 6. Standar Testing & Definisi Selesai (Definition of Done)

Sebelum AI Agent melaporkan sebuah fitur selesai:
1. **Unit test wajib** untuk semua kalkulasi di `packages/shared` (ongkir, komisi 5%, potongan driver 10%, batas COD) dan semua logika di `WalletLedgerService` (termasuk tes *concurrent withdraw* & *idempotent webhook*).
2. **Zero TypeScript & Lint Error:** `pnpm typecheck && pnpm lint` harus lulus bersih.
3. **Seed Data Lengkap:** Perubahan skema database wajib memperbarui `prisma/seed.ts` (termasuk 4 kecamatan Wave 1 Purworejo, `SystemConfig` default, dan 3 akun demo reviewer Google Play).
