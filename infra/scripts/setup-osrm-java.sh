#!/usr/bin/env bash
# ============================================================================
# Puro — Setup Self-Hosted OSRM Routing (Peta Pulau Jawa / Jawa Tengah)
# Jalankan SEKALI di server Linux (butuh ~4-6 GB RAM sementara saat build).
# Hasil: Routing jarak & estimasi waktu Purworejo 100% GRATIS (Rp0/request)!
# ============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="${SCRIPT_DIR}/../osrm-data"
PBF_URL="https://download.geofabrik.de/asia/indonesia/java-latest.osm.pbf"
PBF_FILE="${DATA_DIR}/java-latest.osm.pbf"

mkdir -p "${DATA_DIR}"

echo "[1/4] Mengunduh peta OpenStreetMap Pulau Jawa (~280 MB)..."
curl -fL --progress-bar "${PBF_URL}" -o "${PBF_FILE}"

echo "[2/4] OSRM Extract (profil jalan motor/mobil)..."
docker run --rm -t -v "${DATA_DIR}:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 \
  osrm-extract -p /opt/car.lua /data/java-latest.osm.pbf

echo "[3/4] OSRM Partition (Multi-Level Dijkstra)..."
docker run --rm -t -v "${DATA_DIR}:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 \
  osrm-partition /data/java-latest.osrm

echo "[4/4] OSRM Customize..."
docker run --rm -t -v "${DATA_DIR}:/data" ghcr.io/project-osrm/osrm-backend:v5.27.1 \
  osrm-customize /data/java-latest.osrm

echo "✅ Selesai! Sekarang jalankan: docker compose --profile osrm up -d osrm"
echo "   Tes rute Alun-Alun Purworejo -> Stasiun Kutoarjo:"
echo "   curl 'http://127.0.0.1:5000/route/v1/driving/110.0080,-7.7126;109.9073,-7.7262?overview=false'"
