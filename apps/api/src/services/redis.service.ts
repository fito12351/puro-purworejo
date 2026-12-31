import Redis from 'ioredis';

/**
 * Optional Redis GEO client untuk tracking posisi driver online (TTL heartbeat 90 detik).
 * Pada free tier tanpa REDIS_URL, service ini otomatis no-op dan sistem menggunakan
 * kolom PostgreSQL Driver.lastLat / Driver.lastLng / Driver.lastLocationAt.
 * Saat pindah ke VPS sendiri (infra/docker-compose.yml), cukup isi REDIS_URL.
 */
export class DriverGeoService {
  private redis: Redis | null = null;
  private readonly geoKey = 'drivers:online:geo';

  constructor() {
    const url = process.env.REDIS_URL?.trim();
    if (url) {
      this.redis = new Redis(url, {
        maxRetriesPerRequest: 2,
        enableOfflineQueue: false,
        lazyConnect: true,
      });
      this.redis.on('error', () => {
        // Non-fatal: fallback to Postgres coordinates
      });
      void this.redis.connect().catch(() => {
        this.redis = null;
      });
    }
  }

  get isRedisEnabled(): boolean {
    return this.redis !== null && this.redis.status === 'ready';
  }

  async updateDriverLocation(driverId: string, lat: number, lng: number): Promise<void> {
    if (!this.isRedisEnabled || !this.redis) return;
    try {
      await this.redis.geoadd(this.geoKey, lng, lat, driverId);
      await this.redis.set(`drivers:heartbeat:${driverId}`, '1', 'EX', 90);
    } catch {
      // Fallback safely to PostgreSQL
    }
  }

  async removeDriver(driverId: string): Promise<void> {
    if (!this.isRedisEnabled || !this.redis) return;
    try {
      await this.redis.zrem(this.geoKey, driverId);
      await this.redis.del(`drivers:heartbeat:${driverId}`);
    } catch {
      // Ignore
    }
  }

  async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit().catch(() => {});
    }
  }
}
