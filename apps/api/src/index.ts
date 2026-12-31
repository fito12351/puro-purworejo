import { getPrismaClient } from './db/prisma';
import { buildPrismaServer } from './prisma-server';
import { buildServer } from './server';
import { seedPuroDatabase } from './db/seed';

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '0.0.0.0';

async function main() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && !hasDatabaseUrl) {
    console.error('❌ DATABASE_URL wajib diset di production mode!');
    process.exit(1);
  }

  if (hasDatabaseUrl) {
    const prisma = getPrismaClient();
    await prisma.$connect();

    // Auto-seed idempotent saat database masih kosong (atau jika AUTO_SEED=true)
    const configExists = await prisma.systemConfig
      .findUnique({ where: { id: 'singleton' }, select: { id: true } })
      .catch(() => null);
    if (!configExists || process.env.AUTO_SEED === 'true') {
      console.log('🌱 Menjalankan seed awal Puro Purworejo...');
      await seedPuroDatabase(prisma);
    }

    const app = buildPrismaServer(prisma);
    await app.listen({ port, host });
    console.log(`🚀 Puro Production API (PostgreSQL + PostGIS) aktif di http://${host}:${port}`);
    return;
  }

  // Hanya untuk local dev cepat tanpa Postgres
  const app = buildServer();
  await app.listen({ port, host });
  console.log(`⚠️ Puro Local Dev API (in-memory) aktif di http://${host}:${port}`);
}

main().catch((err) => {
  console.error('❌ Gagal menjalankan Puro API:', err);
  process.exit(1);
});
