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

  // 5. Starter Purworejo UMKM Merchants (including Reviewer Mitra account)
  const starterMerchants: Array<{
    email: string;
    ownerName: string;
    phone: string;
    isReviewerDemo: boolean;
    slug: string;
    name: string;
    category: MerchantCategory;
    description: string;
    address: string;
    zoneCode: string;
    lat: number;
    lng: number;
    bankCode: string;
    bankAccountNumber: string;
    bankAccountName: string;
    verificationStatus: 'APPROVED' | 'PENDING_VERIFICATION';
    isOpen: boolean;
    products: Array<{ name: string; categoryName: string; description: string; priceRp: number }>;
  }> = [
    {
      email: 'reviewer.mitra@puro.id',
      ownerName: 'Ibu Siti Aminah',
      phone: '6281100000002',
      isReviewerDemo: true,
      slug: 'warung-dawet-ireng-soto-bu-siti',
      name: 'Warung Dawet Ireng & Soto Bu Siti',
      category: 'FOOD_BEVERAGE',
      description: 'Dawet ireng asli Butuh & soto ayam kampung khas Alun-Alun Purworejo.',
      address: 'Jl. Kol. Sugiono No. 18, Purworejo Kota',
      zoneCode: 'PWR_KOTA',
      lat: -7.7128,
      lng: 110.0091,
      bankCode: 'BRI',
      bankAccountNumber: '004201029384501',
      bankAccountName: 'Siti Aminah',
      verificationStatus: 'APPROVED',
      isOpen: true,
      products: [
        { name: 'Soto Ayam Kampung Purworejo', categoryName: 'Makanan Berat', description: 'Kuah kaldu bening + suwiran ayam kampung & perkedel', priceRp: 18000 },
        { name: 'Dawet Ireng Asli Santan Segar', categoryName: 'Minuman', description: 'Gula aren murni Kaligesing + santan peras segar', priceRp: 10000 },
        { name: 'Nasi Goreng Kampung Telur Ceplok', categoryName: 'Makanan Berat', description: 'Bumbu ulek tradisional + kerupuk udang', priceRp: 19000 },
        { name: 'Tahu Kupat Purworejo', categoryName: 'Makanan Berat', description: 'Lontong, tahu goreng, kol, tauge & kuah kacang gula jawa', priceRp: 14000 },
      ],
    },
    {
      email: 'kedai.kaligesing@puro.id',
      ownerName: 'Mas Bagus Wijaya',
      phone: '6281322001002',
      isReviewerDemo: false,
      slug: 'kedai-kopi-manggis-kaligesing',
      name: 'Kedai Kopi & Manggis Kaligesing',
      category: 'FOOD_BEVERAGE',
      description: 'Kopi robusta lereng Menoreh & es teh manggis segar.',
      address: 'Jl. Pemuda No. 42, Kec. Purworejo',
      zoneCode: 'PWR_KOTA',
      lat: -7.7165,
      lng: 110.0112,
      bankCode: 'BCA',
      bankAccountNumber: '2340918273',
      bankAccountName: 'Bagus Wijaya',
      verificationStatus: 'APPROVED',
      isOpen: true,
      products: [
        { name: 'Kopi Susu Gula Aren Menoreh', categoryName: 'Minuman', description: 'Espresso robusta lokal + susu segar + gula aren', priceRp: 16000 },
        { name: 'Es Teh Manggis Kaligesing', categoryName: 'Minuman', description: 'Teh seduh wangi dengan sirup kulit manggis segar', priceRp: 12000 },
        { name: 'Pisang Goreng Keju Cokelat', categoryName: 'Camilan', description: 'Pisang kepok renyah isi 5 potong', priceRp: 15000 },
      ],
    },
    {
      email: 'sembako.kutoarjo@puro.id',
      ownerName: 'Pak Hendro Susilo',
      phone: '6281322001003',
      isReviewerDemo: false,
      slug: 'toko-sembako-berkah-kutoarjo',
      name: 'Toko Sembako Berkah Kutoarjo',
      category: 'GROCERY_MART',
      description: 'Beras lokal Purworejo, minyak goreng, telur & kebutuhan harian.',
      address: 'Jl. Pangeran Diponegoro No. 88, Kutoarjo',
      zoneCode: 'KUTOARJO',
      lat: -7.7182,
      lng: 109.9145,
      bankCode: 'MANDIRI',
      bankAccountNumber: '1360009182736',
      bankAccountName: 'Hendro Susilo',
      verificationStatus: 'APPROVED',
      isOpen: true,
      products: [
        { name: 'Beras Pandan Wangi Purworejo 5kg', categoryName: 'Sembako', description: 'Pulen wangi hasil panen petani lokal', priceRp: 74000 },
        { name: 'Telur Ayam Negeri 1kg', categoryName: 'Sembako', description: 'Segar langsung dari peternak Banyuurip', priceRp: 29000 },
        { name: 'Minyak Goreng Kemasan 1L', categoryName: 'Sembako', description: 'Kualitas jernih kemasan pouch 1 liter', priceRp: 17500 },
      ],
    },
    {
      email: 'oleholeh.burini@puro.id',
      ownerName: 'Ibu Rini Wulandari',
      phone: '6281322001004',
      isReviewerDemo: false,
      slug: 'oleh-oleh-geblek-clorot-bu-rini',
      name: 'Oleh-Oleh Geblek & Clorot Bu Rini',
      category: 'SOUVENIR_CRAFT',
      description: 'Clorot janur, geblek hangat, kue lompong & rengginang Purworejo.',
      address: 'Jl. Urip Sumoharjo No. 9, Bayan',
      zoneCode: 'BAYAN',
      lat: -7.7201,
      lng: 109.9632,
      bankCode: 'BRI',
      bankAccountNumber: '004201088441201',
      bankAccountName: 'Rini Wulandari',
      verificationStatus: 'APPROVED',
      isOpen: true,
      products: [
        { name: 'Clorot Janur Khas Purworejo (Isi 10)', categoryName: 'Oleh-Oleh', description: 'Kue tradisional kenyal manis gula merah bungkus janur', priceRp: 25000 },
        { name: 'Geblek Hangat Gurih (1 Porsi)', categoryName: 'Oleh-Oleh', description: 'Digoreng dadakan + sambal kecap cabai rawit', priceRp: 12000 },
        { name: 'Kue Lompong Isi Kacang (Isi 6)', categoryName: 'Oleh-Oleh', description: 'Kue lompong hitam lembut khas Kutoarjo-Purworejo', priceRp: 22000 },
      ],
    },
    {
      email: 'pending.warung@puro.id',
      ownerName: 'Pak Slamet Widodo',
      phone: '6281322001009',
      isReviewerDemo: false,
      slug: 'sate-winong-pak-slamet',
      name: 'Sate Winong Pak Slamet',
      category: 'FOOD_BEVERAGE',
      description: 'Sate kambing empuk khas Winong Kemiri (menunggu verifikasi KYC).',
      address: 'Jl. Jenderal Sudirman No. 102, Purworejo',
      zoneCode: 'PWR_KOTA',
      lat: -7.711,
      lng: 110.006,
      bankCode: 'BRI',
      bankAccountNumber: '004201099001122',
      bankAccountName: 'Slamet Widodo',
      verificationStatus: 'PENDING_VERIFICATION',
      isOpen: false,
      products: [],
    },
  ];

  for (const m of starterMerchants) {
    const user = await prisma.user.upsert({
      where: { email: m.email },
      update: {},
      create: {
        email: m.email,
        passwordHash: demoPasswordHash,
        fullName: m.ownerName,
        phone: m.phone,
        phoneVerifiedAt: new Date(),
        roles: ['MERCHANT'],
        status: 'ACTIVE',
        isReviewerDemo: m.isReviewerDemo,
      },
    });

    const merchant = await prisma.merchant.upsert({
      where: { slug: m.slug },
      update: {},
      create: {
        userId: user.id,
        zoneId: `zone_${m.zoneCode.toLowerCase()}`,
        name: m.name,
        slug: m.slug,
        category: m.category,
        description: m.description,
        phone: m.phone,
        address: m.address,
        lat: m.lat,
        lng: m.lng,
        ktpObjectKey: `kyc/merchants/${m.slug}/ktp.jpg`,
        storefrontObjectKey: `kyc/merchants/${m.slug}/storefront.jpg`,
        bankCode: m.bankCode,
        bankAccountNumber: m.bankAccountNumber,
        bankAccountName: m.bankAccountName,
        verificationStatus: m.verificationStatus,
        verifiedAt: m.verificationStatus === 'APPROVED' ? new Date() : null,
        isOpen: m.isOpen,
        supportsSelfPickup: true,
        ratingAvg: 4.8,
        ratingCount: 38,
      },
    });

    await prisma.wallet.upsert({
      where: { merchantId: merchant.id },
      update: {},
      create: {
        ownerType: 'MERCHANT',
        merchantId: merchant.id,
        pendingBalanceRp: m.isReviewerDemo ? 158000 : 45000,
        availableBalanceRp: m.isReviewerDemo ? 285000 : 120000,
        depositBalanceRp: 0,
      },
    });

    const existingProductCount = await prisma.product.count({
      where: { merchantId: merchant.id },
    });
    if (existingProductCount === 0 && m.products.length > 0) {
      await prisma.product.createMany({
        data: m.products.map((p, idx) => ({
          merchantId: merchant.id,
          name: p.name,
          categoryName: p.categoryName,
          description: p.description,
          priceRp: p.priceRp,
          isAvailable: true,
          sortOrder: idx,
        })),
      });
    }
  }

  // 6. Drivers (including Reviewer Driver + 1 additional active driver + 1 pending KYC driver)
  const starterDrivers: Array<{
    email: string;
    fullName: string;
    phone: string;
    isReviewerDemo: boolean;
    vehicleBrand: string;
    vehiclePlate: string;
    vehicleColor: string;
    bankCode: string;
    bankAccountNumber: string;
    verificationStatus: 'APPROVED' | 'PENDING_VERIFICATION';
    isOnline: boolean;
    lat: number;
    lng: number;
  }> = [
    {
      email: 'reviewer.driver@puro.id',
      fullName: 'Mas Budi Santoso',
      phone: '6281100000003',
      isReviewerDemo: true,
      vehicleBrand: 'Honda Beat Street',
      vehiclePlate: 'AA 4821 CV',
      vehicleColor: 'Hitam',
      bankCode: 'BRI',
      bankAccountNumber: '004201077889900',
      verificationStatus: 'APPROVED',
      isOnline: true,
      lat: -7.7134,
      lng: 110.0079,
    },
    {
      email: 'arif.driver@puro.id',
      fullName: 'Mas Arif Kurniawan',
      phone: '6281322002002',
      isReviewerDemo: false,
      vehicleBrand: 'Yamaha Mio M3',
      vehiclePlate: 'AA 2910 PC',
      vehicleColor: 'Biru',
      bankCode: 'BCA',
      bankAccountNumber: '2340887766',
      verificationStatus: 'APPROVED',
      isOnline: true,
      lat: -7.7178,
      lng: 109.921,
    },
    {
      email: 'pending.driver@puro.id',
      fullName: 'Mas Wahyu Hidayat',
      phone: '6281322002009',
      isReviewerDemo: false,
      vehicleBrand: 'Honda Vario 125',
      vehiclePlate: 'AA 6102 WV',
      vehicleColor: 'Merah',
      bankCode: 'DANA',
      bankAccountNumber: '081322002009',
      verificationStatus: 'PENDING_VERIFICATION',
      isOnline: false,
      lat: -7.721,
      lng: 109.972,
    },
  ];

  for (const d of starterDrivers) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        email: d.email,
        passwordHash: demoPasswordHash,
        fullName: d.fullName,
        phone: d.phone,
        phoneVerifiedAt: new Date(),
        roles: ['DRIVER'],
        status: 'ACTIVE',
        isReviewerDemo: d.isReviewerDemo,
      },
    });

    const driver = await prisma.driver.upsert({
      where: { vehiclePlate: d.vehiclePlate },
      update: {},
      create: {
        userId: user.id,
        vehicleBrand: d.vehicleBrand,
        vehiclePlate: d.vehiclePlate,
        vehicleColor: d.vehicleColor,
        ktpObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, '_')}/ktp.jpg`,
        selfieKtpObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, '_')}/selfie.jpg`,
        simCObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, '_')}/simc.jpg`,
        stnkObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, '_')}/stnk.jpg`,
        vehiclePhotoObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, '_')}/vehicle.jpg`,
        bankCode: d.bankCode,
        bankAccountNumber: d.bankAccountNumber,
        bankAccountName: d.fullName,
        verificationStatus: d.verificationStatus,
        verifiedAt: d.verificationStatus === 'APPROVED' ? new Date() : null,
        isOnline: d.isOnline,
        lastLat: d.lat,
        lastLng: d.lng,
        lastLocationAt: new Date(),
        ratingAvg: 4.9,
        ratingCount: 64,
        totalCompletedOrder: 64,
      },
    });

    await prisma.wallet.upsert({
      where: { driverId: driver.id },
      update: {},
      create: {
        ownerType: 'DRIVER',
        driverId: driver.id,
        pendingBalanceRp: d.isReviewerDemo ? 57600 : 18000,
        availableBalanceRp: d.isReviewerDemo ? 144000 : 95000,
        depositBalanceRp: d.isReviewerDemo ? 42000 : 30000,
      },
    });
  }

  // 7. Settlement Batch awal (DRAFT siap konfirmasi di Admin)
  await prisma.settlementBatch.upsert({
    where: { batchCode: 'STL-PURO-INIT-01' },
    update: {},
    create: {
      batchCode: 'STL-PURO-INIT-01',
      midtransPayoutRef: 'MAP-SETTLE-2026-01',
      totalGrossRp: 245000,
      totalMidtransFeeRp: 0,
      totalNetReceivedRp: 245000,
      releasedMerchantRp: 158000,
      releasedDriverRp: 57600,
      status: 'DRAFT',
      notes: 'Batch kliring Midtrans QRIS siap konfirmasi Admin',
    },
  });

  // 8. Promo Banners awal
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
