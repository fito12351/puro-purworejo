import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { getPrismaClient } from './db/prisma';
import { seedPuroDatabase } from './db/seed';
import { buildPrismaServer } from './prisma-server';

let appPromise: Promise<FastifyInstance> | null = null;

async function getReadyApp(): Promise<FastifyInstance> {
  if (!appPromise) {
    appPromise = (async () => {
      const prisma = getPrismaClient();
      await prisma.$connect();

      const configExists = await prisma.systemConfig
        .findUnique({ where: { id: 'singleton' }, select: { id: true } })
        .catch(() => null);
      if (!configExists || process.env.AUTO_SEED === 'true') {
        await seedPuroDatabase(prisma);
      }

      const app = buildPrismaServer(prisma);
      await app.ready();
      return app;
    })();
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getReadyApp();
    await new Promise<void>((resolve) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      app.server.emit('request', req, res);
    });
  } catch (err) {
    appPromise = null;
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        error: {
          code: 'SERVER_BOOT_ERROR',
          message: err instanceof Error ? err.message : 'Internal server error',
        },
      }),
    );
  }
}
