// src/db/prisma.ts
import { PrismaClient } from "@prisma/client";
var cachedPrisma = null;
function getPrismaClient() {
  if (!cachedPrisma) {
    cachedPrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
    });
  }
  return cachedPrisma;
}

// src/db/seed.ts
import { pathToFileURL } from "node:url";
import { PrismaClient as PrismaClient2 } from "@prisma/client";
import bcrypt from "bcryptjs";

// ../../packages/shared/src/enums.ts
import { z } from "zod";
var UserRoleEnum = z.enum(["BUYER", "MERCHANT", "DRIVER", "ADMIN", "SUPER_ADMIN"]);
var ServiceTypeEnum = z.enum(["PURO_FOOD", "PURO_MART", "PURO_KIRIM"]);
var FulfillmentTypeEnum = z.enum(["DELIVERY", "SELF_PICKUP"]);
var PaymentMethodEnum = z.enum([
  "MIDTRANS_QRIS",
  "MIDTRANS_EWALLET",
  "MIDTRANS_VA",
  "COD"
]);
var OrderStatusEnum = z.enum([
  "PENDING_PAYMENT",
  "WAITING_MERCHANT",
  "MERCHANT_PREPARING",
  "READY_FOR_PICKUP",
  "SEARCHING_DRIVER",
  "NEEDS_ADMIN_DISPATCH",
  "DRIVER_ASSIGNED",
  "DRIVER_AT_PICKUP",
  "ON_DELIVERY",
  "COMPLETED",
  "CANCELLED"
]);
var SettlementReleaseModeEnum = z.enum([
  "MANUAL_SETTLEMENT_BATCH",
  "INSTANT_RELEASE"
]);
var TicketCategoryEnum = z.enum([
  "ORDER_ISSUE",
  "PAYMENT_REFUND",
  "COD_DISPUTE",
  "MERCHANT_ISSUE",
  "DRIVER_ISSUE",
  "ACCOUNT_KYC",
  "OTHER"
]);
var TicketPriorityEnum = z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]);
var TicketStatusEnum = z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]);

// ../../packages/shared/src/config.ts
import { z as z2 } from "zod";
var SystemConfigSchema = z2.object({
  merchantCommissionBps: z2.number().int().min(0).max(3e3),
  // 500 bps = 5%
  driverCommissionBps: z2.number().int().min(0).max(2e3),
  // 1000 bps = 10%
  buyerFeeDeliveryRp: z2.number().int().min(0),
  // Rp2.000
  buyerFeeSelfPickupRp: z2.number().int().min(0),
  // Rp1.000
  baseDeliveryFeeRp: z2.number().int().min(0),
  // Rp6.000 (2 km pertama)
  baseDeliveryDistanceM: z2.number().int().min(500),
  // 2.000 m
  perKmDeliveryFeeRp: z2.number().int().min(0),
  // Rp2.500 / km
  maxDeliveryDistanceM: z2.number().int().min(1e3),
  // 12.000 m
  maxCodAmountRp: z2.number().int().min(0),
  // Rp50.000
  minDriverDepositCodRp: z2.number().int().min(0),
  // Rp10.000
  minWithdrawAmountRp: z2.number().int().min(1e4),
  // Rp20.000
  offerTimeoutSeconds: z2.number().int().min(15).max(60),
  // 30 detik
  maxOfferAttempts: z2.number().int().min(1).max(15),
  // 5 kandidat
  settlementReleaseMode: SettlementReleaseModeEnum
});
var DEFAULT_SYSTEM_CONFIG = {
  merchantCommissionBps: 500,
  driverCommissionBps: 1e3,
  buyerFeeDeliveryRp: 2e3,
  buyerFeeSelfPickupRp: 1e3,
  baseDeliveryFeeRp: 6e3,
  baseDeliveryDistanceM: 2e3,
  perKmDeliveryFeeRp: 2500,
  maxDeliveryDistanceM: 12e3,
  maxCodAmountRp: 5e4,
  minDriverDepositCodRp: 1e4,
  minWithdrawAmountRp: 2e4,
  offerTimeoutSeconds: 30,
  maxOfferAttempts: 5,
  settlementReleaseMode: "MANUAL_SETTLEMENT_BATCH"
};

// ../../packages/shared/src/pricing.ts
function calculateDeliveryFeeRp(distanceMeters, config = DEFAULT_SYSTEM_CONFIG) {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new Error("distanceMeters harus bernilai >= 0");
  }
  if (distanceMeters > config.maxDeliveryDistanceM) {
    throw new Error(
      `Jarak antar melebihi batas maksimal ${config.maxDeliveryDistanceM / 1e3} km`
    );
  }
  if (distanceMeters <= config.baseDeliveryDistanceM) {
    return config.baseDeliveryFeeRp;
  }
  const extraMeters = distanceMeters - config.baseDeliveryDistanceM;
  const extraHalfKmSteps = Math.ceil(extraMeters / 500);
  const extraFee = Math.round(extraHalfKmSteps * config.perKmDeliveryFeeRp / 2);
  return Math.ceil((config.baseDeliveryFeeRp + extraFee) / 500) * 500;
}
function calculateOrderBreakdown(input) {
  const cfg = input.config ?? DEFAULT_SYSTEM_CONFIG;
  if (!Number.isInteger(input.itemsSubtotalRp) || input.itemsSubtotalRp < 0) {
    throw new Error("itemsSubtotalRp wajib integer Rupiah >= 0");
  }
  const discountRp = input.discountRp ?? 0;
  if (!Number.isInteger(discountRp) || discountRp < 0) {
    throw new Error("discountRp wajib integer Rupiah >= 0");
  }
  const isSelfPickup = input.fulfillmentType === "SELF_PICKUP";
  if (input.serviceType === "PURO_KIRIM" && isSelfPickup) {
    throw new Error("PuroKirim wajib menggunakan fulfillment DELIVERY");
  }
  const deliveryFeeRp = isSelfPickup ? 0 : input.deliveryFeeOverrideRp ?? calculateDeliveryFeeRp(input.distanceMeters, cfg);
  const buyerPlatformFeeRp = isSelfPickup ? cfg.buyerFeeSelfPickupRp : cfg.buyerFeeDeliveryRp;
  const grandTotalRp = Math.max(
    0,
    input.itemsSubtotalRp + deliveryFeeRp + buyerPlatformFeeRp - discountRp
  );
  const merchantCommissionRp = input.serviceType === "PURO_KIRIM" ? 0 : Math.round(input.itemsSubtotalRp * cfg.merchantCommissionBps / 1e4);
  const driverCommissionRp = isSelfPickup ? 0 : Math.round(deliveryFeeRp * cfg.driverCommissionBps / 1e4);
  const merchantNetEarningRp = input.serviceType === "PURO_KIRIM" ? 0 : input.itemsSubtotalRp - merchantCommissionRp;
  const driverNetEarningRp = isSelfPickup ? 0 : deliveryFeeRp - driverCommissionRp;
  const platformNetRevenueRp = merchantCommissionRp + driverCommissionRp + buyerPlatformFeeRp - discountRp;
  return {
    itemsSubtotalRp: input.itemsSubtotalRp,
    deliveryFeeRp,
    buyerPlatformFeeRp,
    discountRp,
    grandTotalRp,
    merchantCommissionRp,
    driverCommissionRp,
    merchantNetEarningRp,
    driverNetEarningRp,
    platformNetRevenueRp
  };
}
function canUseCod(params) {
  const cfg = params.config ?? DEFAULT_SYSTEM_CONFIG;
  if (params.fulfillmentType === "SELF_PICKUP") {
    return { allowed: false, reason: "Self-Pickup wajib menggunakan pembayaran Non-Tunai." };
  }
  if (params.codBlocked) {
    return {
      allowed: false,
      reason: "Fitur COD dinonaktifkan pada akun ini karena riwayat pembatalan sepihak."
    };
  }
  if (!params.phoneVerified) {
    return {
      allowed: false,
      reason: "Verifikasi nomor WhatsApp terlebih dahulu untuk mengaktifkan pembayaran COD."
    };
  }
  if (params.grandTotalRp > cfg.maxCodAmountRp) {
    return {
      allowed: false,
      reason: `Pembayaran COD maksimal Rp${cfg.maxCodAmountRp.toLocaleString("id-ID")}.`
    };
  }
  return { allowed: true };
}

// ../../packages/shared/src/state-machine.ts
var ORDER_TRANSITIONS = {
  PENDING_PAYMENT: ["WAITING_MERCHANT", "SEARCHING_DRIVER", "CANCELLED"],
  WAITING_MERCHANT: ["MERCHANT_PREPARING", "CANCELLED"],
  MERCHANT_PREPARING: ["READY_FOR_PICKUP", "SEARCHING_DRIVER", "CANCELLED"],
  READY_FOR_PICKUP: ["SEARCHING_DRIVER", "DRIVER_ASSIGNED", "COMPLETED", "CANCELLED"],
  SEARCHING_DRIVER: ["DRIVER_ASSIGNED", "NEEDS_ADMIN_DISPATCH", "CANCELLED"],
  NEEDS_ADMIN_DISPATCH: ["DRIVER_ASSIGNED", "CANCELLED"],
  DRIVER_ASSIGNED: ["DRIVER_AT_PICKUP", "CANCELLED"],
  DRIVER_AT_PICKUP: ["ON_DELIVERY", "CANCELLED"],
  ON_DELIVERY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: []
};
function canTransitionOrderStatus(from, to) {
  return ORDER_TRANSITIONS[from].includes(to);
}
function canBuyerCancelOrder(status) {
  return status === "PENDING_PAYMENT" || status === "WAITING_MERCHANT";
}

// ../../packages/shared/src/schemas.ts
import { z as z3 } from "zod";
var LoginEmailSchema = z3.object({
  email: z3.string().trim().email(),
  password: z3.string().min(6).max(128)
});
var RegisterSchema = z3.object({
  email: z3.string().trim().email(),
  password: z3.string().min(6).max(128),
  fullName: z3.string().trim().min(2).max(100),
  phone: z3.string().trim().min(9).max(20).optional(),
  role: UserRoleEnum.default("BUYER"),
  merchantName: z3.string().trim().min(2).max(120).optional(),
  merchantAddress: z3.string().trim().min(5).max(300).optional(),
  vehicleBrand: z3.string().trim().min(2).max(80).optional(),
  vehiclePlate: z3.string().trim().min(4).max(20).optional(),
  vehicleColor: z3.string().trim().min(2).max(40).optional()
});
var GoogleAuthSchema = z3.object({
  idToken: z3.string().min(10).optional(),
  email: z3.string().trim().email().optional(),
  fullName: z3.string().trim().min(2).max(100).optional(),
  role: UserRoleEnum.default("BUYER")
});
var CreateProductSchema = z3.object({
  name: z3.string().trim().min(2).max(120),
  categoryName: z3.string().trim().min(2).max(60).default("Makanan Berat"),
  description: z3.string().trim().max(500).optional(),
  priceRp: z3.number().int().min(500).max(5e7),
  imageUrl: z3.string().url().optional()
});
var UpdateProductSchema = z3.object({
  name: z3.string().trim().min(2).max(120).optional(),
  categoryName: z3.string().trim().min(2).max(60).optional(),
  description: z3.string().trim().max(500).optional(),
  priceRp: z3.number().int().min(500).max(5e7).optional(),
  isAvailable: z3.boolean().optional()
});
var CoordinateSchema = z3.object({
  lat: z3.number().min(-90).max(90),
  lng: z3.number().min(-180).max(180)
});
var PricingQuoteSchema = z3.object({
  serviceType: ServiceTypeEnum,
  fulfillmentType: FulfillmentTypeEnum,
  itemsSubtotalRp: z3.number().int().min(0),
  pickup: CoordinateSchema,
  dropoff: CoordinateSchema.optional()
});
var CreateOrderItemSchema = z3.object({
  productId: z3.string().min(1),
  quantity: z3.number().int().min(1).max(99),
  variantIds: z3.array(z3.string()).default([]),
  notes: z3.string().max(200).optional()
});
var CreateOrderSchema = z3.object({
  serviceType: ServiceTypeEnum,
  fulfillmentType: FulfillmentTypeEnum,
  paymentMethod: PaymentMethodEnum,
  merchantId: z3.string().min(1).optional(),
  items: z3.array(CreateOrderItemSchema).optional(),
  pickupAddress: z3.string().min(5).max(300).optional(),
  pickupContactName: z3.string().min(2).max(100).optional(),
  pickupContactPhone: z3.string().min(9).max(20).optional(),
  pickup: CoordinateSchema.optional(),
  dropoffAddress: z3.string().min(5).max(300).optional(),
  dropoffNotes: z3.string().max(200).optional(),
  dropoffContactName: z3.string().min(2).max(100).optional(),
  dropoffContactPhone: z3.string().min(9).max(20).optional(),
  dropoff: CoordinateSchema.optional(),
  packageDescription: z3.string().min(3).max(250).optional(),
  packageWeightKg: z3.number().positive().max(20).optional()
});
var WithdrawRequestSchema = z3.object({
  amountRp: z3.number().int().min(2e4)
});
var CreateSupportTicketSchema = z3.object({
  orderId: z3.string().min(1).optional(),
  category: TicketCategoryEnum,
  priority: TicketPriorityEnum.default("NORMAL"),
  subject: z3.string().min(4).max(120),
  description: z3.string().min(10).max(2e3),
  evidencePhotoUrls: z3.array(z3.string().url()).max(5).default([])
});

// src/db/seed.ts
var PURWOREJO_16_DISTRICTS = [
  { code: "PWR_KOTA", name: "Kecamatan Purworejo", wave: 1, isActive: true, latMin: -7.75, latMax: -7.68, lngMin: 109.98, lngMax: 110.04 },
  { code: "KUTOARJO", name: "Kecamatan Kutoarjo", wave: 1, isActive: true, latMin: -7.76, latMax: -7.69, lngMin: 109.88, lngMax: 109.95 },
  { code: "BAYAN", name: "Kecamatan Bayan", wave: 1, isActive: true, latMin: -7.75, latMax: -7.69, lngMin: 109.94, lngMax: 109.99 },
  { code: "BANYUURIP", name: "Kecamatan Banyuurip", wave: 1, isActive: true, latMin: -7.8, latMax: -7.73, lngMin: 109.95, lngMax: 110.02 },
  { code: "LOANO", name: "Kecamatan Loano", wave: 2, isActive: false, latMin: -7.7, latMax: -7.63, lngMin: 110, lngMax: 110.08 },
  { code: "KALIGESING", name: "Kecamatan Kaligesing", wave: 2, isActive: false, latMin: -7.77, latMax: -7.68, lngMin: 110.04, lngMax: 110.14 },
  { code: "BAGELEN", name: "Kecamatan Bagelen", wave: 2, isActive: false, latMin: -7.85, latMax: -7.76, lngMin: 110, lngMax: 110.09 },
  { code: "PURWODADI", name: "Kecamatan Purwodadi", wave: 2, isActive: false, latMin: -7.87, latMax: -7.79, lngMin: 109.95, lngMax: 110.02 },
  { code: "NGOMBOL", name: "Kecamatan Ngombol", wave: 2, isActive: false, latMin: -7.88, latMax: -7.8, lngMin: 109.89, lngMax: 109.96 },
  { code: "GRABAG", name: "Kecamatan Grabag", wave: 2, isActive: false, latMin: -7.86, latMax: -7.77, lngMin: 109.83, lngMax: 109.9 },
  { code: "BUTUH", name: "Kecamatan Butuh", wave: 3, isActive: false, latMin: -7.78, latMax: -7.7, lngMin: 109.82, lngMax: 109.89 },
  { code: "PITURUH", name: "Kecamatan Pituruh", wave: 3, isActive: false, latMin: -7.72, latMax: -7.62, lngMin: 109.82, lngMax: 109.9 },
  { code: "KEMIRI", name: "Kecamatan Kemiri", wave: 3, isActive: false, latMin: -7.7, latMax: -7.58, lngMin: 109.88, lngMax: 109.96 },
  { code: "BRUNO", name: "Kecamatan Bruno", wave: 3, isActive: false, latMin: -7.63, latMax: -7.52, lngMin: 109.9, lngMax: 110 },
  { code: "GEBANG", name: "Kecamatan Gebang", wave: 3, isActive: false, latMin: -7.68, latMax: -7.59, lngMin: 109.96, lngMax: 110.04 },
  { code: "BENER", name: "Kecamatan Bener", wave: 3, isActive: false, latMin: -7.65, latMax: -7.55, lngMin: 110.02, lngMax: 110.12 }
];
async function seedPuroDatabase(prisma) {
  await prisma.systemConfig.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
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
      settlementReleaseMode: DEFAULT_SYSTEM_CONFIG.settlementReleaseMode
    }
  });
  for (const z4 of PURWOREJO_16_DISTRICTS) {
    await prisma.$executeRaw`
      INSERT INTO "GeofenceZone" ("id", "code", "name", "wave", "isActive", "boundary", "createdAt", "updatedAt")
      VALUES (
        ${`zone_${z4.code.toLowerCase()}`},
        ${z4.code},
        ${z4.name},
        ${z4.wave},
        ${z4.isActive},
        ST_Multi(ST_MakeEnvelope(${z4.lngMin}, ${z4.latMin}, ${z4.lngMax}, ${z4.latMax}, 4326)),
        NOW(),
        NOW()
      )
      ON CONFLICT ("code") DO NOTHING
    `;
  }
  const adminPasswordHash = await bcrypt.hash(
    process.env.SEED_ADMIN_PASSWORD ?? "PuroAdmin2026!",
    10
  );
  const demoPasswordHash = await bcrypt.hash(
    process.env.SEED_DEMO_PASSWORD ?? "PuroDemo2026!",
    10
  );
  await prisma.user.upsert({
    where: { email: "admin@puro.id" },
    update: {},
    create: {
      email: "admin@puro.id",
      passwordHash: adminPasswordHash,
      fullName: "Fito Pratama (Admin Puro)",
      phone: "6281200000001",
      phoneVerifiedAt: /* @__PURE__ */ new Date(),
      roles: ["SUPER_ADMIN", "ADMIN"],
      status: "ACTIVE"
    }
  });
  const reviewerBuyer = await prisma.user.upsert({
    where: { email: "reviewer.buyer@puro.id" },
    update: {},
    create: {
      email: "reviewer.buyer@puro.id",
      passwordHash: demoPasswordHash,
      fullName: "Google Play Reviewer (Pembeli)",
      phone: "6281100000001",
      phoneVerifiedAt: /* @__PURE__ */ new Date(),
      roles: ["BUYER"],
      status: "ACTIVE",
      isReviewerDemo: true
    }
  });
  const existingBuyerAddr = await prisma.userAddress.findFirst({
    where: { userId: reviewerBuyer.id }
  });
  if (!existingBuyerAddr) {
    await prisma.userAddress.create({
      data: {
        userId: reviewerBuyer.id,
        label: "Rumah (Alun-Alun)",
        recipient: reviewerBuyer.fullName,
        phone: "6281100000001",
        fullAddress: "Jl. Ahmad Yani No. 14, Sindurjan, Kec. Purworejo",
        notes: "Pagar hijau sebelah minimarket",
        lat: -7.7139,
        lng: 110.0086,
        isDefault: true
      }
    });
  }
  const starterMerchants = [
    {
      email: "reviewer.mitra@puro.id",
      ownerName: "Ibu Siti Aminah",
      phone: "6281100000002",
      isReviewerDemo: true,
      slug: "warung-dawet-ireng-soto-bu-siti",
      name: "Warung Dawet Ireng & Soto Bu Siti",
      category: "FOOD_BEVERAGE",
      description: "Dawet ireng asli Butuh & soto ayam kampung khas Alun-Alun Purworejo.",
      address: "Jl. Kol. Sugiono No. 18, Purworejo Kota",
      zoneCode: "PWR_KOTA",
      lat: -7.7128,
      lng: 110.0091,
      bankCode: "BRI",
      bankAccountNumber: "004201029384501",
      bankAccountName: "Siti Aminah",
      verificationStatus: "APPROVED",
      isOpen: true,
      products: [
        { name: "Soto Ayam Kampung Purworejo", categoryName: "Makanan Berat", description: "Kuah kaldu bening + suwiran ayam kampung & perkedel", priceRp: 18e3 },
        { name: "Dawet Ireng Asli Santan Segar", categoryName: "Minuman", description: "Gula aren murni Kaligesing + santan peras segar", priceRp: 1e4 },
        { name: "Nasi Goreng Kampung Telur Ceplok", categoryName: "Makanan Berat", description: "Bumbu ulek tradisional + kerupuk udang", priceRp: 19e3 },
        { name: "Tahu Kupat Purworejo", categoryName: "Makanan Berat", description: "Lontong, tahu goreng, kol, tauge & kuah kacang gula jawa", priceRp: 14e3 }
      ]
    },
    {
      email: "kedai.kaligesing@puro.id",
      ownerName: "Mas Bagus Wijaya",
      phone: "6281322001002",
      isReviewerDemo: false,
      slug: "kedai-kopi-manggis-kaligesing",
      name: "Kedai Kopi & Manggis Kaligesing",
      category: "FOOD_BEVERAGE",
      description: "Kopi robusta lereng Menoreh & es teh manggis segar.",
      address: "Jl. Pemuda No. 42, Kec. Purworejo",
      zoneCode: "PWR_KOTA",
      lat: -7.7165,
      lng: 110.0112,
      bankCode: "BCA",
      bankAccountNumber: "2340918273",
      bankAccountName: "Bagus Wijaya",
      verificationStatus: "APPROVED",
      isOpen: true,
      products: [
        { name: "Kopi Susu Gula Aren Menoreh", categoryName: "Minuman", description: "Espresso robusta lokal + susu segar + gula aren", priceRp: 16e3 },
        { name: "Es Teh Manggis Kaligesing", categoryName: "Minuman", description: "Teh seduh wangi dengan sirup kulit manggis segar", priceRp: 12e3 },
        { name: "Pisang Goreng Keju Cokelat", categoryName: "Camilan", description: "Pisang kepok renyah isi 5 potong", priceRp: 15e3 }
      ]
    },
    {
      email: "sembako.kutoarjo@puro.id",
      ownerName: "Pak Hendro Susilo",
      phone: "6281322001003",
      isReviewerDemo: false,
      slug: "toko-sembako-berkah-kutoarjo",
      name: "Toko Sembako Berkah Kutoarjo",
      category: "GROCERY_MART",
      description: "Beras lokal Purworejo, minyak goreng, telur & kebutuhan harian.",
      address: "Jl. Pangeran Diponegoro No. 88, Kutoarjo",
      zoneCode: "KUTOARJO",
      lat: -7.7182,
      lng: 109.9145,
      bankCode: "MANDIRI",
      bankAccountNumber: "1360009182736",
      bankAccountName: "Hendro Susilo",
      verificationStatus: "APPROVED",
      isOpen: true,
      products: [
        { name: "Beras Pandan Wangi Purworejo 5kg", categoryName: "Sembako", description: "Pulen wangi hasil panen petani lokal", priceRp: 74e3 },
        { name: "Telur Ayam Negeri 1kg", categoryName: "Sembako", description: "Segar langsung dari peternak Banyuurip", priceRp: 29e3 },
        { name: "Minyak Goreng Kemasan 1L", categoryName: "Sembako", description: "Kualitas jernih kemasan pouch 1 liter", priceRp: 17500 }
      ]
    },
    {
      email: "oleholeh.burini@puro.id",
      ownerName: "Ibu Rini Wulandari",
      phone: "6281322001004",
      isReviewerDemo: false,
      slug: "oleh-oleh-geblek-clorot-bu-rini",
      name: "Oleh-Oleh Geblek & Clorot Bu Rini",
      category: "SOUVENIR_CRAFT",
      description: "Clorot janur, geblek hangat, kue lompong & rengginang Purworejo.",
      address: "Jl. Urip Sumoharjo No. 9, Bayan",
      zoneCode: "BAYAN",
      lat: -7.7201,
      lng: 109.9632,
      bankCode: "BRI",
      bankAccountNumber: "004201088441201",
      bankAccountName: "Rini Wulandari",
      verificationStatus: "APPROVED",
      isOpen: true,
      products: [
        { name: "Clorot Janur Khas Purworejo (Isi 10)", categoryName: "Oleh-Oleh", description: "Kue tradisional kenyal manis gula merah bungkus janur", priceRp: 25e3 },
        { name: "Geblek Hangat Gurih (1 Porsi)", categoryName: "Oleh-Oleh", description: "Digoreng dadakan + sambal kecap cabai rawit", priceRp: 12e3 },
        { name: "Kue Lompong Isi Kacang (Isi 6)", categoryName: "Oleh-Oleh", description: "Kue lompong hitam lembut khas Kutoarjo-Purworejo", priceRp: 22e3 }
      ]
    },
    {
      email: "pending.warung@puro.id",
      ownerName: "Pak Slamet Widodo",
      phone: "6281322001009",
      isReviewerDemo: false,
      slug: "sate-winong-pak-slamet",
      name: "Sate Winong Pak Slamet",
      category: "FOOD_BEVERAGE",
      description: "Sate kambing empuk khas Winong Kemiri (menunggu verifikasi KYC).",
      address: "Jl. Jenderal Sudirman No. 102, Purworejo",
      zoneCode: "PWR_KOTA",
      lat: -7.711,
      lng: 110.006,
      bankCode: "BRI",
      bankAccountNumber: "004201099001122",
      bankAccountName: "Slamet Widodo",
      verificationStatus: "PENDING_VERIFICATION",
      isOpen: false,
      products: []
    }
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
        phoneVerifiedAt: /* @__PURE__ */ new Date(),
        roles: ["MERCHANT"],
        status: "ACTIVE",
        isReviewerDemo: m.isReviewerDemo
      }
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
        verifiedAt: m.verificationStatus === "APPROVED" ? /* @__PURE__ */ new Date() : null,
        isOpen: m.isOpen,
        supportsSelfPickup: true,
        ratingAvg: 4.8,
        ratingCount: 38
      }
    });
    await prisma.wallet.upsert({
      where: { merchantId: merchant.id },
      update: {},
      create: {
        ownerType: "MERCHANT",
        merchantId: merchant.id,
        pendingBalanceRp: m.isReviewerDemo ? 158e3 : 45e3,
        availableBalanceRp: m.isReviewerDemo ? 285e3 : 12e4,
        depositBalanceRp: 0
      }
    });
    const existingProductCount = await prisma.product.count({
      where: { merchantId: merchant.id }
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
          sortOrder: idx
        }))
      });
    }
  }
  const starterDrivers = [
    {
      email: "reviewer.driver@puro.id",
      fullName: "Mas Budi Santoso",
      phone: "6281100000003",
      isReviewerDemo: true,
      vehicleBrand: "Honda Beat Street",
      vehiclePlate: "AA 4821 CV",
      vehicleColor: "Hitam",
      bankCode: "BRI",
      bankAccountNumber: "004201077889900",
      verificationStatus: "APPROVED",
      isOnline: true,
      lat: -7.7134,
      lng: 110.0079
    },
    {
      email: "arif.driver@puro.id",
      fullName: "Mas Arif Kurniawan",
      phone: "6281322002002",
      isReviewerDemo: false,
      vehicleBrand: "Yamaha Mio M3",
      vehiclePlate: "AA 2910 PC",
      vehicleColor: "Biru",
      bankCode: "BCA",
      bankAccountNumber: "2340887766",
      verificationStatus: "APPROVED",
      isOnline: true,
      lat: -7.7178,
      lng: 109.921
    },
    {
      email: "pending.driver@puro.id",
      fullName: "Mas Wahyu Hidayat",
      phone: "6281322002009",
      isReviewerDemo: false,
      vehicleBrand: "Honda Vario 125",
      vehiclePlate: "AA 6102 WV",
      vehicleColor: "Merah",
      bankCode: "DANA",
      bankAccountNumber: "081322002009",
      verificationStatus: "PENDING_VERIFICATION",
      isOnline: false,
      lat: -7.721,
      lng: 109.972
    }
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
        phoneVerifiedAt: /* @__PURE__ */ new Date(),
        roles: ["DRIVER"],
        status: "ACTIVE",
        isReviewerDemo: d.isReviewerDemo
      }
    });
    const driver = await prisma.driver.upsert({
      where: { vehiclePlate: d.vehiclePlate },
      update: {},
      create: {
        userId: user.id,
        vehicleBrand: d.vehicleBrand,
        vehiclePlate: d.vehiclePlate,
        vehicleColor: d.vehicleColor,
        ktpObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, "_")}/ktp.jpg`,
        selfieKtpObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, "_")}/selfie.jpg`,
        simCObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, "_")}/simc.jpg`,
        stnkObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, "_")}/stnk.jpg`,
        vehiclePhotoObjectKey: `kyc/drivers/${d.vehiclePlate.replace(/\s+/g, "_")}/vehicle.jpg`,
        bankCode: d.bankCode,
        bankAccountNumber: d.bankAccountNumber,
        bankAccountName: d.fullName,
        verificationStatus: d.verificationStatus,
        verifiedAt: d.verificationStatus === "APPROVED" ? /* @__PURE__ */ new Date() : null,
        isOnline: d.isOnline,
        lastLat: d.lat,
        lastLng: d.lng,
        lastLocationAt: /* @__PURE__ */ new Date(),
        ratingAvg: 4.9,
        ratingCount: 64,
        totalCompletedOrder: 64
      }
    });
    await prisma.wallet.upsert({
      where: { driverId: driver.id },
      update: {},
      create: {
        ownerType: "DRIVER",
        driverId: driver.id,
        pendingBalanceRp: d.isReviewerDemo ? 57600 : 18e3,
        availableBalanceRp: d.isReviewerDemo ? 144e3 : 95e3,
        depositBalanceRp: d.isReviewerDemo ? 42e3 : 3e4
      }
    });
  }
  await prisma.settlementBatch.upsert({
    where: { batchCode: "STL-PURO-INIT-01" },
    update: {},
    create: {
      batchCode: "STL-PURO-INIT-01",
      midtransPayoutRef: "MAP-SETTLE-2026-01",
      totalGrossRp: 245e3,
      totalMidtransFeeRp: 0,
      totalNetReceivedRp: 245e3,
      releasedMerchantRp: 158e3,
      releasedDriverRp: 57600,
      status: "DRAFT",
      notes: "Batch kliring Midtrans QRIS siap konfirmasi Admin"
    }
  });
  const existingPromoCount = await prisma.promoBanner.count();
  if (existingPromoCount === 0) {
    await prisma.promoBanner.createMany({
      data: [
        {
          title: "PUROHEMAT \u2014 Diskon Ongkir Rp3.000 Khusus Wave 1 Purworejo",
          imageUrl: "/brand/feature-graphic-puro.png",
          linkUrl: "#unduh",
          isActive: true,
          sortOrder: 1
        },
        {
          title: "AMBILSENDIRI \u2014 Self-Pickup Tanpa Ongkir, Biaya Layanan Rp1.000",
          imageUrl: "/brand/feature-graphic-puro.png",
          linkUrl: "#unduh",
          isActive: true,
          sortOrder: 2
        }
      ]
    });
  }
}
var isDirectRun = typeof process !== "undefined" && process.argv[1] !== void 0 && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const prisma = new PrismaClient2();
  seedPuroDatabase(prisma).then(() => {
    console.log("\u2705 Seed database Puro Purworejo selesai!");
  }).catch((err) => {
    console.error("\u274C Seed database gagal:", err);
    process.exitCode = 1;
  }).finally(() => prisma.$disconnect());
}

// src/prisma-server.ts
import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { Server as SocketIOServer } from "socket.io";

// src/services/order-state-machine.service.ts
var InvalidStateTransitionError = class extends Error {
  statusCode = 409;
  code = "INVALID_STATE_TRANSITION";
  constructor(from, to, detail) {
    super(detail ?? `Transisi order dari ${from} ke ${to} tidak diizinkan.`);
  }
};
function assertOrderTransition(from, to, actor) {
  if (!canTransitionOrderStatus(from, to)) {
    throw new InvalidStateTransitionError(from, to);
  }
  if (to === "CANCELLED" && actor === "BUYER" && !canBuyerCancelOrder(from)) {
    throw new InvalidStateTransitionError(
      from,
      to,
      "Pesanan sudah diterima UMKM sehingga tidak dapat dibatalkan sepihak oleh pembeli."
    );
  }
}

// src/services/midtrans.service.ts
import { createHash, timingSafeEqual } from "node:crypto";
function isMidtransProduction() {
  return process.env.MIDTRANS_IS_PRODUCTION === "true";
}
function getMidtransServerKey() {
  return process.env.MIDTRANS_SERVER_KEY?.trim() || "SB-Mid-server-dev";
}
function signMidtransWebhookPayload(params) {
  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  return createHash("sha512").update(raw).digest("hex");
}
function verifyMidtransSignature(payload, serverKey) {
  if (!payload.signature_key || !serverKey) return false;
  const expected = signMidtransWebhookPayload({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    serverKey
  });
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(payload.signature_key.toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
function mapMidtransStatusToPaymentStatus(txStatus, fraudStatus) {
  if (txStatus === "settlement") return "PAID";
  if (txStatus === "capture") {
    return fraudStatus === "accept" || !fraudStatus ? "PAID" : "PENDING";
  }
  if (txStatus === "expire") return "EXPIRED";
  if (txStatus === "deny" || txStatus === "cancel") return "FAILED";
  return "PENDING";
}
async function createMidtransSnapTransaction(params) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const hasRealKey = Boolean(serverKey) && serverKey !== "SB-Mid-server-dev" && !serverKey.includes("REPLACE");
  if (!hasRealKey) {
    return {
      snapToken: `snap-sandbox-${params.orderCode}`,
      redirectUrl: null,
      isLiveMidtrans: false
    };
  }
  const endpoint = isMidtransProduction() ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const auth = Buffer.from(`${serverKey}:`).toString("base64");
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderCode,
        gross_amount: Math.round(params.grossAmountRp)
      },
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail ?? "pembeli@puro.id",
        phone: params.customerPhone ?? "6281200000000"
      }
    })
  });
  if (!res.ok) {
    throw new Error(`Midtrans Snap gagal (HTTP ${res.status})`);
  }
  const json = await res.json();
  return {
    snapToken: json.token,
    redirectUrl: json.redirect_url ?? null,
    isLiveMidtrans: true
  };
}

// src/services/reverse-wa.service.ts
import { randomInt } from "node:crypto";
function createReverseWaChallenge(userId, officialWaNumber, ttlMinutes = 10) {
  const digits = randomInt(1e4, 99999);
  const code = `PURO-${digits}`;
  const text = encodeURIComponent(`VERIFIKASI ${code}`);
  const cleanNumber = officialWaNumber.replace(/\D/g, "");
  return {
    userId,
    code,
    expiresAt: new Date(Date.now() + ttlMinutes * 6e4),
    waDeepLink: `https://wa.me/${cleanNumber}?text=${text}`
  };
}
function extractVerificationCodeFromWaText(messageText) {
  const match = messageText.toUpperCase().match(/\bPURO-\d{5}\b/);
  return match ? match[0] : null;
}

// src/services/auth.service.ts
import bcrypt2 from "bcryptjs";
import jwt from "jsonwebtoken";
var DEV_FALLBACK_SECRET = "puro-purworejo-dev-jwt-secret-change-in-prod";
function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET wajib diset minimal 16 karakter di production mode!");
  }
  return DEV_FALLBACK_SECRET;
}
async function hashPassword(plain) {
  return bcrypt2.hash(plain, 10);
}
async function verifyPassword(plain, hash) {
  return bcrypt2.compare(plain, hash);
}
function signAccessToken(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "30d" });
}
function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || typeof decoded.sub !== "string") return null;
    return decoded;
  } catch {
    return null;
  }
}
function extractBearerToken(request) {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}
function getAuthFromRequest(request) {
  const token = extractBearerToken(request);
  if (!token) return null;
  return verifyAccessToken(token);
}
function requireAuth(request, reply, allowedRoles) {
  const auth = getAuthFromRequest(request);
  if (!auth) {
    void reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Sesi login diperlukan. Silakan masuk terlebih dahulu." }
    });
    return null;
  }
  if (allowedRoles && allowedRoles.length > 0) {
    const ok = auth.roles.some((r) => allowedRoles.includes(r));
    if (!ok) {
      void reply.status(403).send({
        success: false,
        error: { code: "FORBIDDEN", message: "Akun Anda tidak memiliki akses ke fitur ini." }
      });
      return null;
    }
  }
  return auth;
}
async function verifyGoogleIdToken(idToken) {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.sub || !data.email) return null;
    const expectedClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (expectedClientId && data.aud && data.aud !== expectedClientId) {
      return null;
    }
    return {
      googleId: data.sub,
      email: data.email.toLowerCase(),
      fullName: data.name ?? data.email.split("@")[0] ?? "Pengguna Puro",
      avatarUrl: data.picture
    };
  } catch {
    return null;
  }
}

// src/services/ledger.service.ts
var ManualAdminPayoutAdapter = class {
  adapterName = "MANUAL_ADMIN";
  async dispatchPayout() {
    return {
      adapter: "MANUAL_ADMIN",
      status: "QUEUED_FOR_ADMIN"
    };
  }
};

// src/services/prisma-ledger.service.ts
var PrismaWalletLedgerService = class {
  constructor(prisma, payoutProvider = new ManualAdminPayoutAdapter()) {
    this.prisma = prisma;
    this.payoutProvider = payoutProvider;
  }
  prisma;
  payoutProvider;
  async appendInTx(tx, params) {
    if (!Number.isInteger(params.amountRp) || params.amountRp <= 0) {
      throw new Error("amountRp wajib integer Rupiah > 0");
    }
    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      select: { id: true }
    });
    if (existing) return false;
    const lockedRows = await tx.$queryRaw`
      SELECT id, "pendingBalanceRp", "availableBalanceRp", "depositBalanceRp"
      FROM "Wallet"
      WHERE id = ${params.walletId}
      FOR UPDATE
    `;
    const wallet = lockedRows[0];
    if (!wallet) {
      throw new Error(`Wallet ${params.walletId} tidak ditemukan`);
    }
    const delta = params.direction === "CREDIT" ? params.amountRp : -params.amountRp;
    let nextPending = wallet.pendingBalanceRp;
    let nextAvailable = wallet.availableBalanceRp;
    let nextDeposit = wallet.depositBalanceRp;
    let balanceAfterRp = 0;
    if (params.bucket === "PENDING") {
      nextPending += delta;
      if (nextPending < 0) throw new Error("Saldo Pending tidak mencukupi");
      balanceAfterRp = nextPending;
    } else if (params.bucket === "AVAILABLE") {
      nextAvailable += delta;
      if (nextAvailable < 0) throw new Error("Saldo Siap Tarik (Available) tidak mencukupi");
      balanceAfterRp = nextAvailable;
    } else {
      nextDeposit += delta;
      if (nextDeposit < 0) throw new Error("Saldo Deposit Driver tidak mencukupi");
      balanceAfterRp = nextDeposit;
    }
    await tx.wallet.update({
      where: { id: params.walletId },
      data: {
        pendingBalanceRp: nextPending,
        availableBalanceRp: nextAvailable,
        depositBalanceRp: nextDeposit
      }
    });
    await tx.walletTransaction.create({
      data: {
        idempotencyKey: params.idempotencyKey,
        walletId: params.walletId,
        orderId: params.orderId,
        settlementBatchId: params.settlementBatchId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: params.bucket,
        direction: params.direction,
        entryType: params.entryType,
        amountRp: params.amountRp,
        balanceAfterRp,
        description: params.description
      }
    });
    return true;
  }
  async creditPendingOnOrderCompleted(params) {
    const targetBucket = params.instantRelease ? "AVAILABLE" : "PENDING";
    await this.prisma.$transaction(async (tx) => {
      if (params.merchantWalletId && params.merchantNetEarningRp > 0) {
        await this.appendInTx(tx, {
          idempotencyKey: `order:${params.orderId}:merchant:pending`,
          walletId: params.merchantWalletId,
          orderId: params.orderId,
          bucket: targetBucket,
          direction: "CREDIT",
          entryType: "ORDER_EARNING_PENDING",
          amountRp: params.merchantNetEarningRp,
          description: `Pendapatan order ${params.orderId} (${params.instantRelease ? "rilis instan" : "menunggu kliring Midtrans H+1\u2013H+2 hari kerja"})`
        });
      }
      if (params.driverWalletId && params.driverNetEarningRp > 0) {
        await this.appendInTx(tx, {
          idempotencyKey: `order:${params.orderId}:driver:pending`,
          walletId: params.driverWalletId,
          orderId: params.orderId,
          bucket: targetBucket,
          direction: "CREDIT",
          entryType: "ORDER_EARNING_PENDING",
          amountRp: params.driverNetEarningRp,
          description: `Ongkir bersih order ${params.orderId} (${params.instantRelease ? "rilis instan" : "menunggu kliring Midtrans H+1\u2013H+2 hari kerja"})`
        });
      }
    });
  }
  async releaseSettlementBatch(params) {
    let releasedCount = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const item of params.releases) {
        if (item.amountRp <= 0) continue;
        const debited = await this.appendInTx(tx, {
          idempotencyKey: `settlement:${params.settlementBatchId}:wallet:${item.walletId}:debit`,
          walletId: item.walletId,
          settlementBatchId: params.settlementBatchId,
          bucket: "PENDING",
          direction: "DEBIT",
          entryType: "SETTLEMENT_RELEASE",
          amountRp: item.amountRp,
          description: `Pelepasan kliring Midtrans batch ${params.settlementBatchId}`
        });
        if (debited) {
          await this.appendInTx(tx, {
            idempotencyKey: `settlement:${params.settlementBatchId}:wallet:${item.walletId}:credit`,
            walletId: item.walletId,
            settlementBatchId: params.settlementBatchId,
            bucket: "AVAILABLE",
            direction: "CREDIT",
            entryType: "SETTLEMENT_RELEASE",
            amountRp: item.amountRp,
            description: `Dana siap tarik dari batch settlement ${params.settlementBatchId}`
          });
          releasedCount += 1;
        }
      }
    });
    return releasedCount;
  }
  async requestWithdraw(params) {
    if (params.amountRp < params.minWithdrawRp) {
      throw new Error(
        `Minimal penarikan saldo adalah Rp${params.minWithdrawRp.toLocaleString("id-ID")}`
      );
    }
    const held = await this.prisma.$transaction(
      async (tx) => this.appendInTx(tx, {
        idempotencyKey: `withdraw:${params.withdrawRequestId}:hold`,
        walletId: params.walletId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: "AVAILABLE",
        direction: "DEBIT",
        entryType: "WITHDRAW_HOLD",
        amountRp: params.amountRp,
        description: `Pengajuan tarik saldo ${params.withdrawCode} ke ${params.bankCode}`
      })
    );
    if (!held) {
      return { adapter: this.payoutProvider.adapterName, status: "QUEUED_FOR_ADMIN" };
    }
    return this.payoutProvider.dispatchPayout({
      withdrawCode: params.withdrawCode,
      amountRp: params.amountRp,
      bankCode: params.bankCode,
      bankAccountNumber: params.bankAccountNumber,
      bankAccountName: params.bankAccountName
    });
  }
  async rejectWithdrawReversal(params) {
    await this.prisma.$transaction(async (tx) => {
      await this.appendInTx(tx, {
        idempotencyKey: `withdraw:${params.withdrawRequestId}:reversal`,
        walletId: params.walletId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: "AVAILABLE",
        direction: "CREDIT",
        entryType: "WITHDRAW_REJECTED_REVERSAL",
        amountRp: params.amountRp,
        description: `Pengembalian saldo tarik dana ditolak: ${params.reason}`
      });
    });
  }
  async deductCodCommissionFromDeposit(params) {
    if (params.platformDeductionRp <= 0) return;
    await this.prisma.$transaction(async (tx) => {
      await this.appendInTx(tx, {
        idempotencyKey: `order:${params.orderId}:driver:cod_deduct`,
        walletId: params.driverWalletId,
        orderId: params.orderId,
        bucket: "DEPOSIT",
        direction: "DEBIT",
        entryType: "COD_COMMISSION_DEDUCTION",
        amountRp: params.platformDeductionRp,
        description: `Potongan komisi & biaya layanan COD order ${params.orderId}`
      });
    });
  }
  async topUpDriverDeposit(params) {
    await this.prisma.$transaction(async (tx) => {
      if (params.source === "AVAILABLE") {
        const debited = await this.appendInTx(tx, {
          idempotencyKey: `topup:${params.topUpId}:from_available`,
          walletId: params.driverWalletId,
          bucket: "AVAILABLE",
          direction: "DEBIT",
          entryType: "DRIVER_DEPOSIT_TOPUP",
          amountRp: params.amountRp,
          description: `Transfer saldo siap tarik ke Deposit COD (${params.topUpId})`
        });
        if (!debited) return;
      }
      await this.appendInTx(tx, {
        idempotencyKey: `topup:${params.topUpId}:credit_deposit`,
        walletId: params.driverWalletId,
        bucket: "DEPOSIT",
        direction: "CREDIT",
        entryType: "DRIVER_DEPOSIT_TOPUP",
        amountRp: params.amountRp,
        description: `Top-Up Deposit COD via ${params.source}`
      });
    });
  }
};

// src/services/storage.service.ts
async function createPrivateKycPresignedUrl(objectKey, expiresInSec = 300) {
  const safeExpiry = Math.min(Math.max(expiresInSec, 60), 300);
  const bucket = process.env.KYC_PRIVATE_BUCKET ?? "puro-private-kyc";
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (supabaseUrl && serviceRoleKey) {
    const cleanBase = supabaseUrl.replace(/\/+$/, "");
    const cleanKey = objectKey.replace(/^\/+/, "");
    try {
      const res = await fetch(
        `${cleanBase}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${cleanKey}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            apikey: serviceRoleKey,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ expiresIn: safeExpiry })
        }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.signedURL) {
          return {
            url: `${cleanBase}/storage/v1${json.signedURL}`,
            expiresInSec: safeExpiry
          };
        }
      }
    } catch {
    }
  }
  const exp = Math.floor(Date.now() / 1e3) + safeExpiry;
  const apiBase = (process.env.PUBLIC_API_URL ?? "https://api.puro.id").replace(/\/+$/, "");
  return {
    url: `${apiBase}/v1/admin/kyc/private-preview?key=${encodeURIComponent(objectKey)}&exp=${exp}`,
    expiresInSec: safeExpiry
  };
}

// src/services/redis.service.ts
import Redis from "ioredis";
var DriverGeoService = class {
  redis = null;
  geoKey = "drivers:online:geo";
  constructor() {
    const url = process.env.REDIS_URL?.trim();
    if (url) {
      this.redis = new Redis(url, {
        maxRetriesPerRequest: 2,
        enableOfflineQueue: false,
        lazyConnect: true
      });
      this.redis.on("error", () => {
      });
      void this.redis.connect().catch(() => {
        this.redis = null;
      });
    }
  }
  get isRedisEnabled() {
    return this.redis !== null && this.redis.status === "ready";
  }
  async updateDriverLocation(driverId, lat, lng) {
    if (!this.isRedisEnabled || !this.redis) return;
    try {
      await this.redis.geoadd(this.geoKey, lng, lat, driverId);
      await this.redis.set(`drivers:heartbeat:${driverId}`, "1", "EX", 90);
    } catch {
    }
  }
  async removeDriver(driverId) {
    if (!this.isRedisEnabled || !this.redis) return;
    try {
      await this.redis.zrem(this.geoKey, driverId);
      await this.redis.del(`drivers:heartbeat:${driverId}`);
    } catch {
    }
  }
  async close() {
    if (this.redis) {
      await this.redis.quit().catch(() => {
      });
    }
  }
};

// src/prisma-server.ts
async function estimateRouteDistanceMeters(pickup, dropoff) {
  if (!dropoff) return 0;
  const osrmBase = process.env.OSRM_BASE_URL?.trim();
  if (osrmBase) {
    try {
      const url = `${osrmBase.replace(/\/+$/, "")}/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=false`;
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const json = await res.json();
        const meters = json.routes?.[0]?.distance;
        if (typeof meters === "number" && meters > 0) {
          return Math.max(500, Math.round(meters));
        }
      }
    } catch {
      console.warn("[OSRM] Tidak dapat dihubungi, fallback ke Haversine x 1.35");
    }
  }
  const dLat = (dropoff.lat - pickup.lat) * 111320;
  const dLng = (dropoff.lng - pickup.lng) * 110200;
  return Math.max(500, Math.round(Math.hypot(dLat, dLng) * 1.35));
}
function mapCategoryLabel(category) {
  switch (category) {
    case "FOOD_BEVERAGE":
      return "Kuliner";
    case "GROCERY_MART":
      return "Sembako";
    case "SOUVENIR_CRAFT":
      return "Oleh-Oleh";
    default:
      return "UMKM Lokal";
  }
}
function mapServiceByCategory(category) {
  return category === "GROCERY_MART" ? "PURO_MART" : "PURO_FOOD";
}
function buildPrismaServer(prisma) {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });
  const ledger = new PrismaWalletLedgerService(prisma);
  const geo = new DriverGeoService();
  const orderIdempotency = /* @__PURE__ */ new Map();
  const allowedOrigins = process.env.CORS_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean);
  app.register(cors, {
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true
  });
  const io = new SocketIOServer(app.server, {
    cors: { origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : "*" }
  });
  io.on("connection", (socket) => {
    socket.on("order:join", (orderId) => {
      void socket.join(`order:${orderId}`);
    });
    socket.on("support:join", (ticketId) => {
      void socket.join(`ticket:${ticketId}`);
    });
    socket.on("admin:join", () => {
      void socket.join("admin:ops");
    });
    socket.on(
      "driver:location:update",
      async (payload) => {
        if (payload.driverId) {
          await geo.updateDriverLocation(payload.driverId, payload.lat, payload.lng);
          await prisma.driver.update({
            where: { id: payload.driverId },
            data: { lastLat: payload.lat, lastLng: payload.lng, lastLocationAt: /* @__PURE__ */ new Date() }
          }).catch(() => {
          });
          io.to("admin:ops").emit("driver:location", payload);
        }
        if (payload.orderId) {
          io.to(`order:${payload.orderId}`).emit("order:driver:location", payload);
        }
      }
    );
  });
  app.addHook("onClose", async () => {
    await geo.close();
  });
  const getSystemConfig = async () => {
    const row = await prisma.systemConfig.findUnique({ where: { id: "singleton" } });
    if (!row) return { ...DEFAULT_SYSTEM_CONFIG };
    return {
      merchantCommissionBps: row.merchantCommissionBps,
      driverCommissionBps: row.driverCommissionBps,
      buyerFeeDeliveryRp: row.buyerFeeDeliveryRp,
      buyerFeeSelfPickupRp: row.buyerFeeSelfPickupRp,
      baseDeliveryFeeRp: row.baseDeliveryFeeRp,
      baseDeliveryDistanceM: row.baseDeliveryDistanceM,
      perKmDeliveryFeeRp: row.perKmDeliveryFeeRp,
      maxDeliveryDistanceM: row.maxDeliveryDistanceM,
      maxCodAmountRp: row.maxCodAmountRp,
      minDriverDepositCodRp: row.minDriverDepositCodRp,
      minWithdrawAmountRp: row.minWithdrawAmountRp,
      offerTimeoutSeconds: row.offerTimeoutSeconds,
      maxOfferAttempts: row.maxOfferAttempts,
      settlementReleaseMode: row.settlementReleaseMode
    };
  };
  const toOrderDto = (o) => {
    const merchantCommissionRp = Math.max(0, o.itemsSubtotalRp - o.merchantNetEarningRp);
    const driverCommissionRp = Math.max(0, o.deliveryFeeRp - o.driverNetEarningRp);
    const itemsSummary = o.items && o.items.length > 0 ? o.items.map((it) => `${it.quantity}\xD7 ${it.productNameSnapshot}`).join(", ") : o.packageDescription ?? "Paket PuroKirim";
    return {
      id: o.id,
      code: o.orderCode,
      buyerName: o.buyer?.fullName ?? "Pembeli Puro",
      merchantId: o.merchant?.id,
      merchantName: o.merchant?.name ?? "PuroKirim Instan",
      driverId: o.driver?.id,
      driverName: o.driver?.user.fullName,
      serviceType: o.serviceType,
      fulfillmentType: o.fulfillmentType,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentMethod === "COD" && o.paymentStatus === "PENDING" ? "COD_DUE" : o.paymentStatus,
      status: o.status,
      itemsSummary,
      pickupAddress: o.pickupAddress,
      dropoffAddress: o.dropoffAddress ?? `Ambil Sendiri di ${o.merchant?.name ?? "Toko"}`,
      distanceMeters: o.distanceMeters,
      breakdown: {
        itemsSubtotalRp: o.itemsSubtotalRp,
        deliveryFeeRp: o.deliveryFeeRp,
        buyerPlatformFeeRp: o.buyerPlatformFeeRp,
        discountRp: o.discountRp,
        grandTotalRp: o.grandTotalRp,
        merchantCommissionRp,
        merchantNetEarningRp: o.merchantNetEarningRp,
        driverCommissionRp,
        driverNetEarningRp: o.driverNetEarningRp,
        platformNetRevenueRp: o.platformNetRevenueRp
      },
      pickupPin: o.selfPickupPin,
      midtransSnapToken: o.payment?.snapToken ?? null,
      midtransRedirectUrl: o.payment?.snapRedirectUrl ?? null,
      createdAt: o.createdAt.toISOString()
    };
  };
  const emitOrderChange = (order) => {
    io.to(`order:${order.id}`).emit("order:status:changed", {
      orderId: order.id,
      orderCode: order.code,
      status: order.status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    io.to("admin:ops").emit("admin:order:updated", order);
  };
  const recordAudit = async (adminId, action, targetId, metaJson) => {
    await prisma.auditLog.create({
      data: {
        adminId,
        action,
        targetId,
        metaJson: metaJson ? metaJson : void 0
      }
    }).catch(() => {
    });
  };
  app.get("/health", async () => {
    const zones = await prisma.geofenceZone.findMany({
      where: { isActive: true },
      select: { code: true }
    });
    return {
      success: true,
      data: {
        service: "puro-api",
        mode: "production-postgres",
        region: "Kabupaten Purworejo",
        activeZones: zones.map((z4) => z4.code),
        midtransProduction: isMidtransProduction(),
        redisEnabled: geo.isRedisEnabled,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      }
    };
  });
  app.get("/v1/geofence/check", async (request) => {
    const q = request.query;
    const lat = Number(q.lat ?? -7.714);
    const lng = Number(q.lng ?? 110.008);
    const matched = await prisma.$queryRaw`
      SELECT code, name, "isActive"
      FROM "GeofenceZone"
      WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326))
      LIMIT 1
    `;
    const zone = matched[0];
    const inPurworejo = Boolean(zone) || lat >= -7.9 && lat <= -7.5 && lng >= 109.75 && lng <= 110.16;
    return {
      success: true,
      data: {
        inPurworejo,
        allowedDelivery: Boolean(zone?.isActive),
        allowedSelfPickup: inPurworejo,
        zoneCode: zone?.code ?? null,
        zoneName: zone?.name ?? (inPurworejo ? "Kabupaten Purworejo" : "Di luar Purworejo")
      }
    };
  });
  const buildAuthResponse = async (userId) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { merchantProfile: true, driverProfile: true }
    });
    const roles = user.roles;
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles,
      merchantId: user.merchantProfile?.id ?? null,
      driverId: user.driverProfile?.id ?? null
    });
    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        phoneVerified: Boolean(user.phoneVerifiedAt),
        roles,
        isReviewerDemo: user.isReviewerDemo,
        merchantId: user.merchantProfile?.id ?? null,
        driverId: user.driverProfile?.id ?? null
      }
    };
  };
  app.post("/v1/auth/register", async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Data pendaftaran belum lengkap atau tidak valid.", details: parsed.error.flatten() }
      });
    }
    const data = parsed.data;
    const emailLower = data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: { code: "EMAIL_EXISTS", message: "Email sudah terdaftar. Silakan masuk dengan akun Anda." }
      });
    }
    const safeRole = data.role === "MERCHANT" || data.role === "DRIVER" ? data.role : "BUYER";
    const passwordHash = await hashPassword(data.password);
    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: emailLower,
          passwordHash,
          fullName: data.fullName,
          phone: data.phone || null,
          roles: [safeRole],
          status: "ACTIVE"
        }
      });
      if (safeRole === "MERCHANT") {
        const slug = `${(data.merchantName ?? data.fullName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${randomUUID().slice(0, 5)}`;
        const merchant = await tx.merchant.create({
          data: {
            userId: user.id,
            zoneId: "zone_pwr_kota",
            name: data.merchantName ?? `Warung ${data.fullName}`,
            slug,
            category: "FOOD_BEVERAGE",
            description: "UMKM Lokal Purworejo",
            phone: data.phone ?? "6281200000000",
            address: data.merchantAddress ?? "Kecamatan Purworejo, Kabupaten Purworejo",
            lat: -7.714,
            lng: 110.008,
            ktpObjectKey: `kyc/merchants/${slug}/ktp.jpg`,
            storefrontObjectKey: `kyc/merchants/${slug}/storefront.jpg`,
            bankCode: "BRI",
            bankAccountNumber: "0000000000",
            bankAccountName: data.fullName,
            verificationStatus: "PENDING_VERIFICATION"
          }
        });
        await tx.wallet.create({
          data: { ownerType: "MERCHANT", merchantId: merchant.id }
        });
      } else if (safeRole === "DRIVER") {
        const plate = (data.vehiclePlate ?? `AA ${Math.floor(1e3 + Math.random() * 8999)} PR`).toUpperCase();
        const driver = await tx.driver.create({
          data: {
            userId: user.id,
            vehicleBrand: data.vehicleBrand ?? "Honda Beat",
            vehiclePlate: plate,
            vehicleColor: data.vehicleColor ?? "Hitam",
            ktpObjectKey: `kyc/drivers/${plate.replace(/\s+/g, "_")}/ktp.jpg`,
            selfieKtpObjectKey: `kyc/drivers/${plate.replace(/\s+/g, "_")}/selfie.jpg`,
            simCObjectKey: `kyc/drivers/${plate.replace(/\s+/g, "_")}/simc.jpg`,
            stnkObjectKey: `kyc/drivers/${plate.replace(/\s+/g, "_")}/stnk.jpg`,
            vehiclePhotoObjectKey: `kyc/drivers/${plate.replace(/\s+/g, "_")}/vehicle.jpg`,
            bankCode: "BRI",
            bankAccountNumber: "0000000000",
            bankAccountName: data.fullName,
            verificationStatus: "PENDING_VERIFICATION",
            lastLat: -7.714,
            lastLng: 110.008
          }
        });
        await tx.wallet.create({
          data: { ownerType: "DRIVER", driverId: driver.id }
        });
      }
      return user;
    });
    const session = await buildAuthResponse(createdUser.id);
    return reply.status(201).send({ success: true, data: session });
  });
  app.post("/v1/auth/login-email", async (request, reply) => {
    const parsed = LoginEmailSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Email dan kata sandi wajib diisi dengan benar." }
      });
    }
    const emailLower = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailLower } });
    if (!user || user.status !== "ACTIVE" || !user.passwordHash) {
      return reply.status(401).send({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi tidak cocok." }
      });
    }
    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi tidak cocok." }
      });
    }
    const session = await buildAuthResponse(user.id);
    return { success: true, data: session };
  });
  app.post("/v1/auth/google", async (request, reply) => {
    const parsed = GoogleAuthSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Payload Google Sign-In tidak valid." }
      });
    }
    let googleProfile = null;
    if (parsed.data.idToken) {
      googleProfile = await verifyGoogleIdToken(parsed.data.idToken);
      if (!googleProfile) {
        return reply.status(401).send({
          success: false,
          error: { code: "INVALID_GOOGLE_TOKEN", message: "Token Google Sign-In tidak valid atau kadaluarsa." }
        });
      }
    } else if (!process.env.GOOGLE_CLIENT_ID && parsed.data.email) {
      googleProfile = {
        email: parsed.data.email.toLowerCase(),
        fullName: parsed.data.fullName ?? parsed.data.email.split("@")[0] ?? "Pengguna Puro"
      };
    } else {
      return reply.status(400).send({
        success: false,
        error: { code: "GOOGLE_TOKEN_REQUIRED", message: "Google idToken wajib dikirimkan." }
      });
    }
    let user = await prisma.user.findUnique({ where: { email: googleProfile.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: googleProfile.email,
          googleId: googleProfile.googleId ?? null,
          fullName: googleProfile.fullName,
          avatarUrl: googleProfile.avatarUrl ?? null,
          roles: ["BUYER"],
          status: "ACTIVE"
        }
      });
    }
    const session = await buildAuthResponse(user.id);
    return { success: true, data: session };
  });
  app.get("/v1/auth/me", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      include: { merchantProfile: true, driverProfile: true }
    });
    if (!user || user.status !== "ACTIVE") {
      return reply.status(401).send({ success: false, error: { code: "UNAUTHORIZED", message: "Akun tidak aktif." } });
    }
    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        phoneVerified: Boolean(user.phoneVerifiedAt),
        roles: user.roles,
        isReviewerDemo: user.isReviewerDemo,
        merchantId: user.merchantProfile?.id ?? null,
        driverId: user.driverProfile?.id ?? null
      }
    };
  });
  app.post("/v1/auth/wa-verify/request", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const challenge = createReverseWaChallenge(
      auth.sub,
      process.env.META_WA_OFFICIAL_NUMBER ?? "6281234567890"
    );
    await prisma.whatsappVerification.create({
      data: {
        userId: auth.sub,
        code: challenge.code,
        expiresAt: new Date(Date.now() + 10 * 6e4)
      }
    });
    return { success: true, data: challenge };
  });
  app.get("/v1/auth/wa-verify/status", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const user = await prisma.user.findUnique({ where: { id: auth.sub } });
    return {
      success: true,
      data: { phoneVerified: Boolean(user?.phoneVerifiedAt), phone: user?.phone ?? null }
    };
  });
  app.post("/v1/webhooks/meta-whatsapp", async (request) => {
    const payload = request.body ?? {};
    const code = payload.text ? extractVerificationCodeFromWaText(payload.text) : null;
    if (code) {
      const challenge = await prisma.whatsappVerification.findUnique({ where: { code } });
      if (challenge && !challenge.verifiedAt && challenge.expiresAt > /* @__PURE__ */ new Date()) {
        await prisma.$transaction([
          prisma.whatsappVerification.update({
            where: { id: challenge.id },
            data: { verifiedAt: /* @__PURE__ */ new Date(), targetPhone: payload.from ?? null }
          }),
          prisma.user.update({
            where: { id: challenge.userId },
            data: {
              phoneVerifiedAt: /* @__PURE__ */ new Date(),
              ...payload.from ? { phone: payload.from } : {}
            }
          })
        ]);
      }
    }
    return {
      success: true,
      data: { verified: Boolean(code), matchedCode: code, senderPhone: payload.from ?? null }
    };
  });
  app.delete("/v1/users/me", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    await prisma.user.update({
      where: { id: auth.sub },
      data: {
        fullName: "Akun Dihapus",
        email: `deleted-${auth.sub}@anonymized.puro.id`,
        phone: null,
        passwordHash: null,
        googleId: null,
        status: "DELETED",
        deletedAt: /* @__PURE__ */ new Date()
      }
    });
    return {
      success: true,
      data: {
        deleted: true,
        message: "Data pribadi telah dianonimkan; catatan akuntansi anonim disimpan untuk audit."
      }
    };
  });
  app.post("/v1/pricing/quote", async (request, reply) => {
    const parsed = PricingQuoteSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    const config = await getSystemConfig();
    const distanceMeters = parsed.data.fulfillmentType === "SELF_PICKUP" ? 0 : await estimateRouteDistanceMeters(parsed.data.pickup, parsed.data.dropoff);
    const breakdown = calculateOrderBreakdown({
      serviceType: parsed.data.serviceType,
      fulfillmentType: parsed.data.fulfillmentType,
      itemsSubtotalRp: parsed.data.itemsSubtotalRp,
      distanceMeters,
      config
    });
    const auth = getAuthFromRequest(request);
    const buyer = auth ? await prisma.user.findUnique({ where: { id: auth.sub } }) : null;
    const codCheck = canUseCod({
      fulfillmentType: parsed.data.fulfillmentType,
      grandTotalRp: breakdown.grandTotalRp,
      phoneVerified: buyer ? Boolean(buyer.phoneVerifiedAt) : true,
      codBlocked: Boolean(buyer?.codBlocked),
      config
    });
    return {
      success: true,
      data: {
        distanceMeters,
        breakdown,
        codEligible: codCheck.allowed,
        codReason: codCheck.reason ?? null
      }
    };
  });
  app.get("/v1/home", async () => {
    const [zones, promos, merchants] = await Promise.all([
      prisma.geofenceZone.findMany({ where: { isActive: true }, orderBy: { wave: "asc" } }),
      prisma.promoBanner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.merchant.findMany({
        where: { verificationStatus: "APPROVED" },
        include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
        orderBy: [{ isOpen: "desc" }, { ratingAvg: "desc" }]
      })
    ]);
    return {
      success: true,
      data: {
        activeZones: zones.map((z4) => z4.name),
        promos: promos.map((p) => ({
          id: p.id,
          code: p.title.split(" ")[0] ?? "PROMO",
          title: p.title,
          active: p.isActive
        })),
        merchants: merchants.map((m) => ({
          id: m.id,
          name: m.name,
          owner: m.user.fullName,
          service: mapServiceByCategory(m.category),
          category: mapCategoryLabel(m.category),
          tagline: m.description ?? "UMKM Lokal Purworejo",
          address: m.address,
          district: m.zone?.name ?? "Purworejo",
          lat: m.lat,
          lng: m.lng,
          rating: m.ratingAvg,
          reviewCount: m.ratingCount,
          isOpen: m.isOpen,
          selfPickup: m.supportsSelfPickup,
          openHours: "08:00 - 21:00"
        }))
      }
    };
  });
  app.get("/v1/merchants", async (request) => {
    const q = request.query;
    const merchants = await prisma.merchant.findMany({
      where: {
        verificationStatus: "APPROVED",
        ...q.selfPickupOnly === "true" ? { supportsSelfPickup: true } : {},
        ...q.search ? {
          OR: [
            { name: { contains: q.search, mode: "insensitive" } },
            { description: { contains: q.search, mode: "insensitive" } }
          ]
        } : {}
      },
      include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
      orderBy: [{ isOpen: "desc" }, { ratingAvg: "desc" }]
    });
    const mapped = merchants.map((m) => ({
      id: m.id,
      name: m.name,
      owner: m.user.fullName,
      service: mapServiceByCategory(m.category),
      category: mapCategoryLabel(m.category),
      tagline: m.description ?? "UMKM Lokal Purworejo",
      address: m.address,
      district: m.zone?.name ?? "Purworejo",
      lat: m.lat,
      lng: m.lng,
      rating: m.ratingAvg,
      reviewCount: m.ratingCount,
      isOpen: m.isOpen,
      selfPickup: m.supportsSelfPickup,
      openHours: "08:00 - 21:00"
    })).filter((m) => !q.category || q.category === "Semua" || m.category === q.category);
    return { success: true, data: mapped };
  });
  app.get("/v1/merchants/:id", async (request, reply) => {
    const { id } = request.params;
    const merchant = await prisma.merchant.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true } },
        zone: { select: { name: true } },
        products: { where: { deletedAt: null }, orderBy: { sortOrder: "asc" } }
      }
    });
    if (!merchant) {
      return reply.status(404).send({
        success: false,
        error: { code: "NOT_FOUND", message: "Toko UMKM tidak ditemukan." }
      });
    }
    return {
      success: true,
      data: {
        merchant: {
          id: merchant.id,
          name: merchant.name,
          owner: merchant.user.fullName,
          service: mapServiceByCategory(merchant.category),
          category: mapCategoryLabel(merchant.category),
          tagline: merchant.description ?? "UMKM Lokal Purworejo",
          address: merchant.address,
          district: merchant.zone?.name ?? "Purworejo",
          lat: merchant.lat,
          lng: merchant.lng,
          rating: merchant.ratingAvg,
          reviewCount: merchant.ratingCount,
          isOpen: merchant.isOpen,
          selfPickup: merchant.supportsSelfPickup,
          openHours: "08:00 - 21:00"
        },
        products: merchant.products.map((p) => ({
          id: p.id,
          merchantId: p.merchantId,
          name: p.name,
          category: p.categoryName,
          description: p.description ?? "",
          priceRp: p.priceRp,
          available: p.isAvailable,
          soldToday: 0,
          imageUrl: p.imageUrl
        }))
      }
    };
  });
  app.get("/v1/orders", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const isAdmin = auth.roles.includes("ADMIN") || auth.roles.includes("SUPER_ADMIN");
    const orders = await prisma.order.findMany({
      where: isAdmin ? void 0 : { buyerId: auth.sub },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return { success: true, data: orders.map(toOrderDto) };
  });
  app.get("/v1/orders/:id", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    if (!order) {
      return reply.status(404).send({
        success: false,
        error: { code: "NOT_FOUND", message: "Order tidak ditemukan." }
      });
    }
    return { success: true, data: toOrderDto(order) };
  });
  app.post("/v1/orders", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const idemKey = request.headers["idempotency-key"];
    if (idemKey && orderIdempotency.has(idemKey)) {
      return reply.status(200).send({ success: true, data: orderIdempotency.get(idemKey) });
    }
    const parsed = CreateOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    const data = parsed.data;
    const [buyer, config] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: auth.sub } }),
      getSystemConfig()
    ]);
    const merchant = data.serviceType === "PURO_KIRIM" ? null : data.merchantId ? await prisma.merchant.findUnique({ where: { id: data.merchantId } }) : await prisma.merchant.findFirst({ where: { verificationStatus: "APPROVED", isOpen: true } });
    if (data.serviceType !== "PURO_KIRIM" && !merchant) {
      return reply.status(404).send({
        success: false,
        error: { code: "MERCHANT_NOT_FOUND", message: "Toko UMKM tidak ditemukan atau belum aktif." }
      });
    }
    if (data.fulfillmentType === "DELIVERY" && data.dropoff) {
      const zoneHit = await prisma.$queryRaw`
        SELECT code, "isActive"
        FROM "GeofenceZone"
        WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint(${data.dropoff.lng}, ${data.dropoff.lat}), 4326))
        LIMIT 1
      `;
      if (zoneHit[0] && !zoneHit[0].isActive) {
        return reply.status(400).send({
          success: false,
          error: {
            code: "OUTSIDE_ACTIVE_ZONE",
            message: "Alamat antar berada di kecamatan Purworejo yang belum aktif untuk pengiriman."
          }
        });
      }
    }
    let itemsSubtotalRp = 0;
    const orderItemsToCreate = [];
    if (data.items && data.items.length > 0) {
      const products = await prisma.product.findMany({
        where: { id: { in: data.items.map((i) => i.productId) } }
      });
      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const item of data.items) {
        const prod = productMap.get(item.productId);
        if (!prod) continue;
        const sub = prod.priceRp * item.quantity;
        itemsSubtotalRp += sub;
        orderItemsToCreate.push({
          productId: prod.id,
          productNameSnapshot: prod.name,
          unitPriceRp: prod.priceRp,
          quantity: item.quantity,
          subtotalRp: sub,
          notes: item.notes
        });
      }
    }
    const pickupLat = data.pickup?.lat ?? merchant?.lat ?? -7.7139;
    const pickupLng = data.pickup?.lng ?? merchant?.lng ?? 110.0086;
    const dropoffLat = data.dropoff?.lat ?? -7.716;
    const dropoffLng = data.dropoff?.lng ?? 110.011;
    const distanceMeters = data.fulfillmentType === "SELF_PICKUP" ? 0 : await estimateRouteDistanceMeters(
      { lat: pickupLat, lng: pickupLng },
      { lat: dropoffLat, lng: dropoffLng }
    );
    const breakdown = calculateOrderBreakdown({
      serviceType: data.serviceType,
      fulfillmentType: data.fulfillmentType,
      itemsSubtotalRp,
      distanceMeters,
      config
    });
    if (data.paymentMethod === "COD") {
      const codCheck = canUseCod({
        fulfillmentType: data.fulfillmentType,
        grandTotalRp: breakdown.grandTotalRp,
        phoneVerified: Boolean(buyer.phoneVerifiedAt) || buyer.isReviewerDemo,
        codBlocked: buyer.codBlocked,
        config
      });
      if (!codCheck.allowed) {
        return reply.status(400).send({
          success: false,
          error: { code: "COD_NOT_ALLOWED", message: codCheck.reason }
        });
      }
    }
    const orderCode = `PURO-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const initialStatus = data.paymentMethod === "COD" ? data.serviceType === "PURO_KIRIM" ? "SEARCHING_DRIVER" : "WAITING_MERCHANT" : "PENDING_PAYMENT";
    let snapToken = null;
    let snapRedirectUrl = null;
    if (data.paymentMethod !== "COD") {
      const snap = await createMidtransSnapTransaction({
        orderCode,
        grossAmountRp: breakdown.grandTotalRp,
        customerName: buyer.fullName,
        customerEmail: buyer.email,
        customerPhone: buyer.phone
      });
      snapToken = snap.snapToken;
      snapRedirectUrl = snap.redirectUrl;
    }
    const created = await prisma.order.create({
      data: {
        orderCode,
        serviceType: data.serviceType,
        fulfillmentType: data.fulfillmentType,
        status: initialStatus,
        buyerId: buyer.id,
        merchantId: merchant?.id ?? null,
        pickupContactName: data.pickupContactName ?? merchant?.name ?? buyer.fullName,
        pickupContactPhone: data.pickupContactPhone ?? merchant?.phone ?? buyer.phone ?? "6281200000000",
        pickupAddress: data.pickupAddress ?? merchant?.address ?? "Purworejo Kota",
        pickupLat,
        pickupLng,
        dropoffContactName: data.fulfillmentType === "SELF_PICKUP" ? null : data.dropoffContactName ?? buyer.fullName,
        dropoffContactPhone: data.fulfillmentType === "SELF_PICKUP" ? null : data.dropoffContactPhone ?? buyer.phone ?? "6281200000000",
        dropoffAddress: data.fulfillmentType === "SELF_PICKUP" ? null : data.dropoffAddress ?? "Jl. Ahmad Yani No. 14, Sindurjan, Purworejo",
        dropoffLat: data.fulfillmentType === "SELF_PICKUP" ? null : dropoffLat,
        dropoffLng: data.fulfillmentType === "SELF_PICKUP" ? null : dropoffLng,
        distanceMeters,
        packageDescription: data.packageDescription ?? null,
        packageWeightKg: data.packageWeightKg ?? null,
        itemsSubtotalRp: breakdown.itemsSubtotalRp,
        deliveryFeeRp: breakdown.deliveryFeeRp,
        buyerPlatformFeeRp: breakdown.buyerPlatformFeeRp,
        discountRp: breakdown.discountRp,
        grandTotalRp: breakdown.grandTotalRp,
        merchantCommissionBps: config.merchantCommissionBps,
        driverCommissionBps: config.driverCommissionBps,
        merchantNetEarningRp: breakdown.merchantNetEarningRp,
        driverNetEarningRp: breakdown.driverNetEarningRp,
        platformNetRevenueRp: breakdown.platformNetRevenueRp,
        paymentMethod: data.paymentMethod,
        paymentStatus: "PENDING",
        items: orderItemsToCreate.length > 0 ? { create: orderItemsToCreate } : void 0,
        payment: data.paymentMethod !== "COD" ? {
          create: {
            midtransOrderId: orderCode,
            snapToken,
            snapRedirectUrl,
            paymentType: data.paymentMethod.toLowerCase(),
            grossAmountRp: breakdown.grandTotalRp,
            status: "PENDING"
          }
        } : void 0
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(created);
    if (idemKey) orderIdempotency.set(idemKey, dto);
    emitOrderChange(dto);
    return reply.status(201).send({ success: true, data: dto });
  });
  app.post("/v1/orders/:id/sandbox-pay", async (request, reply) => {
    if (isMidtransProduction()) {
      return reply.status(403).send({
        success: false,
        error: { code: "FORBIDDEN_IN_PRODUCTION", message: "Simulasi bayar nonaktif di Midtrans Production." }
      });
    }
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] }
    });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND", message: "Order tidak ditemukan." } });
    }
    const gross = `${order.grandTotalRp}.00`;
    const serverKey = getMidtransServerKey();
    const signature_key = signMidtransWebhookPayload({
      orderId: order.orderCode,
      statusCode: "200",
      grossAmount: gross,
      serverKey
    });
    const res = await app.inject({
      method: "POST",
      url: "/v1/webhooks/midtrans",
      payload: {
        order_id: order.orderCode,
        status_code: "200",
        gross_amount: gross,
        signature_key,
        transaction_status: "settlement",
        payment_type: "qris"
      }
    });
    return reply.status(res.statusCode).send(res.json());
  });
  app.post("/v1/orders/:id/cancel", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    }
    try {
      assertOrderTransition(order.status, "CANCELLED", "BUYER");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({
          success: false,
          error: { code: err.code, message: err.message }
        });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelReason: "Dibatalkan pembeli",
        cancelledBy: "BUYER",
        cancelledAt: /* @__PURE__ */ new Date()
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.get("/v1/orders/:id/chat", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const messages = await prisma.chatMessage.findMany({
      where: { orderId: id },
      include: { sender: { select: { fullName: true, roles: true } } },
      orderBy: { createdAt: "asc" }
    });
    return {
      success: true,
      data: messages.map((m) => ({
        id: m.id,
        orderId: m.orderId,
        senderRole: m.sender.roles[0] ?? "BUYER",
        senderName: m.sender.fullName,
        body: m.body,
        imageUrl: m.imageUrl,
        createdAt: m.createdAt.toISOString()
      }))
    };
  });
  app.post("/v1/orders/:id/chat", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const created = await prisma.chatMessage.create({
      data: {
        orderId: id,
        senderId: auth.sub,
        channel: body.channel ?? "BUYER_DRIVER",
        body: body.body ?? "",
        imageUrl: body.imageUrl
      },
      include: { sender: { select: { fullName: true, roles: true } } }
    });
    const dto = {
      id: created.id,
      orderId: created.orderId,
      senderRole: created.sender.roles[0] ?? "BUYER",
      senderName: created.sender.fullName,
      body: created.body,
      imageUrl: created.imageUrl,
      createdAt: created.createdAt.toISOString()
    };
    io.to(`order:${id}`).emit("chat:message", dto);
    return { success: true, data: dto };
  });
  app.post("/v1/webhooks/midtrans", async (request, reply) => {
    const payload = request.body;
    const serverKey = getMidtransServerKey();
    if (!verifyMidtransSignature(payload, serverKey)) {
      return reply.status(403).send({
        success: false,
        error: { code: "INVALID_SIGNATURE", message: "Signature SHA-512 Midtrans tidak valid." }
      });
    }
    const mapped = mapMidtransStatusToPaymentStatus(
      payload.transaction_status,
      payload.fraud_status
    );
    const order = await prisma.order.findFirst({
      where: { OR: [{ id: payload.order_id }, { orderCode: payload.order_id }] },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    if (order && mapped === "PAID" && order.paymentStatus !== "PAID") {
      const nextStatus = order.status === "PENDING_PAYMENT" ? order.serviceType === "PURO_KIRIM" ? "SEARCHING_DRIVER" : "WAITING_MERCHANT" : order.status;
      if (order.status === "PENDING_PAYMENT") {
        assertOrderTransition(order.status, nextStatus, "ADMIN");
      }
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          paidAt: /* @__PURE__ */ new Date(),
          status: nextStatus,
          payment: order.payment ? {
            update: {
              status: "PAID",
              paidAt: /* @__PURE__ */ new Date(),
              midtransTransactionId: payload.transaction_id ?? void 0,
              paymentType: payload.payment_type ?? void 0,
              rawWebhookPayloadJson: payload
            }
          } : void 0
        },
        include: {
          buyer: { select: { fullName: true } },
          merchant: { select: { id: true, name: true } },
          driver: { select: { id: true, user: { select: { fullName: true } } } },
          items: true,
          payment: true
        }
      });
      emitOrderChange(toOrderDto(updated));
      return {
        success: true,
        data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: updated.status }
      };
    }
    return {
      success: true,
      data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: order?.status ?? null }
    };
  });
  const resolveMerchant = async (authSub, merchantId) => {
    if (merchantId) {
      return prisma.merchant.findUnique({
        where: { id: merchantId },
        include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } }
      });
    }
    return prisma.merchant.findUnique({
      where: { userId: authSub },
      include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } }
    });
  };
  app.get("/v1/merchant/profile", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth.sub, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND", message: "Profil UMKM tidak ditemukan." } });
    return {
      success: true,
      data: {
        id: merchant.id,
        name: merchant.name,
        owner: merchant.user.fullName,
        service: mapServiceByCategory(merchant.category),
        category: mapCategoryLabel(merchant.category),
        tagline: merchant.description ?? "",
        address: merchant.address,
        district: merchant.zone?.name ?? "Purworejo",
        lat: merchant.lat,
        lng: merchant.lng,
        rating: merchant.ratingAvg,
        reviewCount: merchant.ratingCount,
        isOpen: merchant.isOpen,
        selfPickup: merchant.supportsSelfPickup,
        openHours: "08:00 - 21:00",
        verificationStatus: merchant.verificationStatus,
        bankCode: merchant.bankCode,
        bankAccountNumber: merchant.bankAccountNumber,
        bankAccountName: merchant.bankAccountName
      }
    };
  });
  app.patch("/v1/merchant/profile", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const body = request.body ?? {};
    const merchant = await resolveMerchant(auth.sub, body.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const updated = await prisma.merchant.update({
      where: { id: merchant.id },
      data: { ...typeof body.isOpen === "boolean" ? { isOpen: body.isOpen } : {} }
    });
    return { success: true, data: { id: updated.id, isOpen: updated.isOpen } };
  });
  app.get("/v1/merchant/products", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth.sub, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const products = await prisma.product.findMany({
      where: { merchantId: merchant.id, deletedAt: null },
      orderBy: { createdAt: "desc" }
    });
    return {
      success: true,
      data: products.map((p) => ({
        id: p.id,
        merchantId: p.merchantId,
        name: p.name,
        category: p.categoryName,
        description: p.description ?? "",
        priceRp: p.priceRp,
        available: p.isAvailable,
        soldToday: 0,
        imageUrl: p.imageUrl
      }))
    };
  });
  app.post("/v1/merchant/products", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const raw = request.body ?? {};
    const parsed = CreateProductSchema.safeParse({
      name: raw.name,
      categoryName: raw.categoryName ?? raw.category ?? "Makanan Berat",
      description: raw.description,
      priceRp: Math.round(Number(raw.priceRp))
    });
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
    }
    const merchant = await resolveMerchant(auth.sub, raw.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const product = await prisma.product.create({
      data: {
        merchantId: merchant.id,
        name: parsed.data.name,
        categoryName: parsed.data.categoryName,
        description: parsed.data.description,
        priceRp: parsed.data.priceRp,
        isAvailable: true
      }
    });
    return reply.status(201).send({
      success: true,
      data: {
        id: product.id,
        merchantId: product.merchantId,
        name: product.name,
        category: product.categoryName,
        description: product.description ?? "",
        priceRp: product.priceRp,
        available: product.isAvailable,
        soldToday: 0
      }
    });
  });
  app.patch("/v1/merchant/products/:id", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const raw = request.body ?? {};
    const parsed = UpdateProductSchema.safeParse({
      name: raw.name,
      priceRp: raw.priceRp !== void 0 ? Math.round(raw.priceRp) : void 0,
      isAvailable: raw.isAvailable ?? raw.available
    });
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: "VALIDATION_ERROR" } });
    }
    const updated = await prisma.product.update({
      where: { id },
      data: parsed.data
    });
    return {
      success: true,
      data: {
        id: updated.id,
        merchantId: updated.merchantId,
        name: updated.name,
        category: updated.categoryName,
        description: updated.description ?? "",
        priceRp: updated.priceRp,
        available: updated.isAvailable,
        soldToday: 0
      }
    };
  });
  app.get("/v1/merchant/orders", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth.sub, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const orders = await prisma.order.findMany({
      where: { merchantId: merchant.id },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return { success: true, data: orders.map(toOrderDto) };
  });
  app.post("/v1/merchant/orders/:id/accept", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, "MERCHANT_PREPARING", "MERCHANT");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: "MERCHANT_PREPARING", merchantAcceptedAt: /* @__PURE__ */ new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/merchant/orders/:id/reject", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, "CANCELLED", "MERCHANT");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelReason: body.reason ?? "Ditolak UMKM",
        cancelledBy: "MERCHANT",
        cancelledAt: /* @__PURE__ */ new Date()
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/merchant/orders/:id/ready", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, "READY_FOR_PICKUP", "MERCHANT");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const pin = order.fulfillmentType === "SELF_PICKUP" ? order.selfPickupPin ?? String(Math.floor(1e3 + Math.random() * 8999)) : null;
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: order.fulfillmentType === "DELIVERY" ? "SEARCHING_DRIVER" : "READY_FOR_PICKUP",
        selfPickupPin: pin,
        readyForPickupAt: /* @__PURE__ */ new Date()
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/merchant/orders/:id/verify-pickup", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: { merchant: { include: { wallet: true } } }
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (order.selfPickupPin && body.pin !== order.selfPickupPin) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_PIN", message: "PIN 4-digit pengambilan tidak cocok." }
      });
    }
    try {
      assertOrderTransition(order.status, "COMPLETED", "MERCHANT");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const config = await getSystemConfig();
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: "COMPLETED", completedAt: /* @__PURE__ */ new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    if (order.merchant?.wallet) {
      await ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: order.merchant.wallet.id,
        merchantNetEarningRp: order.merchantNetEarningRp,
        driverNetEarningRp: 0,
        instantRelease: config.settlementReleaseMode === "INSTANT_RELEASE"
      });
    }
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.get("/v1/merchant/wallet", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth.sub, q.merchantId);
    if (!merchant?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const entries = await prisma.walletTransaction.findMany({
      where: { walletId: merchant.wallet.id },
      orderBy: { createdAt: "desc" },
      take: 40
    });
    return {
      success: true,
      data: {
        wallet: {
          id: merchant.wallet.id,
          ownerType: merchant.wallet.ownerType,
          pendingBalanceRp: merchant.wallet.pendingBalanceRp,
          availableBalanceRp: merchant.wallet.availableBalanceRp,
          depositBalanceRp: merchant.wallet.depositBalanceRp
        },
        entries: entries.map((e) => ({
          id: e.id,
          bucket: e.bucket,
          direction: e.direction,
          entryType: e.entryType,
          amountRp: e.amountRp,
          balanceAfterRp: e.balanceAfterRp,
          description: e.description,
          createdAt: e.createdAt.toISOString()
        }))
      }
    };
  });
  app.post("/v1/merchant/wallet/withdraw", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
    }
    const body = request.body;
    const merchant = await resolveMerchant(auth.sub, body.merchantId);
    if (!merchant?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const config = await getSystemConfig();
    const reqId = request.headers["idempotency-key"] ?? randomUUID();
    const withdrawCode = `WD-M-${Date.now().toString().slice(-6)}`;
    try {
      const payout = await ledger.requestWithdraw({
        withdrawRequestId: reqId,
        withdrawCode,
        walletId: merchant.wallet.id,
        amountRp: parsed.data.amountRp,
        minWithdrawRp: config.minWithdrawAmountRp,
        bankCode: merchant.bankCode,
        bankAccountNumber: merchant.bankAccountNumber,
        bankAccountName: merchant.bankAccountName
      });
      const wdRow = await prisma.withdrawRequest.upsert({
        where: { id: reqId },
        update: {},
        create: {
          id: reqId,
          withdrawCode,
          walletId: merchant.wallet.id,
          amountRp: parsed.data.amountRp,
          bankCode: merchant.bankCode,
          bankAccountNumber: merchant.bankAccountNumber,
          bankAccountName: merchant.bankAccountName,
          status: "REQUESTED",
          payoutAdapter: payout.adapter
        }
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: merchant.wallet.id } });
      return reply.status(201).send({
        success: true,
        data: { withdraw: wdRow, payout, wallet: updatedWallet }
      });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: "WITHDRAW_REJECTED", message: err.message }
      });
    }
  });
  const resolveDriver = async (authSub, driverId) => {
    if (driverId) {
      return prisma.driver.findUnique({
        where: { id: driverId },
        include: { wallet: true, user: { select: { fullName: true, phone: true } } }
      });
    }
    return prisma.driver.findUnique({
      where: { userId: authSub },
      include: { wallet: true, user: { select: { fullName: true, phone: true } } }
    });
  };
  app.get("/v1/driver/profile", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth.sub, q.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    return {
      success: true,
      data: {
        id: driver.id,
        name: driver.user.fullName,
        plate: driver.vehiclePlate,
        vehicle: `${driver.vehicleBrand} (${driver.vehicleColor})`,
        phone: driver.user.phone ?? "",
        district: "Purworejo",
        lat: driver.lastLat ?? -7.714,
        lng: driver.lastLng ?? 110.008,
        isOnline: driver.isOnline,
        isBusy: driver.isBusy,
        rating: driver.ratingAvg,
        tripsToday: driver.totalCompletedOrder,
        verificationStatus: driver.verificationStatus,
        bankCode: driver.bankCode,
        bankAccountNumber: driver.bankAccountNumber,
        bankAccountName: driver.bankAccountName
      }
    };
  });
  app.patch("/v1/driver/availability", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const body = request.body ?? {};
    const driver = await resolveDriver(auth.sub, body.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: { isOnline: Boolean(body.isOnline) }
    });
    if (!updated.isOnline) {
      await geo.removeDriver(updated.id);
    }
    return { success: true, data: { id: updated.id, isOnline: updated.isOnline } };
  });
  app.get("/v1/driver/orders", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth.sub, q.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const include = {
      buyer: { select: { fullName: true } },
      merchant: { select: { id: true, name: true } },
      driver: { select: { id: true, user: { select: { fullName: true } } } },
      items: true,
      payment: true
    };
    const [activeOrders, availableOrders, completedOrders] = await Promise.all([
      prisma.order.findMany({
        where: { driverId: driver.id, status: { in: ["DRIVER_ASSIGNED", "DRIVER_AT_PICKUP", "ON_DELIVERY"] } },
        include,
        orderBy: { updatedAt: "desc" }
      }),
      prisma.order.findMany({
        where: { status: { in: ["SEARCHING_DRIVER", "READY_FOR_PICKUP"] }, fulfillmentType: "DELIVERY", driverId: null },
        include,
        orderBy: { createdAt: "desc" },
        take: 10
      }),
      prisma.order.findMany({
        where: { driverId: driver.id, status: "COMPLETED" },
        include,
        orderBy: { completedAt: "desc" },
        take: 25
      })
    ]);
    return {
      success: true,
      data: {
        activeOrders: activeOrders.map(toOrderDto),
        availableOrders: availableOrders.map(toOrderDto),
        completedOrders: completedOrders.map(toOrderDto)
      }
    };
  });
  app.post("/v1/driver/orders/:id/accept", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const driver = await resolveDriver(auth.sub);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, "DRIVER_ASSIGNED", "DRIVER");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { driverId: driver.id, status: "DRIVER_ASSIGNED", driverAssignedAt: /* @__PURE__ */ new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    await prisma.driver.update({ where: { id: driver.id }, data: { isBusy: true } });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/driver/orders/:id/status", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, body.status, "DRIVER");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: body.status,
        ...body.status === "ON_DELIVERY" ? { pickedUpAt: /* @__PURE__ */ new Date() } : {}
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/driver/orders/:id/complete", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: { merchant: { include: { wallet: true } } }
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const driver = await resolveDriver(auth.sub, body.driverId ?? order.driverId ?? void 0);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    try {
      assertOrderTransition(order.status, "COMPLETED", "DRIVER");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const config = await getSystemConfig();
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "COMPLETED",
        deliveryProofPhotoUrl: body.deliveryProofPhotoUrl ?? "https://media.puro.id/proof.jpg",
        completedAt: /* @__PURE__ */ new Date()
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    await prisma.driver.update({
      where: { id: driver.id },
      data: { isBusy: false, totalCompletedOrder: { increment: 1 } }
    });
    if (order.paymentMethod === "COD") {
      const driverCommissionRp = Math.max(0, order.deliveryFeeRp - order.driverNetEarningRp);
      await ledger.deductCodCommissionFromDeposit({
        orderId: order.id,
        driverWalletId: driver.wallet.id,
        platformDeductionRp: driverCommissionRp + order.buyerPlatformFeeRp
      });
    } else {
      await ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: order.merchant?.wallet?.id,
        merchantNetEarningRp: order.merchantNetEarningRp,
        driverWalletId: driver.wallet.id,
        driverNetEarningRp: order.driverNetEarningRp,
        instantRelease: config.settlementReleaseMode === "INSTANT_RELEASE"
      });
    }
    const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: { order: dto, driverWallet: updatedWallet } };
  });
  app.get("/v1/driver/wallet", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth.sub, q.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const entries = await prisma.walletTransaction.findMany({
      where: { walletId: driver.wallet.id },
      orderBy: { createdAt: "desc" },
      take: 40
    });
    return {
      success: true,
      data: {
        wallet: {
          id: driver.wallet.id,
          ownerType: driver.wallet.ownerType,
          pendingBalanceRp: driver.wallet.pendingBalanceRp,
          availableBalanceRp: driver.wallet.availableBalanceRp,
          depositBalanceRp: driver.wallet.depositBalanceRp
        },
        entries: entries.map((e) => ({
          id: e.id,
          bucket: e.bucket,
          direction: e.direction,
          entryType: e.entryType,
          amountRp: e.amountRp,
          balanceAfterRp: e.balanceAfterRp,
          description: e.description,
          createdAt: e.createdAt.toISOString()
        }))
      }
    };
  });
  app.post("/v1/driver/wallet/withdraw", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
    }
    const body = request.body;
    const driver = await resolveDriver(auth.sub, body.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const config = await getSystemConfig();
    const reqId = request.headers["idempotency-key"] ?? randomUUID();
    const withdrawCode = `WD-D-${Date.now().toString().slice(-6)}`;
    try {
      const payout = await ledger.requestWithdraw({
        withdrawRequestId: reqId,
        withdrawCode,
        walletId: driver.wallet.id,
        amountRp: parsed.data.amountRp,
        minWithdrawRp: config.minWithdrawAmountRp,
        bankCode: driver.bankCode,
        bankAccountNumber: driver.bankAccountNumber,
        bankAccountName: driver.bankAccountName
      });
      const wdRow = await prisma.withdrawRequest.upsert({
        where: { id: reqId },
        update: {},
        create: {
          id: reqId,
          withdrawCode,
          walletId: driver.wallet.id,
          amountRp: parsed.data.amountRp,
          bankCode: driver.bankCode,
          bankAccountNumber: driver.bankAccountNumber,
          bankAccountName: driver.bankAccountName,
          status: "REQUESTED",
          payoutAdapter: payout.adapter
        }
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
      return reply.status(201).send({ success: true, data: { withdraw: wdRow, payout, wallet: updatedWallet } });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: "WITHDRAW_REJECTED", message: err.message }
      });
    }
  });
  app.post("/v1/driver/wallet/topup-deposit", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const body = request.body ?? {};
    const amountRp = Math.round(body.amountRp ?? 0);
    if (amountRp < 1e4) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_AMOUNT", message: "Minimal top-up deposit COD Rp10.000." }
      });
    }
    const driver = await resolveDriver(auth.sub, body.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const topUpId = request.headers["idempotency-key"] ?? randomUUID();
    try {
      await ledger.topUpDriverDeposit({
        topUpId,
        driverWalletId: driver.wallet.id,
        amountRp,
        source: body.source ?? "QRIS"
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
      return { success: true, data: { wallet: updatedWallet } };
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: "TOPUP_FAILED", message: err.message }
      });
    }
  });
  app.get("/v1/support/tickets", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const isAdmin = auth.roles.includes("ADMIN") || auth.roles.includes("SUPER_ADMIN");
    const tickets = await prisma.supportTicket.findMany({
      where: isAdmin ? void 0 : { reporterId: auth.sub },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
        order: { select: { orderCode: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 40
    });
    return {
      success: true,
      data: tickets.map((t) => ({
        id: t.id,
        code: t.ticketCode,
        role: t.reporterRole,
        orderId: t.orderId,
        orderCode: t.order?.orderCode ?? null,
        category: t.category,
        priority: t.priority,
        subject: t.subject,
        status: t.status,
        messages: t.messages.map((m) => ({
          id: m.id,
          from: m.isAdmin ? "CS" : "USER",
          text: m.body,
          time: m.createdAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        })),
        createdAt: t.createdAt.toISOString()
      }))
    };
  });
  app.post("/v1/support/tickets", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = CreateSupportTicketSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() } });
    }
    const role = auth.roles[0] ?? "BUYER";
    const created = await prisma.supportTicket.create({
      data: {
        ticketCode: `CS-${Date.now().toString().slice(-6)}`,
        reporterId: auth.sub,
        reporterRole: role,
        orderId: parsed.data.orderId ?? null,
        category: parsed.data.category,
        priority: parsed.data.priority,
        subject: parsed.data.subject,
        description: parsed.data.description,
        evidencePhotoUrls: parsed.data.evidencePhotoUrls,
        messages: {
          create: { senderId: auth.sub, body: parsed.data.description, isAdmin: false }
        }
      },
      include: { messages: true }
    });
    const dto = {
      id: created.id,
      code: created.ticketCode,
      role: created.reporterRole,
      orderId: created.orderId,
      category: created.category,
      priority: created.priority,
      subject: created.subject,
      status: created.status,
      messages: created.messages.map((m) => ({ id: m.id, from: "USER", text: m.body, time: "Baru saja" })),
      createdAt: created.createdAt.toISOString()
    };
    io.to("admin:ops").emit("support:ticket:new", dto);
    return reply.status(201).send({ success: true, data: dto });
  });
  app.post("/v1/support/tickets/:id/messages", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const isAdmin = auth.roles.includes("ADMIN") || auth.roles.includes("SUPER_ADMIN");
    const created = await prisma.supportMessage.create({
      data: { ticketId: id, senderId: auth.sub, body: body.text ?? "", isAdmin }
    });
    const dto = { id: created.id, from: isAdmin ? "CS" : "USER", text: created.body, time: "Baru saja" };
    io.to(`ticket:${id}`).emit("support:message", dto);
    return { success: true, data: dto };
  });
  app.get("/v1/admin/dashboard", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const [
      orders,
      onlineDrivers,
      openMerchants,
      pendingMerchants,
      pendingDrivers,
      pendingWithdrawCount,
      openTicketsCount,
      walletAgg
    ] = await Promise.all([
      prisma.order.findMany({ select: { grandTotalRp: true, platformNetRevenueRp: true, status: true } }),
      prisma.driver.count({ where: { isOnline: true, verificationStatus: "APPROVED" } }),
      prisma.merchant.count({ where: { isOpen: true, verificationStatus: "APPROVED" } }),
      prisma.merchant.count({ where: { verificationStatus: "PENDING_VERIFICATION" } }),
      prisma.driver.count({ where: { verificationStatus: "PENDING_VERIFICATION" } }),
      prisma.withdrawRequest.count({ where: { status: "REQUESTED" } }),
      prisma.supportTicket.count({ where: { status: "OPEN" } }),
      prisma.wallet.aggregate({ _sum: { pendingBalanceRp: true, availableBalanceRp: true } })
    ]);
    return {
      success: true,
      data: {
        ordersToday: orders.length,
        gmvTodayRp: orders.reduce((s, o) => s + o.grandTotalRp, 0),
        platformRevenueRp: orders.reduce((s, o) => s + o.platformNetRevenueRp, 0),
        onlineDrivers,
        openMerchants,
        needsDispatchCount: orders.filter((o) => o.status === "NEEDS_ADMIN_DISPATCH" || o.status === "SEARCHING_DRIVER").length,
        pendingKycCount: pendingMerchants + pendingDrivers,
        pendingWithdrawCount,
        openTicketsCount,
        totalPendingRp: walletAgg._sum.pendingBalanceRp ?? 0,
        totalAvailableRp: walletAgg._sum.availableBalanceRp ?? 0
      }
    };
  });
  app.get("/v1/admin/orders/live", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const orders = await prisma.order.findMany({
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      },
      orderBy: { createdAt: "desc" },
      take: 60
    });
    return { success: true, data: orders.map(toOrderDto) };
  });
  app.get("/v1/admin/drivers", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const drivers = await prisma.driver.findMany({
      include: { user: { select: { fullName: true, phone: true } } },
      orderBy: { createdAt: "desc" }
    });
    return {
      success: true,
      data: drivers.map((d) => ({
        id: d.id,
        name: d.user.fullName,
        plate: d.vehiclePlate,
        vehicle: `${d.vehicleBrand} (${d.vehicleColor})`,
        phone: d.user.phone ?? "",
        district: "Purworejo",
        lat: d.lastLat ?? -7.714,
        lng: d.lastLng ?? 110.008,
        isOnline: d.isOnline,
        isBusy: d.isBusy,
        rating: d.ratingAvg,
        tripsToday: d.totalCompletedOrder,
        verificationStatus: d.verificationStatus
      }))
    };
  });
  app.get("/v1/admin/merchants", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const merchants = await prisma.merchant.findMany({
      include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
      orderBy: { createdAt: "desc" }
    });
    return {
      success: true,
      data: merchants.map((m) => ({
        id: m.id,
        name: m.name,
        owner: m.user.fullName,
        service: mapServiceByCategory(m.category),
        category: mapCategoryLabel(m.category),
        tagline: m.description ?? "",
        address: m.address,
        district: m.zone?.name ?? "Purworejo",
        lat: m.lat,
        lng: m.lng,
        rating: m.ratingAvg,
        reviewCount: m.ratingCount,
        isOpen: m.isOpen,
        selfPickup: m.supportsSelfPickup,
        openHours: "08:00 - 21:00",
        verificationStatus: m.verificationStatus
      }))
    };
  });
  app.post("/v1/admin/orders/:id/assign-driver", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const driver = body.driverId ? await prisma.driver.findUnique({ where: { id: body.driverId }, include: { user: true } }) : await prisma.driver.findFirst({ where: { verificationStatus: "APPROVED", isOnline: true }, include: { user: true } });
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NO_DRIVER_AVAILABLE", message: "Tidak ada driver online yang tersedia." } });
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { driverId: driver.id, status: "DRIVER_ASSIGNED", driverAssignedAt: /* @__PURE__ */ new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    await prisma.driver.update({ where: { id: driver.id }, data: { isBusy: true } });
    await recordAudit(auth.sub, "ASSIGN_DRIVER_MANUAL", order.orderCode, { driverId: driver.id });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.post("/v1/admin/orders/:id/force-cancel", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelReason: body.reason ?? "Force Cancel oleh Admin Ops",
        cancelledBy: "ADMIN",
        cancelledAt: /* @__PURE__ */ new Date()
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true
      }
    });
    await recordAudit(auth.sub, "FORCE_CANCEL_ORDER", order.orderCode, { reason: body.reason });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.get("/v1/admin/kyc", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const [merchants, drivers] = await Promise.all([
      prisma.merchant.findMany({
        include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
        orderBy: { createdAt: "desc" }
      }),
      prisma.driver.findMany({
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" }
      })
    ]);
    const rows = [
      ...merchants.map((m) => ({
        id: `merchant:${m.id}`,
        role: "UMKM",
        name: m.name,
        district: m.zone?.name ?? "Purworejo",
        docs: `KTP (${m.ktpObjectKey}), Foto Toko (${m.storefrontObjectKey})`,
        nik: "3306\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
        plateOrStore: m.name,
        bank: `${m.bankCode} ${m.bankAccountNumber}`,
        submittedAt: m.createdAt.toISOString(),
        status: m.verificationStatus === "APPROVED" ? "APPROVED" : m.verificationStatus === "REJECTED" ? "REJECTED" : "PENDING",
        rejectReason: m.rejectionReason
      })),
      ...drivers.map((d) => ({
        id: `driver:${d.id}`,
        role: "Driver",
        name: d.user.fullName,
        district: "Purworejo",
        docs: `KTP, Selfie, SIM C, STNK (${d.vehiclePlate})`,
        nik: "3306\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
        plateOrStore: `${d.vehiclePlate} \xB7 ${d.vehicleBrand}`,
        bank: `${d.bankCode} ${d.bankAccountNumber}`,
        submittedAt: d.createdAt.toISOString(),
        status: d.verificationStatus === "APPROVED" ? "APPROVED" : d.verificationStatus === "REJECTED" ? "REJECTED" : "PENDING",
        rejectReason: d.rejectionReason
      }))
    ];
    return { success: true, data: rows };
  });
  app.get("/v1/admin/kyc/presign", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    if (!q.key) {
      return reply.status(400).send({ success: false, error: { code: "MISSING_KEY" } });
    }
    const signed = await createPrivateKycPresignedUrl(q.key, 300);
    await recordAudit(auth.sub, "VIEW_KYC_DOCUMENT", q.key);
    return { success: true, data: signed };
  });
  app.post("/v1/admin/kyc/:id/verify", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const [kind, targetId] = id.includes(":") ? id.split(":") : ["merchant", id];
    if (kind === "driver" && targetId) {
      await prisma.driver.update({
        where: { id: targetId },
        data: {
          verificationStatus: body.decision,
          rejectionReason: body.decision === "REJECTED" ? body.reason ?? "Dokumen tidak lengkap" : null,
          verifiedAt: body.decision === "APPROVED" ? /* @__PURE__ */ new Date() : null,
          verifiedByAdminId: auth.sub
        }
      });
    } else if (targetId) {
      await prisma.merchant.update({
        where: { id: targetId },
        data: {
          verificationStatus: body.decision,
          rejectionReason: body.decision === "REJECTED" ? body.reason ?? "Dokumen tidak lengkap" : null,
          verifiedAt: body.decision === "APPROVED" ? /* @__PURE__ */ new Date() : null,
          verifiedByAdminId: auth.sub
        }
      });
    }
    await recordAudit(auth.sub, `KYC_${body.decision}`, id, { reason: body.reason });
    return { success: true, data: { id, status: body.decision } };
  });
  app.get("/v1/admin/geofence-zones", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const zones = await prisma.geofenceZone.findMany({
      select: { id: true, code: true, name: true, wave: true, isActive: true },
      orderBy: [{ wave: "asc" }, { name: "asc" }]
    });
    return {
      success: true,
      data: zones.map((z4) => ({
        id: z4.id,
        code: z4.code,
        name: z4.name,
        wave: z4.wave,
        active: z4.isActive
      }))
    };
  });
  app.patch("/v1/admin/geofence-zones/:code", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { code } = request.params;
    const body = request.body ?? {};
    const updated = await prisma.geofenceZone.update({
      where: { code },
      data: { isActive: Boolean(body.active) },
      select: { id: true, code: true, name: true, wave: true, isActive: true }
    });
    await recordAudit(auth.sub, "TOGGLE_GEOFENCE_ZONE", code, { active: updated.isActive });
    return {
      success: true,
      data: { id: updated.id, code: updated.code, name: updated.name, wave: updated.wave, active: updated.isActive }
    };
  });
  app.get("/v1/admin/config", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    return { success: true, data: await getSystemConfig() };
  });
  app.patch("/v1/admin/config", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const patch = request.body ?? {};
    await prisma.systemConfig.update({
      where: { id: "singleton" },
      data: { ...patch, updatedByAdminId: auth.sub }
    });
    await recordAudit(auth.sub, "UPDATE_SYSTEM_CONFIG", "singleton", patch);
    return { success: true, data: await getSystemConfig() };
  });
  app.get("/v1/admin/settlements/batches", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const batches = await prisma.settlementBatch.findMany({ orderBy: { createdAt: "desc" } });
    return {
      success: true,
      data: batches.map((b) => ({
        id: b.id,
        batchCode: b.batchCode,
        midtransPayoutRef: b.midtransPayoutRef,
        totalGrossRp: b.totalGrossRp,
        totalNetReceivedRp: b.totalNetReceivedRp,
        status: b.status === "CONFIRMED" ? "RELEASED" : "DRAFT",
        createdAt: b.createdAt.toISOString(),
        releasedAt: b.confirmedAt?.toISOString() ?? null
      }))
    };
  });
  app.post("/v1/admin/settlements/batches/:id/confirm", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const batch = await prisma.settlementBatch.findUnique({ where: { id } });
    if (!batch) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (batch.status === "CONFIRMED") {
      return {
        success: true,
        data: {
          batch: {
            id: batch.id,
            batchCode: batch.batchCode,
            totalGrossRp: batch.totalGrossRp,
            totalNetReceivedRp: batch.totalNetReceivedRp,
            status: "RELEASED",
            createdAt: batch.createdAt.toISOString(),
            releasedAt: batch.confirmedAt?.toISOString() ?? null
          },
          releasedWallets: 0
        }
      };
    }
    const walletsWithPending = await prisma.wallet.findMany({
      where: { pendingBalanceRp: { gt: 0 } },
      select: { id: true, pendingBalanceRp: true }
    });
    const releasedWallets = await ledger.releaseSettlementBatch({
      settlementBatchId: batch.batchCode,
      releases: walletsWithPending.map((w) => ({
        walletId: w.id,
        amountRp: w.pendingBalanceRp
      }))
    });
    const updated = await prisma.settlementBatch.update({
      where: { id: batch.id },
      data: { status: "CONFIRMED", confirmedByAdminId: auth.sub, confirmedAt: /* @__PURE__ */ new Date() }
    });
    await recordAudit(auth.sub, "CONFIRM_SETTLEMENT_BATCH", batch.batchCode, { releasedWallets });
    return {
      success: true,
      data: {
        batch: {
          id: updated.id,
          batchCode: updated.batchCode,
          totalGrossRp: updated.totalGrossRp,
          totalNetReceivedRp: updated.totalNetReceivedRp,
          status: "RELEASED",
          createdAt: updated.createdAt.toISOString(),
          releasedAt: updated.confirmedAt?.toISOString() ?? null
        },
        releasedWallets
      }
    };
  });
  app.get("/v1/admin/withdraws", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const withdraws = await prisma.withdrawRequest.findMany({
      include: {
        wallet: {
          include: {
            merchant: { select: { name: true } },
            driver: { include: { user: { select: { fullName: true } } } }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
    return {
      success: true,
      data: withdraws.map((w) => ({
        id: w.id,
        code: w.withdrawCode,
        walletId: w.walletId,
        ownerName: w.wallet.merchant?.name ?? w.wallet.driver?.user.fullName ?? w.bankAccountName,
        role: w.wallet.ownerType === "DRIVER" ? "Driver" : "UMKM",
        bank: `${w.bankCode} ${w.bankAccountNumber}`,
        amountRp: w.amountRp,
        status: w.status === "COMPLETED" ? "PAID" : w.status,
        transferRef: w.externalPayoutRef,
        createdAt: w.createdAt.toISOString()
      }))
    };
  });
  app.post("/v1/admin/withdraws/:id/complete", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const ref = body.transferRef ?? `BIFAST-${Math.floor(1e5 + Math.random() * 899999)}`;
    const updated = await prisma.withdrawRequest.update({
      where: { id },
      data: {
        status: "COMPLETED",
        externalPayoutRef: ref,
        processedByAdminId: auth.sub,
        processedAt: /* @__PURE__ */ new Date()
      }
    });
    await recordAudit(auth.sub, "COMPLETE_WITHDRAW", updated.withdrawCode, { transferRef: ref });
    return {
      success: true,
      data: {
        id: updated.id,
        code: updated.withdrawCode,
        walletId: updated.walletId,
        ownerName: updated.bankAccountName,
        role: "UMKM",
        bank: `${updated.bankCode} ${updated.bankAccountNumber}`,
        amountRp: updated.amountRp,
        status: "PAID",
        transferRef: updated.externalPayoutRef,
        createdAt: updated.createdAt.toISOString()
      }
    };
  });
  app.post("/v1/admin/withdraws/:id/reject", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const wd = await prisma.withdrawRequest.findUnique({ where: { id } });
    if (!wd) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (wd.status === "REQUESTED") {
      await ledger.rejectWithdrawReversal({
        withdrawRequestId: wd.id,
        walletId: wd.walletId,
        amountRp: wd.amountRp,
        reason: body.reason ?? "Nomor rekening tidak cocok"
      });
      await prisma.withdrawRequest.update({
        where: { id: wd.id },
        data: {
          status: "REJECTED",
          rejectionReason: body.reason ?? "Nomor rekening tidak cocok",
          processedByAdminId: auth.sub,
          processedAt: /* @__PURE__ */ new Date()
        }
      });
      await recordAudit(auth.sub, "REJECT_WITHDRAW", wd.withdrawCode, { reason: body.reason });
    }
    return { success: true, data: { id: wd.id, status: "REJECTED" } };
  });
  app.get("/v1/admin/audit-logs", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const logs = await prisma.auditLog.findMany({
      include: { admin: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      take: 60
    });
    return {
      success: true,
      data: logs.map((l) => ({
        id: l.id,
        actor: l.admin.fullName,
        module: l.action.split("_")[0] ?? "OPS",
        action: l.action,
        target: l.targetId ?? "-",
        createdAt: l.createdAt.toISOString()
      }))
    };
  });
  app.get("/v1/admin/promos", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const promos = await prisma.promoBanner.findMany({ orderBy: { sortOrder: "asc" } });
    return {
      success: true,
      data: promos.map((p) => ({
        id: p.id,
        code: p.title.split(" ")[0] ?? p.id,
        title: p.title,
        active: p.isActive
      }))
    };
  });
  app.patch("/v1/admin/promos/:id", async (request, reply) => {
    const auth = requireAuth(request, reply, ["ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const promo = await prisma.promoBanner.findUnique({ where: { id } });
    if (!promo) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const updated = await prisma.promoBanner.update({
      where: { id: promo.id },
      data: { isActive: !promo.isActive }
    });
    await recordAudit(auth.sub, "TOGGLE_PROMO", promo.id, { isActive: updated.isActive });
    return {
      success: true,
      data: { id: updated.id, code: updated.title.split(" ")[0] ?? updated.id, title: updated.title, active: updated.isActive }
    };
  });
  return app;
}

// src/vercel-handler.ts
var appPromise = null;
async function getReadyApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const prisma = getPrismaClient();
      await prisma.$connect();
      const configExists = await prisma.systemConfig.findUnique({ where: { id: "singleton" }, select: { id: true } }).catch(() => null);
      if (!configExists || process.env.AUTO_SEED === "true") {
        await seedPuroDatabase(prisma);
      }
      const app = buildPrismaServer(prisma);
      await app.ready();
      return app;
    })();
  }
  return appPromise;
}
async function handler(req, res) {
  try {
    const app = await getReadyApp();
    app.server.emit("request", req, res);
  } catch (err) {
    appPromise = null;
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: false,
        error: {
          code: "SERVER_BOOT_ERROR",
          message: err instanceof Error ? err.message : "Internal server error"
        }
      })
    );
  }
}
export {
  handler as default
};
