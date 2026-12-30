/**
 * Seed Data Resmi Puro (Wave 1 Purworejo + SystemConfig Default + 3 Akun Demo Reviewer Google Play)
 * Jalankan setelah `prisma migrate dev` pada database PostgreSQL + PostGIS.
 */
import { DEFAULT_SYSTEM_CONFIG, WAVE_1_PURWOREJO_ZONES } from '@puro/shared';

export const PURO_SEED_DATA = {
  systemConfig: DEFAULT_SYSTEM_CONFIG,
  wave1Zones: WAVE_1_PURWOREJO_ZONES,
  reviewerDemoAccounts: [
    {
      email: 'reviewer.buyer@puro.id',
      fullName: 'Google Play Reviewer (Pembeli)',
      roles: ['BUYER'],
      isReviewerDemo: true,
      phone: '6281100000001',
    },
    {
      email: 'reviewer.mitra@puro.id',
      fullName: 'Google Play Reviewer (PuroMitra)',
      roles: ['MERCHANT'],
      isReviewerDemo: true,
      phone: '6281100000002',
      merchantName: 'Warung Demo Dawet Ireng Purworejo',
    },
    {
      email: 'reviewer.driver@puro.id',
      fullName: 'Google Play Reviewer (PuroDriver)',
      roles: ['DRIVER'],
      isReviewerDemo: true,
      phone: '6281100000003',
      vehiclePlate: 'AA 1001 DEMO',
    },
  ],
} as const;
