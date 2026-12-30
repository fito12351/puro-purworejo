#!/usr/bin/env bash
# ============================================================================
# Puro — Backup Otomatis Harian PostgreSQL (Data Saldo UMKM & Driver!)
# Pasang di crontab server (setiap hari jam 02:30 WIB):
#   30 2 * * * /opt/puro/infra/scripts/backup-postgres.sh >> /var/log/puro-backup.log 2>&1
# ============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${SCRIPT_DIR}/../.env"
BACKUP_DIR="/var/backups/puro-postgres"
RETENTION_DAYS=14
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

if [[ -f "${ENV_FILE}" ]]; then
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
fi

POSTGRES_USER="${POSTGRES_USER:-puro}"
POSTGRES_DB="${POSTGRES_DB:-puro_prod}"
OUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[$(date -Iseconds)] Memulai backup database ${POSTGRES_DB}..."
docker exec puro-postgres pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" --no-owner --format=plain \
  | gzip -9 > "${OUT_FILE}"

SIZE="$(du -h "${OUT_FILE}" | cut -f1)"
echo "[$(date -Iseconds)] Backup lokal selesai: ${OUT_FILE} (${SIZE})"

# Upload off-site ke Cloudflare R2 / S3 jika AWS CLI terkonfigurasi
if command -v aws >/dev/null 2>&1 && [[ -n "${BACKUP_S3_BUCKET:-}" && -n "${BACKUP_S3_ENDPOINT:-}" ]]; then
  aws s3 cp "${OUT_FILE}" "${BACKUP_S3_BUCKET}/$(basename "${OUT_FILE}")" \
    --endpoint-url "${BACKUP_S3_ENDPOINT}"
  echo "[$(date -Iseconds)] Upload off-site ke ${BACKUP_S3_BUCKET} berhasil."
else
  echo "[$(date -Iseconds)] PERINGATAN: Off-site S3/R2 belum dikonfigurasi. Segera aktifkan Cloudflare R2 free tier!"
fi

# Hapus backup lokal lebih tua dari RETENTION_DAYS
find "${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
echo "[$(date -Iseconds)] Pembersihan backup > ${RETENTION_DAYS} hari selesai."
