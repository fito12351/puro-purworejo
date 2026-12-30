# Panduan Setup Server — Puro (Untuk Server Kakaknya Teman)

Panduan singkat ini bisa langsung diteruskan ke pengelola server agar seluruh infrastruktur **Puro** aktif dalam ±20 menit.

## 1. Spesifikasi & Prasyarat Server
- **OS:** Ubuntu 22.04 / 24.04 LTS (64-bit)
- **Spek Minimal:** 4 vCPU, 8–16 GB RAM, 100 GB SSD/NVMe, IP Publik statis
- **Firewall (UFW):** Hanya buka port `22` (SSH), `80` (HTTP), dan `443` (HTTPS). Port PostgreSQL (`5432`), Redis (`6379`), MinIO (`9000/9001`), dan OSRM (`5000`) sudah di-bind ke `127.0.0.1` sehingga aman dari internet luar.

## 2. Setting DNS Domain (Di Panel Domain Registrar)
Tambahkan 4 *A Record* berikut mengarah ke **IP Publik server**:

| Tipe | Host / Name | Target |
| :--- | :--- | :--- |
| `A` | `@` (`puro.id`) | `<IP_PUBLIK_SERVER>` |
| `A` | `www` | `<IP_PUBLIK_SERVER>` |
| `A` | `api` (`api.puro.id`) | `<IP_PUBLIK_SERVER>` |
| `A` | `media` (`media.puro.id`) | `<IP_PUBLIK_SERVER>` |

## 3. Langkah Jalankan Infrastruktur
```bash
# 1. Masuk ke folder infra/
cd infra
cp .env.example .env
nano .env   # Isi semua password kuat & kunci Midtrans/Firebase

# 2. Jalankan PostgreSQL+PostGIS, Redis, MinIO (+ auto-create bucket public & private KYC)
docker compose up -d

# 3. Build peta Pulau Jawa untuk routing OSRM gratis (Rp0) — cukup 1x saja (~5-10 menit)
chmod +x scripts/setup-osrm-java.sh scripts/backup-postgres.sh
./scripts/setup-osrm-java.sh
docker compose --profile osrm up -d osrm

# 4. Aktifkan Caddy HTTPS otomatis (setelah DNS mengarah ke server)
docker compose --profile prod up -d caddy
```

## 4. Pasang Cron Backup Harian Database (WAJIB!)
```bash
crontab -e
# Tambahkan baris ini (backup tiap jam 02:30 WIB):
30 2 * * * /opt/puro/infra/scripts/backup-postgres.sh >> /var/log/puro-backup.log 2>&1
```
