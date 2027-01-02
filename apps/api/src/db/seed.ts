/**
 * Seed Data Resmi Puro (16 Kecamatan Purworejo + Wave 1 Aktif + SystemConfig Default
 * + Super Admin + 3 Akun Demo Reviewer Google Play + Katalog Awal UMKM Purworejo)
 *
 * Idempotent: aman dijalankan berulang kali via `npm run db:seed` atau auto-boot container.
 */
import { pathToFileURL } from 'node:url';
import { PrismaClient, type MerchantCategory, type UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEFAULT_SYSTEM_CONFIG, WAVE_1_PURWOREJO_ZONES } from '@puro/shared';

export const PURO_SEED_DATA = {
  systemConfig: DEFAULT_SYSTEM_CONFIG,
  wave1Zones: WAVE_1_PURWOREJO_ZONES,
  reviewerDemoAccounts: [
    {
      email: 'reviewer.buyer@puro.id',
      fullName: 'Google Play Reviewer (Pembeli)',
      roles: ['BUYER'] as UserRole[],
      isReviewerDemo: true,
      phone: '6281100000001',
    },
    {
      email: 'reviewer.mitra@puro.id',
      fullName: 'Google Play Reviewer (PuroMitra)',
      roles: ['MERCHANT'] as UserRole[],
      isReviewerDemo: true,
      phone: '6281100000002',
      merchantName: 'Warung Dawet Ireng & Soto Bu Siti',
    },
    {
      email: 'reviewer.driver@puro.id',
      fullName: 'Google Play Reviewer (PuroDriver)',
      roles: ['DRIVER'] as UserRole[],
      isReviewerDemo: true,
      phone: '6281100000003',
      vehiclePlate: 'AA 4821 CV',
    },
  ],
} as const;

const PURWOREJO_16_DISTRICTS: ReadonlyArray<{
  code: string;
  name: string;
  wave: number;
  isActive: boolean;
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}> = [
  { code: 'PWR_KOTA', name: 'Kecamatan Purworejo', wave: 1, isActive: true, latMin: -7.75, latMax: -7.68, lngMin: 109.98, lngMax: 110.04 },
  { code: 'KUTOARJO', name: 'Kecamatan Kutoarjo', wave: 1, isActive: true, latMin: -7.76, latMax: -7.69, lngMin: 109.88, lngMax: 109.95 },
  { code: 'BAYAN', name: 'Kecamatan Bayan', wave: 1, isActive: true, latMin: -7.75, latMax: -7.69, lngMin: 109.94, lngMax: 109.99 },
  { code: 'BANYUURIP', name: 'Kecamatan Banyuurip', wave: 1, isActive: true, latMin: -7.80, latMax: -7.73, lngMin: 109.95, lngMax: 110.02 },
  { code: 'LOANO', name: 'Kecamatan Loano', wave: 2, isActive: false, latMin: -7.70, latMax: -7.63, lngMin: 110.00, lngMax: 110.08 },
  { code: 'KALIGESING', name: 'Kecamatan Kaligesing', wave: 2, isActive: false, latMin: -7.77, latMax: -7.68, lngMin: 110.04, lngMax: 110.14 },
  { code: 'BAGELEN', name: 'Kecamatan Bagelen', wave: 2, isActive: false, latMin: -7.85, latMax: -7.76, lngMin: 110.00, lngMax: 110.09 },
  { code: 'PURWODADI', name: 'Kecamatan Purwodadi', wave: 2, isActive: false, latMin: -7.87, latMax: -7.79, lngMin: 109.95, lngMax: 110.02 },
  { code: 'NGOMBOL', name: 'Kecamatan Ngombol', wave: 2, isActive: false, latMin: -7.88, latMax: -7.80, lngMin: 109.89, lngMax: 109.96 },
  { code: 'GRABAG', name: 'Kecamatan Grabag', wave: 2, isActive: false, latMin: -7.86, latMax: -7.77, lngMin: 109.83, lngMax: 109.90 },
  { code: 'BUTUH', name: 'Kecamatan Butuh', wave: 3, isActive: false, latMin: -7.78, latMax: -7.70, lngMin: 109.82, lngMax: 109.89 },
  { code: 'PITURUH', name: 'Kecamatan Pituruh', wave: 3, isActive: false, latMin: -7.72, latMax: -7.62, lngMin: 109.82, lngMax: 109.90 },
  { code: 'KEMIRI', name: 'Kecamatan Kemiri', wave: 3, isActive: false, latMin: -7.70, latMax: -7.58, lngMin: 109.88, lngMax: 109.96 },
  { code: 'BRUNO', name: 'Kecamatan Bruno', wave: 3, isActive: false, latMin: -7.63, latMax: -7.52, lngMin: 109.90, lngMax: 110.00 },
  { code: 'GEBANG', name: 'Kecamatan Gebang', wave: 3, isActive: false, latMin: -7.68, latMax: -7.59, lngMin: 109.96, lngMax: 110.04 },
  { code: 'BENER', name: 'Kecamatan Bener', wave: 3, isActive: false, latMin: -7.65, latMax: -7.55, lngMin: 110.02, lngMax: 110.12 },
];

export async function seedPuroDatabase(prisma: PrismaClient): Promise<void> {
  // 1. SystemConfig singleton
  await prisma.systemConfig.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      merchantCommissionBps: DEFAULT_SYSTEM_CONFIG.merchantCommissionBps,
      driverCommissionBps: DEFAULT_SYSTEM_CONFIG.driverCommissionBps,
      buyerFeeDeliveryRp: DEFAULT_SYSTEM_CONFIG.buyerFeeDeliveryRp,
      buyerFeeSelfPickupRp: DEFAULT_SYSTEM_CONFIG.buyerFeeSelfPickupRp,
      baseDeliveryFeeRp: DEFAULT_SYSTEM_CONFIG.baseDeliveryFeeRp,
      baseDeliveryDistanceM: DEFAULT_SYSTEM_CONFIG.baseDeliveryDistanceM,
      perKmDeliveryFeeRp: DEFAULT_SYSTEM_CONFIG.perKmDeliveryFeeRp,
      maxDeliveryDistanceM: DEFAULT_SYSTEM_CONFIG.maxDeliveryDistanceM,
      maxCodAmountRp: DEFAULT_SYSTEM_CONFIG.maxCodAmountRp,
      minDriverDepositCodRp: DEFAULT_SYSTEM_CONFIG.minDriverDepositCodRp,
      minWithdrawAmountRp: DEFAULT_SYSTEM_CONFIG.minWithdrawAmountRp,
      offerTimeoutSeconds: DEFAULT_SYSTEM_CONFIG.offerTimeoutSeconds,
      maxOfferAttempts: DEFAULT_SYSTEM_CONFIG.maxOfferAttempts,
      settlementReleaseMode: DEFAULT_SYSTEM_CONFIG.settlementReleaseMode,
    },
  });

  // 2. 16 Kecamatan Purworejo dengan PostGIS MultiPolygon
  for (const z of PURWOREJO_16_DISTRICTS) {
    await prisma.$executeRaw`
      INSERT INTO "GeofenceZone" ("id", "code", "name", "wave", "isActive", "boundary", "createdAt", "updatedAt")
      VALUES (
        ${`zone_${z.code.toLowerCase()}`},
        ${z.code},
        ${z.name},
        ${z.wave},
        ${z.isActive},
        ST_Multi(ST_MakeEnvelope(${z.lngMin}, ${z.latMin}, ${z.lngMax}, ${z.latMax}, 4326)),
        NOW(),
        NOW()
      )
      ON CONFLICT ("code") DO NOTHING
    `;
  }

  const adminPasswordHash = await bcrypt.hash(
    process.env.SEED_ADMIN_PASSWORD ?? 'PuroAdmin2026!',
    10,
  );
  const demoPasswordHash = await bcrypt.hash(
    process.env.SEED_DEMO_PASSWORD ?? 'PuroDemo2026!',
    10,
  );

  // 3. Super Admin
  await prisma.user.upsert({
    where: { email: 'admin@puro.id' },
    update: {},
    create: {
      email: 'admin@puro.id',
      passwordHash: adminPasswordHash,
      fullName: 'Fito Pratama (Admin Puro)',
      phone: '6281200000001',
      phoneVerifiedAt: new Date(),
      roles: ['SUPER_ADMIN', 'ADMIN'],
      status: 'ACTIVE',
    },
  });

  // 4. Reviewer Buyer Account
  const reviewerBuyer = await prisma.user.upsert({
    where: { email: 'reviewer.buyer@puro.id' },
    update: {},
    create: {
      email: 'reviewer.buyer@puro.id',
      passwordHash: demoPasswordHash,
      fullName: 'Google Play Reviewer (Pembeli)',
      phone: '6281100000001',
      phoneVerifiedAt: new Date(),
      roles: ['BUYER'],
      status: 'ACTIVE',
      isReviewerDemo: true,
    },
  });

  const existingBuyerAddr = await prisma.userAddress.findFirst({
    where: { userId: reviewerBuyer.id },
  });
  if (!existingBuyerAddr) {
    await prisma.userAddress.create({
      data: {
        userId: reviewerBuyer.id,
        label: 'Rumah (Alun-Alun)',
        recipient: reviewerBuyer.fullName,
        phone: '6281100000001',
        fullAddress: 'Jl. Ahmad Yani No. 14, Sindurjan, Kec. Purworejo',
        notes: 'Pagar hijau sebelah minimarket',
        lat: -7.7139,
        lng: 110.0086,
        isDefault: true,
      },
    });
  }

  // 5. Akun Reviewer Google Play untuk PuroMitra (tidak ada resto dummy di katalog publik)
  const reviewerMitraUser = await prisma.user.upsert({
    where: { email: 'reviewer.mitra@puro.id' },
    update: {},
    create: {
      email: 'reviewer.mitra@puro.id',
      passwordHash: demoPasswordHash,
      fullName: 'Google Play Reviewer (PuroMitra)',
      phone: '6281100000002',
      phoneVerifiedAt: new Date(),
      roles: ['MERCHANT'],
      status: 'ACTIVE',
      isReviewerDemo: true,
    },
  });

  const reviewerMerchant = await prisma.merchant.upsert({
    where: { slug: 'puro-mitra-reviewer' },
    update: {},
    create: {
      userId: reviewerMitraUser.id,
      zoneId: 'zone_pwr_kota',
      name: 'Toko Reviewer PuroMitra',
      slug: 'puro-mitra-reviewer',
      category: 'FOOD_BEVERAGE',
      description: 'Akun resmi khusus pengujian Google Play Store.',
      phone: '6281100000002',
      address: 'Alun-Alun Purworejo, Kec. Purworejo',
      lat: -7.7139,
      lng: 110.0085,
      ktpObjectKey: 'kyc/merchants/puro-mitra-reviewer/ktp.jpg',
      storefrontObjectKey: 'kyc/merchants/puro-mitra-reviewer/storefront.jpg',
      bankCode: 'BRI',
      bankAccountNumber: '000000000000000',
      bankAccountName: 'Puro Reviewer',
      verificationStatus: 'APPROVED',
      verifiedAt: new Date(),
      isOpen: false,
      supportsSelfPickup: true,
      ratingAvg: 5.0,
      ratingCount: 0,
    },
  });

  await prisma.wallet.upsert({
    where: { merchantId: reviewerMerchant.id },
    update: {},
    create: {
      ownerType: 'MERCHANT',
      merchantId: reviewerMerchant.id,
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 0,
    },
  });

  // 6. Akun Reviewer Google Play untuk PuroDriver (tanpa driver dummy lain)
  const reviewerDriverUser = await prisma.user.upsert({
    where: { email: 'reviewer.driver@puro.id' },
    update: {},
    create: {
      email: 'reviewer.driver@puro.id',
      passwordHash: demoPasswordHash,
      fullName: 'Google Play Reviewer (PuroDriver)',
      phone: '6281100000003',
      phoneVerifiedAt: new Date(),
      roles: ['DRIVER'],
      status: 'ACTIVE',
      isReviewerDemo: true,
    },
  });

  const reviewerDriver = await prisma.driver.upsert({
    where: { vehiclePlate: 'AA 0001 PR' },
    update: {},
    create: {
      userId: reviewerDriverUser.id,
      vehicleBrand: 'Motor Operasional Puro',
      vehiclePlate: 'AA 0001 PR',
      vehicleColor: 'Hijau',
      ktpObjectKey: 'kyc/drivers/reviewer/ktp.jpg',
      selfieKtpObjectKey: 'kyc/drivers/reviewer/selfie.jpg',
      simCObjectKey: 'kyc/drivers/reviewer/simc.jpg',
      stnkObjectKey: 'kyc/drivers/reviewer/stnk.jpg',
      vehiclePhotoObjectKey: 'kyc/drivers/reviewer/vehicle.jpg',
      bankCode: 'BRI',
      bankAccountNumber: '000000000000000',
      bankAccountName: 'Puro Reviewer',
      verificationStatus: 'APPROVED',
      verifiedAt: new Date(),
      isOnline: false,
      lastLat: -7.7139,
      lastLng: 110.0085,
      lastLocationAt: new Date(),
      ratingAvg: 5.0,
      ratingCount: 0,
      totalCompletedOrder: 0,
    },
  });

  await prisma.wallet.upsert({
    where: { driverId: reviewerDriver.id },
    update: {},
    create: {
      ownerType: 'DRIVER',
      driverId: reviewerDriver.id,
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 0,
    },
  });

  // 7. Promo Banners awal (murni promo Puro — tanpa nama resto dummy)
  const existingPromoCount = await prisma.promoBanner.count();
  if (existingPromoCount === 0) {
    await prisma.promoBanner.createMany({
      data: [
        {
          title: 'PUROHEMAT — Diskon Ongkir Rp3.000 Khusus Wave 1 Purworejo',
          imageUrl: '/brand/feature-graphic-puro.png',
          linkUrl: '#unduh',
          isActive: true,
          sortOrder: 1,
        },
        {
          title: 'AMBILSENDIRI — Self-Pickup Tanpa Ongkir, Biaya Layanan Rp1.000',
          imageUrl: '/brand/feature-graphic-puro.png',
          linkUrl: '#unduh',
          isActive: true,
          sortOrder: 2,
        },
        {
          title: 'KIRIMCEPAT — PuroKirim Kurir Instan Se-Purworejo Maks 12 km',
          imageUrl: '/brand/feature-graphic-puro.png',
          linkUrl: '#unduh',
          isActive: true,
          sortOrder: 3,
        },
      ],
    });
  }
}

// Jalankan langsung jika dipanggil via `tsx prisma/seed.ts`
const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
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
}
