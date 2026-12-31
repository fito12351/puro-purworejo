import { PrismaClient } from '@prisma/client';
import { PURO_SEED_DATA, seedPuroDatabase } from '../src/db/seed';

export { PURO_SEED_DATA, seedPuroDatabase };

const prisma = new PrismaClient();
seedPuroDatabase(prisma)
  .then(() => {
    console.log('✅ Seed database Puro Purworejo selesai!');
  })
  .catch((err) => {
    console.error('❌ Seed database gagal:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
