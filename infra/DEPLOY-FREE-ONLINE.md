# Panduan Deploy Server Online Gratis Puro (Rp0 — Siap Pindah ke VPS Sendiri)

Stack ini dirancang **100% portabel** lewat Docker & Environment Variables:
- **Database PostgreSQL + PostGIS + Private KYC Storage**: Supabase Free Tier
- **Backend API (Fastify + Socket.IO + Prisma)**: Render Free Tier (region Singapore, tanpa kartu kredit)
- **Web Landing Page + Admin Command Center (Next.js)**: Vercel Free Tier
- **3 Android APK (Puro, PuroMitra, PuroDriver)**: GitHub Actions otomatis inject `EXPO_PUBLIC_API_URL`

---

## 1. Setup Database & KYC Storage di Supabase (Gratis)
1. Buka https://supabase.com -> **Login with GitHub** -> **New Project** (pilih region **Singapore**).
2. Di menu **Database -> Extensions**, cari **`postgis`** lalu aktifkan (**Enable**).
3. Di menu **Storage**, buat bucket baru bernama **`puro-private-kyc`** dengan opsi **Public bucket = OFF (Private)**.
4. Buka **Project Settings -> Database -> Connection string (URI)** -> pilih mode **Session pooler** atau **Direct connection** -> salin `DATABASE_URL` (ganti `[YOUR-PASSWORD]` dengan password DB kamu).
5. Buka **Project Settings -> API** -> catat `Project URL` (`SUPABASE_URL`) dan `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`).

---

## 2. Deploy Backend API di Render Free (1-Klik Blueprint)
1. Buka https://dashboard.render.com -> **Login with GitHub**.
2. Klik **New +** -> **Blueprint** -> pilih repo `fito12351/puro-purworejo`.
3. Render otomatis membaca `render.yaml` (`apps/api/Dockerfile`). Isi env variable berikut:
   - `DATABASE_URL`: paste URI PostgreSQL dari Supabase
   - `SUPABASE_URL`: paste Project URL Supabase
   - `SUPABASE_SERVICE_ROLE_KEY`: paste service_role key Supabase
   - `CORS_ORIGINS`: isi nanti dengan URL Vercel (contoh `https://puro-web.vercel.app`) — kosongkan dulu saat pertama deploy agar semua origin sementara diterima.
   - *(Opsional)* `MIDTRANS_SERVER_KEY`: isi Server Key Sandbox Midtrans kalau sudah punya; kalau kosong tetap bisa dites via Sandbox Pay.
4. Klik **Apply**. Saat boot pertama, container otomatis menjalankan `prisma db push` + **auto-seed** (16 kecamatan Purworejo + 4 Wave 1 aktif + Super Admin + 3 Akun Reviewer Google Play + Katalog UMKM Purworejo).
5. Cek live API di `https://<nama-service>.onrender.com/health` — pastikan `"mode": "production-postgres"`.
6. *(Tips anti-sleep gratis)*: Daftarkan URL `https://<nama-service>.onrender.com/health` ke https://cron-job.org atau https://uptimerobot.com (ping tiap 10 menit, gratis) supaya Render Free tetap hangat 24/7!

---

## 3. Deploy Web Landing & Admin di Vercel (Gratis)
1. Buka https://vercel.com -> **Login with GitHub** -> **Add New Project** -> pilih `fito12351/puro-purworejo`.
2. Set **Root Directory** ke `apps/web`.
3. Tambahkan Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://<nama-service>.onrender.com`
4. Klik **Deploy**. Setelah live, salin URL Vercel (misal `https://puro-purworejo.vercel.app`) dan masukkan ke `CORS_ORIGINS` di Render.

---

## 4. Sambungkan 3 APK Android (GitHub Actions)
1. Buka repo GitHub `fito12351/puro-purworejo` -> **Settings -> Secrets and variables -> Actions -> Variables**.
2. Tambahkan Repository Variable baru:
   - Name: `EXPO_PUBLIC_API_URL`
   - Value: `https://<nama-service>.onrender.com`
3. Jalankan workflow **Build 3 Android APKs (Parallel Fast)** di tab **Actions** (atau cukup `git push` ke `main`). Ketiga APK (`puro-pembeli.apk`, `puromitra-umkm.apk`, `purodriver-kurir.apk`) otomatis tersambung ke server online live!

---

## 5. Akun Default Seed Production (Ganti Password Setelah Login!)
| Role | Email | Password Awal | Dipakai Di |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@puro.id` | `PuroAdmin2026!` | Web Admin (`/admin`) |
| **Pembeli (Reviewer)** | `reviewer.buyer@puro.id` | `PuroDemo2026!` | App `Puro` |
| **UMKM (Reviewer)** | `reviewer.mitra@puro.id` | `PuroDemo2026!` | App `PuroMitra` |
| **Driver (Reviewer)** | `reviewer.driver@puro.id` | `PuroDemo2026!` | App `PuroDriver` |

---

## 6. Nanti Saat Pindah ke VPS / Server Sendiri
Cukup lakukan 3 langkah tanpa ubah kode sama sekali:
1. Jalankan `infra/docker-compose.yml` + `apps/api/Dockerfile` di VPS kamu (isi `DATABASE_URL`, `REDIS_URL`, `OSRM_BASE_URL`, `MIDTRANS_IS_PRODUCTION=true`, `MIDTRANS_SERVER_KEY`).
2. Ubah `NEXT_PUBLIC_API_URL` di Vercel -> `https://api.puro.id`.
3. Ubah GitHub Variable `EXPO_PUBLIC_API_URL` -> `https://api.puro.id`, lalu trigger rebuild APK!
