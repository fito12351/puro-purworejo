import { PrismaClient } from '@prisma/client';

let cachedPrisma: PrismaClient | null = null;

function resolveServerlessDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw || !process.env.VERCEL) return raw;
  try {
    const parsed = new URL(raw);
    if (!parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.set('connection_limit', '1');
    }
    if (parsed.port === '6543' && !parsed.searchParams.has('pgbouncer')) {
      parsed.searchParams.set('pgbouncer', 'true');
    }
    return parsed.toString();
  } catch {
    return raw;
  }
}

export function getPrismaClient(): PrismaClient {
  if (!cachedPrisma) {
    const datasourceUrl = resolveServerlessDatabaseUrl();
    cachedPrisma = new PrismaClient({
      ...(datasourceUrl ? { datasourceUrl } : {}),
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return cachedPrisma;
}
