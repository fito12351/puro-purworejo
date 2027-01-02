// src/db/prisma.ts
import { PrismaClient } from "@prisma/client";
var cachedPrisma = null;
function resolveServerlessDatabaseUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw || !process.env.VERCEL) return raw;
  try {
    const parsed = new URL(raw);
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "1");
    }
    if (parsed.port === "6543" && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    return parsed.toString();
  } catch {
    return raw;
  }
}
function getPrismaClient() {
  if (!cachedPrisma) {
    const datasourceUrl = resolveServerlessDatabaseUrl();
    cachedPrisma = new PrismaClient({
      ...datasourceUrl ? { datasourceUrl } : {},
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
  if (input.deliveryFeeOverrideRp !== void 0 && (!Number.isInteger(input.deliveryFeeOverrideRp) || input.deliveryFeeOverrideRp < 0)) {
    throw new Error("deliveryFeeOverrideRp wajib integer Rupiah >= 0");
  }
  const deliveryFeeRp = isSelfPickup ? 0 : input.deliveryFeeOverrideRp ?? calculateDeliveryFeeRp(input.distanceMeters, cfg);
  const buyerPlatformFeeRp = isSelfPickup ? cfg.buyerFeeSelfPickupRp : cfg.buyerFeeDeliveryRp;
  const grossBeforeDiscountRp = input.itemsSubtotalRp + deliveryFeeRp + buyerPlatformFeeRp;
  const effectiveDiscountRp = Math.min(discountRp, grossBeforeDiscountRp);
  const grandTotalRp = grossBeforeDiscountRp - effectiveDiscountRp;
  const merchantCommissionRp = input.serviceType === "PURO_KIRIM" ? 0 : Math.round(input.itemsSubtotalRp * cfg.merchantCommissionBps / 1e4);
  const driverCommissionRp = isSelfPickup ? 0 : Math.round(deliveryFeeRp * cfg.driverCommissionBps / 1e4);
  const merchantNetEarningRp = input.serviceType === "PURO_KIRIM" ? 0 : input.itemsSubtotalRp - merchantCommissionRp;
  const driverNetEarningRp = isSelfPickup ? 0 : deliveryFeeRp - driverCommissionRp;
  const platformNetRevenueRp = merchantCommissionRp + driverCommissionRp + buyerPlatformFeeRp - effectiveDiscountRp;
  return {
    itemsSubtotalRp: input.itemsSubtotalRp,
    deliveryFeeRp,
    buyerPlatformFeeRp,
    discountRp: effectiveDiscountRp,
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
var DriverLocationUpdateSchema = z3.object({
  lat: z3.number().min(-90).max(90),
  lng: z3.number().min(-180).max(180),
  orderId: z3.string().min(1).optional(),
  driverId: z3.string().min(1).optional()
});
var RouteRequestSchema = z3.object({
  pickup: CoordinateSchema,
  dropoff: CoordinateSchema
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
  amountRp: z3.number().int().positive()
});
var PublicDeleteAccountRequestSchema = z3.object({
  identifier: z3.string().trim().min(5).max(160),
  role: UserRoleEnum.default("BUYER"),
  reason: z3.string().trim().max(500).optional()
});
var ChatPhotoScopeEnum = z3.enum(["ORDER_CHAT", "SUPPORT_CHAT"]);
var ChatPhotoMimeTypeEnum = z3.enum(["image/jpeg", "image/png", "image/webp"]);
var UploadChatPhotoSchema = z3.object({
  scope: ChatPhotoScopeEnum.default("ORDER_CHAT"),
  mimeType: ChatPhotoMimeTypeEnum,
  base64Data: z3.string().min(32).max(24e5)
});
var SafeMediaUrlSchema = z3.string().trim().min(1).max(2048).refine(
  (val) => val.startsWith("https://") || val.startsWith("http://localhost") || val.startsWith("http://127.0.0.1") || val.startsWith("/v1/media/chat/"),
  "URL media tidak valid"
);
var CreateSupportTicketSchema = z3.object({
  orderId: z3.string().min(1).optional(),
  category: TicketCategoryEnum,
  priority: TicketPriorityEnum.default("NORMAL"),
  subject: z3.string().min(4).max(120),
  description: z3.string().min(10).max(2e3),
  evidencePhotoUrls: z3.array(SafeMediaUrlSchema).max(5).default([]),
  imageUrl: SafeMediaUrlSchema.optional()
});

// ../../packages/shared/src/maps.ts
function haversineDistanceMeters(a, b) {
  const R = 6371e3;
  const toRad = (deg) => deg * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
function estimateRoadDistanceMeters(a, b) {
  return Math.max(350, Math.round(haversineDistanceMeters(a, b) * 1.35));
}
async function fetchOsrmRoute(pickup, dropoff, options) {
  const baseUrl = (options?.osrmBaseUrl?.trim() || "https://router.project-osrm.org").replace(
    /\/+$/,
    ""
  );
  const timeoutMs = options?.timeoutMs ?? 3500;
  const url = `${baseUrl}/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=geojson`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        const route = json.routes?.[0];
        const rawCoords = route?.geometry?.coordinates;
        if (route && typeof route.distance === "number" && route.distance > 0 && Array.isArray(rawCoords) && rawCoords.length >= 2) {
          return {
            distanceMeters: Math.max(350, Math.round(route.distance)),
            durationSeconds: Math.max(60, Math.round(route.duration ?? route.distance / 7.5)),
            source: "osrm",
            coordinates: rawCoords.map(([lng, lat]) => [lat, lng])
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
  }
  const distanceMeters = estimateRoadDistanceMeters(pickup, dropoff);
  return {
    distanceMeters,
    durationSeconds: Math.max(120, Math.round(distanceMeters / 7.5)),
    source: "haversine-fallback",
    coordinates: [
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng]
    ]
  };
}

// ../../packages/shared/src/voice.ts
function deriveAgoraChannelName(orderId) {
  const safe = orderId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return `puro_order_${safe || "default"}`;
}
function deriveAgoraUid(userId) {
  let hash = 2166136261;
  for (let i = 0; i < userId.length; i += 1) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  return unsigned % 1999999e3 + 1e3;
}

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
  const reviewerMitraUser = await prisma.user.upsert({
    where: { email: "reviewer.mitra@puro.id" },
    update: {},
    create: {
      email: "reviewer.mitra@puro.id",
      passwordHash: demoPasswordHash,
      fullName: "Google Play Reviewer (PuroMitra)",
      phone: "6281100000002",
      phoneVerifiedAt: /* @__PURE__ */ new Date(),
      roles: ["MERCHANT"],
      status: "ACTIVE",
      isReviewerDemo: true
    }
  });
  const reviewerMerchant = await prisma.merchant.upsert({
    where: { slug: "puro-mitra-reviewer" },
    update: {},
    create: {
      userId: reviewerMitraUser.id,
      zoneId: "zone_pwr_kota",
      name: "Toko Reviewer PuroMitra",
      slug: "puro-mitra-reviewer",
      category: "FOOD_BEVERAGE",
      description: "Akun resmi khusus pengujian Google Play Store.",
      phone: "6281100000002",
      address: "Alun-Alun Purworejo, Kec. Purworejo",
      lat: -7.7139,
      lng: 110.0085,
      ktpObjectKey: "kyc/merchants/puro-mitra-reviewer/ktp.jpg",
      storefrontObjectKey: "kyc/merchants/puro-mitra-reviewer/storefront.jpg",
      bankCode: "BRI",
      bankAccountNumber: "000000000000000",
      bankAccountName: "Puro Reviewer",
      verificationStatus: "APPROVED",
      verifiedAt: /* @__PURE__ */ new Date(),
      isOpen: false,
      supportsSelfPickup: true,
      ratingAvg: 5,
      ratingCount: 0
    }
  });
  await prisma.wallet.upsert({
    where: { merchantId: reviewerMerchant.id },
    update: {},
    create: {
      ownerType: "MERCHANT",
      merchantId: reviewerMerchant.id,
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 0
    }
  });
  const reviewerDriverUser = await prisma.user.upsert({
    where: { email: "reviewer.driver@puro.id" },
    update: {},
    create: {
      email: "reviewer.driver@puro.id",
      passwordHash: demoPasswordHash,
      fullName: "Google Play Reviewer (PuroDriver)",
      phone: "6281100000003",
      phoneVerifiedAt: /* @__PURE__ */ new Date(),
      roles: ["DRIVER"],
      status: "ACTIVE",
      isReviewerDemo: true
    }
  });
  const reviewerDriver = await prisma.driver.upsert({
    where: { vehiclePlate: "AA 0001 PR" },
    update: {},
    create: {
      userId: reviewerDriverUser.id,
      vehicleBrand: "Motor Operasional Puro",
      vehiclePlate: "AA 0001 PR",
      vehicleColor: "Hijau",
      ktpObjectKey: "kyc/drivers/reviewer/ktp.jpg",
      selfieKtpObjectKey: "kyc/drivers/reviewer/selfie.jpg",
      simCObjectKey: "kyc/drivers/reviewer/simc.jpg",
      stnkObjectKey: "kyc/drivers/reviewer/stnk.jpg",
      vehiclePhotoObjectKey: "kyc/drivers/reviewer/vehicle.jpg",
      bankCode: "BRI",
      bankAccountNumber: "000000000000000",
      bankAccountName: "Puro Reviewer",
      verificationStatus: "APPROVED",
      verifiedAt: /* @__PURE__ */ new Date(),
      isOnline: false,
      lastLat: -7.7139,
      lastLng: 110.0085,
      lastLocationAt: /* @__PURE__ */ new Date(),
      ratingAvg: 5,
      ratingCount: 0,
      totalCompletedOrder: 0
    }
  });
  await prisma.wallet.upsert({
    where: { driverId: reviewerDriver.id },
    update: {},
    create: {
      ownerType: "DRIVER",
      driverId: reviewerDriver.id,
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 0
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
        },
        {
          title: "KIRIMCEPAT \u2014 PuroKirim Kurir Instan Se-Purworejo Maks 12 km",
          imageUrl: "/brand/feature-graphic-puro.png",
          linkUrl: "#unduh",
          isActive: true,
          sortOrder: 3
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
import { createHmac, randomUUID, timingSafeEqual as timingSafeEqual2 } from "node:crypto";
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
function matchesMidtransOrderAmount(payload, expectedOrderRp) {
  const incomingGrossRp = Math.round(Number(payload.gross_amount));
  if (!Number.isFinite(incomingGrossRp)) return false;
  if (incomingGrossRp === expectedOrderRp) return true;
  const originalRaw = payload.metadata?.extra_info?.gross_amount_info?.original_amount;
  if (originalRaw !== void 0) {
    const originalRp = Math.round(Number(originalRaw));
    if (Number.isFinite(originalRp) && originalRp === expectedOrderRp && incomingGrossRp >= expectedOrderRp) {
      return true;
    }
  }
  return false;
}
function isMidtransProduction() {
  return process.env.MIDTRANS_IS_PRODUCTION === "true";
}
function getMidtransServerKey() {
  const key = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (key) return key;
  if (isMidtransProduction()) {
    throw new Error("MIDTRANS_SERVER_KEY wajib diset saat MIDTRANS_IS_PRODUCTION=true!");
  }
  return "SB-Mid-server-dev";
}
function getMidtransWebhookSecrets() {
  const secrets = /* @__PURE__ */ new Set();
  const dedicated = process.env.MIDTRANS_WEBHOOK_SECRET?.trim();
  if (dedicated) secrets.add(dedicated);
  secrets.add(getMidtransServerKey());
  return Array.from(secrets);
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
function verifyMidtransSignatureAny(payload, secrets) {
  return secrets.some((secret) => verifyMidtransSignature(payload, secret));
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
function hasRealMidtransServerKey() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  return Boolean(
    serverKey && serverKey !== "SB-Mid-server-dev" && !serverKey.includes("REPLACE")
  );
}
async function createMidtransSnapTransaction(params) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!hasRealMidtransServerKey() || !serverKey) {
    return {
      snapToken: `snap-sandbox-${params.orderCode}`,
      redirectUrl: null,
      isLiveMidtrans: false
    };
  }
  const endpoint = isMidtransProduction() ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const webBase = (process.env.PUBLIC_WEB_URL ?? "https://puro-purworejo.vercel.app").trim().replace(/\/+$/, "");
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
      },
      callbacks: {
        finish: `${webBase}/?payment=done&order_id=${encodeURIComponent(params.orderCode)}`
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Midtrans Snap gagal (HTTP ${res.status})${errText ? `: ${errText.slice(0, 140)}` : ""}`);
  }
  const json = await res.json();
  return {
    snapToken: json.token,
    redirectUrl: json.redirect_url ?? null,
    isLiveMidtrans: true
  };
}
async function fetchMidtransTransactionStatus(orderCode) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!hasRealMidtransServerKey() || !serverKey) return null;
  const base = isMidtransProduction() ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
  const auth = Buffer.from(`${serverKey}:`).toString("base64");
  const res = await fetch(`${base}/v2/${encodeURIComponent(orderCode)}/status`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${auth}`
    }
  });
  if (!res.ok) return null;
  const json = await res.json();
  if (json.status_code === "404") return null;
  return json;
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
    if (data.email_verified !== "true" && data.email_verified !== true) {
      return null;
    }
    const expectedClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (process.env.NODE_ENV === "production" && !expectedClientId) {
      return null;
    }
    if (expectedClientId && data.aud !== expectedClientId) {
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
var MAX_CHAT_PHOTO_BYTES = 15e5;
function isSafeMediaUrl(url) {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 2048) return false;
  return trimmed.startsWith("https://") || trimmed.startsWith("http://localhost") || trimmed.startsWith("http://127.0.0.1") || trimmed.startsWith("/v1/media/chat/");
}
function detectImageMimeFromMagicBytes(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "image/jpeg";
  }
  if (buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71 && buf[4] === 13 && buf[5] === 10 && buf[6] === 26 && buf[7] === 10) {
    return "image/png";
  }
  if (buf[0] === 82 && buf[1] === 73 && buf[2] === 70 && buf[3] === 70 && buf[8] === 87 && buf[9] === 69 && buf[10] === 66 && buf[11] === 80) {
    return "image/webp";
  }
  return null;
}
function decodeAndValidateChatPhoto(rawBase64, _declaredMimeType) {
  const cleaned = rawBase64.trim().replace(/^data:image\/(?:jpeg|jpg|png|webp);base64,/i, "").replace(/\s+/g, "");
  if (!cleaned || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    throw new Error("Format base64 foto tidak valid.");
  }
  const buffer = Buffer.from(cleaned, "base64");
  if (buffer.length < 12) {
    throw new Error("File foto terlalu kecil atau rusak.");
  }
  if (buffer.length > MAX_CHAT_PHOTO_BYTES) {
    throw new Error("Ukuran foto melebihi batas maksimal 1,5 MB.");
  }
  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new Error("Hanya file gambar asli JPG, PNG, atau WebP yang diperbolehkan.");
  }
  const extension = detectedMime === "image/png" ? "png" : detectedMime === "image/webp" ? "webp" : "jpg";
  return {
    buffer,
    mimeType: detectedMime,
    extension,
    byteSize: buffer.length
  };
}
async function uploadPublicChatPhotoToSupabase(objectKey, buffer, mimeType) {
  const bucket = process.env.PUBLIC_MEDIA_BUCKET ?? "puro-public-media";
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }
  const cleanBase = supabaseUrl.replace(/\/+$/, "");
  const cleanKey = objectKey.replace(/^\/+/, "");
  try {
    const res = await fetch(
      `${cleanBase}/storage/v1/object/${encodeURIComponent(bucket)}/${cleanKey}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          apikey: serviceRoleKey,
          "Content-Type": mimeType,
          "x-upsert": "true"
        },
        body: new Uint8Array(buffer)
      }
    );
    if (res.ok) {
      return `${cleanBase}/storage/v1/object/public/${encodeURIComponent(bucket)}/${cleanKey}`;
    }
  } catch {
  }
  return null;
}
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

// src/services/agora.service.ts
import agoraToken from "agora-token";
var { RtcRole, RtcTokenBuilder } = agoraToken;
var MAX_VOICE_CALL_TTL_SECONDS = 300;
var MAX_FREE_MONTHLY_VOICE_SESSIONS = 850;
function createAgoraVoiceToken(params) {
  const appId = (params.appId ?? process.env.AGORA_APP_ID ?? "").trim();
  const appCertificate = (params.appCertificate ?? process.env.AGORA_APP_CERTIFICATE ?? "").trim();
  if (!appId || !appCertificate) {
    throw new Error(
      "Layanan telepon in-app (Agora) belum dikonfigurasi di server (AGORA_APP_ID / AGORA_APP_CERTIFICATE)."
    );
  }
  const ttlSeconds = Math.max(60, Math.min(MAX_VOICE_CALL_TTL_SECONDS, params.ttlSeconds ?? MAX_VOICE_CALL_TTL_SECONDS));
  const channelName = deriveAgoraChannelName(params.orderId);
  const uid = deriveAgoraUid(params.userId);
  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    RtcRole.PUBLISHER,
    ttlSeconds,
    ttlSeconds
  );
  return {
    appId,
    channelName,
    token,
    uid,
    expiresAt: new Date(Date.now() + ttlSeconds * 1e3).toISOString()
  };
}

// src/prisma-server.ts
async function estimateRouteDistanceMeters(pickup, dropoff) {
  if (!dropoff) return 0;
  const route = await fetchOsrmRoute(pickup, dropoff, {
    osrmBaseUrl: process.env.OSRM_BASE_URL,
    timeoutMs: 2800
  });
  return route.distanceMeters;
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
  const app = Fastify({
    logger: process.env.NODE_ENV !== "test",
    bodyLimit: 3 * 1024 * 1024
  });
  const ledger = new PrismaWalletLedgerService(prisma);
  const geo = new DriverGeoService();
  const orderIdempotency = /* @__PURE__ */ new Map();
  const allowedOrigins = process.env.CORS_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean);
  const hasExplicitCors = Boolean(allowedOrigins && allowedOrigins.length > 0);
  app.register(cors, {
    origin: hasExplicitCors ? allowedOrigins : true,
    credentials: hasExplicitCors
  });
  app.setErrorHandler((err, _request, reply) => {
    const prismaCode = typeof err === "object" && err !== null && "code" in err ? String(err.code) : "";
    if (prismaCode === "P2002") {
      return reply.status(409).send({
        success: false,
        error: { code: "CONFLICT", message: "Data sudah terdaftar di sistem." }
      });
    }
    if (prismaCode === "P2025") {
      return reply.status(404).send({
        success: false,
        error: { code: "NOT_FOUND", message: "Data tidak ditemukan." }
      });
    }
    if (prismaCode === "P2003") {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_REFERENCE", message: "Referensi data tidak valid." }
      });
    }
    const statusCode = typeof err === "object" && err !== null && "statusCode" in err ? Number(err.statusCode) || 500 : 500;
    const message = err instanceof Error ? err.message : "Internal server error";
    return reply.status(statusCode).send({
      success: false,
      error: { code: "INTERNAL_ERROR", message }
    });
  });
  const isAdminRole = (roles) => roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");
  const io = new SocketIOServer(app.server, {
    cors: { origin: hasExplicitCors ? allowedOrigins : "*" }
  });
  io.use((socket, next) => {
    const rawAuth = (typeof socket.handshake.auth?.token === "string" ? socket.handshake.auth.token : null) ?? (typeof socket.handshake.headers.authorization === "string" && socket.handshake.headers.authorization.startsWith("Bearer ") ? socket.handshake.headers.authorization.slice(7).trim() : null);
    if (!rawAuth) {
      return next(new Error("UNAUTHORIZED"));
    }
    const payload = verifyAccessToken(rawAuth);
    if (!payload) {
      return next(new Error("UNAUTHORIZED"));
    }
    socket.data.auth = payload;
    return next();
  });
  io.on("connection", (socket) => {
    const socketAuth = socket.data.auth;
    socket.on("order:join", async (orderId) => {
      if (!socketAuth || typeof orderId !== "string") return;
      if (isAdminRole(socketAuth.roles)) {
        void socket.join(`order:${orderId}`);
        return;
      }
      const order = await prisma.order.findFirst({
        where: { OR: [{ id: orderId }, { orderCode: orderId }] },
        select: { id: true, buyerId: true, merchantId: true, driverId: true }
      }).catch(() => null);
      if (order && (order.buyerId === socketAuth.sub || socketAuth.merchantId && order.merchantId === socketAuth.merchantId || socketAuth.driverId && order.driverId === socketAuth.driverId)) {
        void socket.join(`order:${order.id}`);
      }
    });
    socket.on("support:join", async (ticketId) => {
      if (!socketAuth || typeof ticketId !== "string") return;
      if (isAdminRole(socketAuth.roles)) {
        void socket.join(`ticket:${ticketId}`);
        return;
      }
      const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId }, select: { id: true, reporterId: true } }).catch(() => null);
      if (ticket && ticket.reporterId === socketAuth.sub) {
        void socket.join(`ticket:${ticket.id}`);
      }
    });
    socket.on("admin:join", () => {
      if (!socketAuth || !isAdminRole(socketAuth.roles)) return;
      void socket.join("admin:ops");
    });
    socket.on(
      "driver:location:update",
      async (payload) => {
        if (!socketAuth?.driverId) return;
        if (!Number.isFinite(payload.lat) || !Number.isFinite(payload.lng)) return;
        const driverId = socketAuth.driverId;
        await geo.updateDriverLocation(driverId, payload.lat, payload.lng);
        await prisma.driver.update({
          where: { id: driverId },
          data: { lastLat: payload.lat, lastLng: payload.lng, lastLocationAt: /* @__PURE__ */ new Date() }
        }).catch(() => {
        });
        const safePayload = { driverId, orderId: payload.orderId, lat: payload.lat, lng: payload.lng };
        io.to("admin:ops").emit("driver:location", safePayload);
        if (payload.orderId) {
          io.to(`order:${payload.orderId}`).emit("order:driver:location", safePayload);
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
      pickupLat: o.pickupLat ?? null,
      pickupLng: o.pickupLng ?? null,
      dropoffLat: o.dropoffLat ?? null,
      dropoffLng: o.dropoffLng ?? null,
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
  app.get("/v1/geofence/check", async (request, reply) => {
    const q = request.query;
    const lat = Number(q.lat ?? -7.714);
    const lng = Number(q.lng ?? 110.008);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_COORDINATES", message: "Koordinat lat/lng tidak valid." }
      });
    }
    const matched = await prisma.$queryRaw`
      SELECT code, name, "isActive"
      FROM "GeofenceZone"
      WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326))
      ORDER BY "isActive" DESC, wave ASC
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
  app.post("/v1/maps/route", async (request, reply) => {
    const parsed = RouteRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    const route = await fetchOsrmRoute(parsed.data.pickup, parsed.data.dropoff, {
      osrmBaseUrl: process.env.OSRM_BASE_URL,
      timeoutMs: 3200
    });
    return { success: true, data: route };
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
  app.get("/v1/auth/google/config", async (request) => {
    const envOrigin = process.env.PUBLIC_API_URL?.trim().replace(/\/+$/, "");
    const proto = String(request.headers["x-forwarded-proto"] ?? "https").split(",")[0]?.trim() || "https";
    const host = String(
      request.headers["x-forwarded-host"] ?? request.headers.host ?? "puro-api-purworejo.vercel.app"
    ).split(",")[0]?.trim() || "puro-api-purworejo.vercel.app";
    const origin = envOrigin || `${proto}://${host}`;
    return {
      success: true,
      data: {
        clientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
        callbackUrl: `${origin}/v1/auth/google/callback`
      }
    };
  });
  app.get("/v1/auth/google/callback", async (_request, reply) => {
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Masuk ke Puro</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#F6F8F7;color:#101828;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}
    .card{background:#fff;border:1px solid #E4E7EC;border-radius:20px;padding:24px;max-width:340px;width:100%;box-shadow:0 4px 12px rgba(16,24,40,.06)}
    .btn{display:inline-block;margin-top:16px;background:#0F663C;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px}
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin:0 0 8px">Menghubungkan ke Puro...</h2>
    <p id="msg" style="margin:0;color:#667085;font-size:14px">Mengembalikan sesi Google Anda ke aplikasi.</p>
    <a id="openBtn" class="btn" style="display:none" href="#">Kembali ke Aplikasi Puro</a>
  </div>
  <script>
    (function(){
      var hashParams = new URLSearchParams(window.location.hash ? window.location.hash.slice(1) : '');
      var queryParams = new URLSearchParams(window.location.search || '');
      var idToken = hashParams.get('id_token') || queryParams.get('id_token') || '';
      var err = hashParams.get('error') || queryParams.get('error') || '';
      var state = hashParams.get('state') || queryParams.get('state') || '';
      var allowed = /^(?:exp|exps|puro|puromitra|purodriver):\\/\\//i.test(state);
      if (!allowed) {
        document.getElementById('msg').textContent = 'URL pengembalian aplikasi tidak valid. Silakan tutup halaman ini.';
        return;
      }
      var sep = state.indexOf('?') >= 0 ? '&' : '?';
      var target = state + sep + (idToken ? 'id_token=' + encodeURIComponent(idToken) : 'error=' + encodeURIComponent(err || 'cancelled'));
      var btn = document.getElementById('openBtn');
      btn.href = target;
      btn.style.display = 'inline-block';
      window.location.replace(target);
    })();
  </script>
</body>
</html>`;
    return reply.header("Content-Type", "text/html; charset=utf-8").send(html);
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
    } else if (process.env.NODE_ENV !== "production" && !process.env.GOOGLE_CLIENT_ID && parsed.data.email) {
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
    } else if (user.status !== "ACTIVE") {
      return reply.status(403).send({
        success: false,
        error: { code: "ACCOUNT_INACTIVE", message: "Akun Anda sedang dinonaktifkan atau telah dihapus." }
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
  app.get("/v1/webhooks/meta-whatsapp", async (request, reply) => {
    const q = request.query;
    const expectedToken = process.env.META_WA_VERIFY_TOKEN?.trim() || "puro-wa-verify-token";
    if (q["hub.mode"] === "subscribe" && q["hub.verify_token"] === expectedToken && q["hub.challenge"]) {
      return reply.status(200).type("text/plain").send(q["hub.challenge"]);
    }
    return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
  });
  app.post("/v1/webhooks/meta-whatsapp", async (request, reply) => {
    const metaSecret = process.env.META_APP_SECRET?.trim();
    if (metaSecret) {
      const sigHeader = String(request.headers["x-hub-signature-256"] ?? "");
      const rawBody = JSON.stringify(request.body ?? {});
      const expected = `sha256=${createHmac("sha256", metaSecret).update(rawBody).digest("hex")}`;
      const a = Buffer.from(sigHeader, "utf8");
      const b = Buffer.from(expected, "utf8");
      if (a.length !== b.length || !timingSafeEqual2(a, b)) {
        return reply.status(403).send({ success: false, error: { code: "INVALID_META_SIGNATURE" } });
      }
    } else if (process.env.NODE_ENV === "production") {
      return reply.status(403).send({
        success: false,
        error: { code: "META_SECRET_REQUIRED", message: "META_APP_SECRET wajib diset di production." }
      });
    }
    const raw = request.body ?? {};
    const metaMsg = raw.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const incomingText = metaMsg?.text?.body ?? raw.text;
    const incomingFrom = metaMsg?.from ?? raw.from;
    const code = incomingText ? extractVerificationCodeFromWaText(incomingText) : null;
    if (code) {
      const challenge = await prisma.whatsappVerification.findUnique({ where: { code } });
      if (challenge && !challenge.verifiedAt && challenge.expiresAt > /* @__PURE__ */ new Date()) {
        const phoneTaken = incomingFrom ? await prisma.user.findFirst({
          where: { phone: incomingFrom, id: { not: challenge.userId } },
          select: { id: true }
        }) : null;
        if (phoneTaken) {
          return reply.status(409).send({
            success: false,
            error: { code: "PHONE_ALREADY_USED", message: "Nomor WhatsApp sudah terhubung ke akun lain." }
          });
        }
        await prisma.$transaction([
          prisma.whatsappVerification.update({
            where: { id: challenge.id },
            data: { verifiedAt: /* @__PURE__ */ new Date(), targetPhone: incomingFrom ?? null }
          }),
          prisma.user.update({
            where: { id: challenge.userId },
            data: {
              phoneVerifiedAt: /* @__PURE__ */ new Date(),
              ...incomingFrom ? { phone: incomingFrom } : {}
            }
          })
        ]);
      }
    }
    return {
      success: true,
      data: { verified: Boolean(code), matchedCode: code, senderPhone: incomingFrom ?? null }
    };
  });
  app.post("/v1/users/delete-request", async (request, reply) => {
    const parsed = PublicDeleteAccountRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    const { identifier, role, reason } = parsed.data;
    const matchedUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { phone: identifier }]
      },
      select: { id: true }
    });
    const fallbackAdmin = matchedUser ? null : await prisma.user.findFirst({ select: { id: true } });
    const reporterId = matchedUser?.id ?? fallbackAdmin?.id;
    const ticketCode = `DEL-${Date.now().toString().slice(-6)}`;
    if (reporterId) {
      await prisma.supportTicket.create({
        data: {
          ticketCode,
          reporterId,
          reporterRole: role,
          category: "ACCOUNT_KYC",
          priority: "HIGH",
          subject: `Permintaan Hapus Akun Web (${role}): ${identifier}`,
          description: reason?.trim() || `Permintaan penghapusan akun dari formulir web publik untuk ${identifier}.`,
          status: "OPEN"
        }
      });
    }
    return reply.status(201).send({
      success: true,
      data: {
        ticketCode,
        status: "RECEIVED",
        message: "Permintaan penghapusan akun telah dicatat. Tim CS Puro akan memverifikasi maksimal 1x24 jam kerja."
      }
    });
  });
  app.delete("/v1/users/me", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const activeOrderCount = await prisma.order.count({
      where: {
        OR: [{ buyerId: auth.sub }, { driver: { userId: auth.sub } }],
        status: {
          in: [
            "PENDING_PAYMENT",
            "WAITING_MERCHANT",
            "MERCHANT_PREPARING",
            "READY_FOR_PICKUP",
            "SEARCHING_DRIVER",
            "NEEDS_ADMIN_DISPATCH",
            "DRIVER_ASSIGNED",
            "DRIVER_AT_PICKUP",
            "ON_DELIVERY"
          ]
        }
      }
    });
    if (activeOrderCount > 0) {
      return reply.status(409).send({
        success: false,
        error: {
          code: "ACTIVE_ORDERS_EXIST",
          message: "Selesaikan semua pesanan aktif sebelum menghapus akun."
        }
      });
    }
    await prisma.$transaction([
      prisma.user.update({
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
      }),
      prisma.driver.updateMany({
        where: { userId: auth.sub },
        data: { isOnline: false, isBusy: false }
      }),
      prisma.merchant.updateMany({
        where: { userId: auth.sub },
        data: { isOpen: false }
      })
    ]);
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
        where: { verificationStatus: "APPROVED", isOpen: true },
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
        isOpen: true,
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
    const rawIdemKey = request.headers["idempotency-key"];
    const idemKey = rawIdemKey ? `${auth.sub}:${rawIdemKey}` : void 0;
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
      prisma.user.findUnique({ where: { id: auth.sub } }),
      getSystemConfig()
    ]);
    if (!buyer || buyer.status !== "ACTIVE") {
      return reply.status(401).send({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Akun tidak aktif." }
      });
    }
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
        ORDER BY "isActive" DESC, wave ASC
        LIMIT 1
      `;
      if (!zoneHit[0] || !zoneHit[0].isActive) {
        return reply.status(400).send({
          success: false,
          error: {
            code: "OUTSIDE_ACTIVE_ZONE",
            message: "Alamat antar berada di luar zona layanan aktif Kabupaten Purworejo."
          }
        });
      }
    }
    let itemsSubtotalRp = 0;
    const orderItemsToCreate = [];
    if (data.items && data.items.length > 0 && merchant) {
      const products = await prisma.product.findMany({
        where: {
          id: { in: data.items.map((i) => i.productId) },
          merchantId: merchant.id,
          isAvailable: true,
          deletedAt: null
        }
      });
      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const item of data.items) {
        const prod = productMap.get(item.productId);
        if (!prod) {
          return reply.status(400).send({
            success: false,
            error: {
              code: "INVALID_PRODUCT",
              message: `Menu (${item.productId}) tidak tersedia atau bukan milik toko ini.`
            }
          });
        }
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
    if (data.serviceType !== "PURO_KIRIM" && orderItemsToCreate.length === 0) {
      return reply.status(400).send({
        success: false,
        error: { code: "EMPTY_CART", message: "Minimal pilih 1 menu yang tersedia untuk memesan." }
      });
    }
    const pickupLat = data.pickup?.lat ?? merchant?.lat ?? -7.7139;
    const pickupLng = data.pickup?.lng ?? merchant?.lng ?? 110.0086;
    const dropoffLat = data.dropoff?.lat ?? -7.716;
    const dropoffLng = data.dropoff?.lng ?? 110.011;
    const distanceMeters = data.fulfillmentType === "SELF_PICKUP" ? 0 : await estimateRouteDistanceMeters(
      { lat: pickupLat, lng: pickupLng },
      { lat: dropoffLat, lng: dropoffLng }
    );
    let breakdown;
    try {
      breakdown = calculateOrderBreakdown({
        serviceType: data.serviceType,
        fulfillmentType: data.fulfillmentType,
        itemsSubtotalRp,
        distanceMeters,
        config
      });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: "PRICING_ERROR", message: err.message }
      });
    }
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
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN", message: "Anda tidak berhak membayar order ini." } });
    }
    const gross = `${order.grandTotalRp}.00`;
    const serverKey = getMidtransWebhookSecrets()[0] ?? getMidtransServerKey();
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
  app.post("/v1/orders/:id/sync-payment", async (request, reply) => {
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
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND", message: "Order tidak ditemukan." } });
    }
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
    }
    if (order.paymentStatus === "PAID" || order.paymentMethod === "COD") {
      return {
        success: true,
        data: {
          orderId: order.id,
          paymentStatus: order.paymentStatus,
          orderStatus: order.status,
          syncedFromMidtrans: false
        }
      };
    }
    const remote = await fetchMidtransTransactionStatus(order.orderCode);
    if (!remote?.transaction_status) {
      return {
        success: true,
        data: {
          orderId: order.id,
          paymentStatus: order.paymentStatus,
          orderStatus: order.status,
          syncedFromMidtrans: false
        }
      };
    }
    const mapped = mapMidtransStatusToPaymentStatus(remote.transaction_status, remote.fraud_status);
    if (mapped === "PAID") {
      if (!matchesMidtransOrderAmount(remote, order.grandTotalRp)) {
        return reply.status(400).send({
          success: false,
          error: { code: "AMOUNT_MISMATCH", message: "Nominal status Midtrans tidak cocok dengan total order." }
        });
      }
      const nextStatus = order.status === "PENDING_PAYMENT" ? order.serviceType === "PURO_KIRIM" ? "SEARCHING_DRIVER" : "WAITING_MERCHANT" : order.status;
      if (order.status === "PENDING_PAYMENT") {
        assertOrderTransition(order.status, nextStatus, "ADMIN");
      }
      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: { id: order.id, paymentStatus: { not: "PAID" } },
          data: { paymentStatus: "PAID", paidAt: /* @__PURE__ */ new Date(), status: nextStatus }
        });
        if (claimed.count === 0) return null;
        if (order.payment) {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: {
              status: "PAID",
              paidAt: /* @__PURE__ */ new Date(),
              midtransTransactionId: remote.transaction_id ?? void 0,
              paymentType: remote.payment_type ?? void 0,
              rawWebhookPayloadJson: remote
            }
          });
        }
        return tx.order.findUniqueOrThrow({
          where: { id: order.id },
          include: {
            buyer: { select: { fullName: true } },
            merchant: { select: { id: true, name: true } },
            driver: { select: { id: true, user: { select: { fullName: true } } } },
            items: true,
            payment: true
          }
        });
      });
      if (updated) {
        emitOrderChange(toOrderDto(updated));
        return {
          success: true,
          data: {
            orderId: updated.id,
            paymentStatus: "PAID",
            orderStatus: updated.status,
            syncedFromMidtrans: true
          }
        };
      }
    }
    if ((mapped === "EXPIRED" || mapped === "FAILED") && order.status === "PENDING_PAYMENT") {
      const cancelled = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: mapped,
          status: "CANCELLED",
          cancelReason: mapped === "EXPIRED" ? "Pembayaran Midtrans kedaluwarsa" : "Pembayaran ditolak/dibatalkan",
          cancelledBy: "ADMIN",
          cancelledAt: /* @__PURE__ */ new Date(),
          payment: order.payment ? {
            update: {
              status: mapped,
              rawWebhookPayloadJson: remote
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
      emitOrderChange(toOrderDto(cancelled));
      return {
        success: true,
        data: {
          orderId: cancelled.id,
          paymentStatus: mapped,
          orderStatus: cancelled.status,
          syncedFromMidtrans: true
        }
      };
    }
    return {
      success: true,
      data: {
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        orderStatus: order.status,
        syncedFromMidtrans: true
      }
    };
  });
  app.post("/v1/orders/:id/cancel", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    }
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN", message: "Anda tidak berhak membatalkan order ini." } });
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
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      select: { id: true, buyerId: true, merchantId: true, driverId: true }
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const canView = isAdminRole(auth.roles) || order.buyerId === auth.sub || auth.merchantId && order.merchantId === auth.merchantId || auth.driverId && order.driverId === auth.driverId;
    if (!canView) return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
    const messages = await prisma.chatMessage.findMany({
      where: { orderId: order.id },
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
  app.post("/v1/uploads/chat-photo", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = UploadChatPhotoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID_UPLOAD_PAYLOAD",
          message: "Format upload foto tidak valid (maks 1,5 MB, JPG/PNG/WebP).",
          details: parsed.error.flatten()
        }
      });
    }
    let decoded;
    try {
      decoded = decodeAndValidateChatPhoto(parsed.data.base64Data, parsed.data.mimeType);
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_IMAGE", message: err.message }
      });
    }
    const mediaId = `cm_${randomUUID().replace(/-/g, "")}`;
    const objectKey = `chat/${parsed.data.scope.toLowerCase()}/${mediaId}.${decoded.extension}`;
    const supabasePublicUrl = await uploadPublicChatPhotoToSupabase(
      objectKey,
      decoded.buffer,
      decoded.mimeType
    );
    if (supabasePublicUrl) {
      return reply.status(201).send({
        success: true,
        data: {
          id: mediaId,
          url: supabasePublicUrl,
          mimeType: decoded.mimeType,
          byteSize: decoded.byteSize
        }
      });
    }
    await prisma.chatMedia.create({
      data: {
        id: mediaId,
        uploaderId: auth.sub,
        scope: parsed.data.scope,
        mimeType: decoded.mimeType,
        byteSize: decoded.byteSize,
        data: new Uint8Array(decoded.buffer)
      }
    });
    const envOrigin = process.env.PUBLIC_API_URL?.trim().replace(/\/+$/, "");
    const proto = String(request.headers["x-forwarded-proto"] ?? "https").split(",")[0]?.trim() || "https";
    const host = String(
      request.headers["x-forwarded-host"] ?? request.headers.host ?? "puro-api-purworejo.vercel.app"
    ).split(",")[0]?.trim() || "puro-api-purworejo.vercel.app";
    const origin = envOrigin || `${proto}://${host}`;
    return reply.status(201).send({
      success: true,
      data: {
        id: mediaId,
        url: `${origin}/v1/media/chat/${mediaId}`,
        mimeType: decoded.mimeType,
        byteSize: decoded.byteSize
      }
    });
  });
  app.get("/v1/media/chat/:id", async (request, reply) => {
    const { id } = request.params;
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
      return reply.status(400).send({ success: false, error: { code: "INVALID_MEDIA_ID" } });
    }
    const media = await prisma.chatMedia.findUnique({ where: { id } });
    if (!media) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    }
    return reply.header("Content-Type", media.mimeType).header("Cache-Control", "public, max-age=31536000, immutable").header("X-Content-Type-Options", "nosniff").send(Buffer.from(media.data));
  });
  app.post("/v1/orders/:id/chat", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const text = (body.body ?? "").trim();
    const imageUrl = body.imageUrl?.trim() || void 0;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_MEDIA_URL", message: "URL gambar tidak valid." }
      });
    }
    if (!text && !imageUrl) {
      return reply.status(400).send({ success: false, error: { code: "EMPTY_MESSAGE", message: "Pesan tidak boleh kosong." } });
    }
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      select: { id: true, buyerId: true, merchantId: true, driverId: true }
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const canSend = isAdminRole(auth.roles) || order.buyerId === auth.sub || auth.merchantId && order.merchantId === auth.merchantId || auth.driverId && order.driverId === auth.driverId;
    if (!canSend) return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
    const created = await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: auth.sub,
        channel: body.channel ?? "BUYER_DRIVER",
        body: text,
        imageUrl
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
    io.to(`order:${order.id}`).emit("chat:message", dto);
    return { success: true, data: dto };
  });
  app.post("/v1/orders/:id/voice-token", async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        buyer: { select: { id: true, fullName: true } },
        merchant: { select: { id: true, name: true, userId: true } },
        driver: { select: { id: true, user: { select: { id: true, fullName: true } } } }
      }
    });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND", message: "Pesanan tidak ditemukan." } });
    }
    const isBuyer = order.buyerId === auth.sub;
    const isMerchant = Boolean(auth.merchantId && order.merchantId === auth.merchantId);
    const isDriver = Boolean(auth.driverId && order.driverId === auth.driverId);
    if (!isAdminRole(auth.roles) && !isBuyer && !isMerchant && !isDriver) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN", message: "Akses panggilan ditolak." } });
    }
    if (order.status === "CANCELLED") {
      return reply.status(400).send({
        success: false,
        error: { code: "ORDER_CANCELLED", message: "Panggilan tidak tersedia untuk pesanan yang dibatalkan." }
      });
    }
    const monthStart = /* @__PURE__ */ new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const monthlySessions = await prisma.chatMessage.count({
      where: {
        channel: "VOICE_CALL",
        createdAt: { gte: monthStart }
      }
    });
    if (monthlySessions >= MAX_FREE_MONTHLY_VOICE_SESSIONS) {
      return reply.status(429).send({
        success: false,
        error: {
          code: "VOICE_QUOTA_PROTECTED",
          message: "Batas aman kuota telepon gratis bulan ini tercapai (proteksi Rp0). Silakan lanjutkan komunikasi via Chat In-App."
        }
      });
    }
    let voice;
    try {
      voice = createAgoraVoiceToken({
        orderId: order.id,
        userId: auth.sub,
        ttlSeconds: MAX_VOICE_CALL_TTL_SECONDS
      });
    } catch (err) {
      return reply.status(503).send({
        success: false,
        error: { code: "VOICE_UNAVAILABLE", message: err.message }
      });
    }
    let peerName = order.buyer.fullName;
    let peerRole = "BUYER";
    if (isBuyer) {
      if (body.targetRole === "MERCHANT" || !order.driver && order.merchant) {
        peerName = order.merchant?.name ?? "Mitra UMKM Puro";
        peerRole = "MERCHANT";
      } else {
        peerName = order.driver?.user.fullName ?? "Mitra PuroDriver";
        peerRole = "DRIVER";
      }
    } else if (isDriver) {
      peerName = body.targetRole === "MERCHANT" && order.merchant ? order.merchant.name : order.buyer.fullName;
      peerRole = body.targetRole === "MERCHANT" && order.merchant ? "MERCHANT" : "BUYER";
    } else if (isMerchant) {
      peerName = order.buyer.fullName;
      peerRole = "BUYER";
    }
    if (body.notifyPeer !== false) {
      const callerLabel = isDriver ? "Driver" : isMerchant ? order.merchant?.name ?? "Mitra UMKM" : "Pembeli";
      const ringMsg = await prisma.chatMessage.create({
        data: {
          orderId: order.id,
          senderId: auth.sub,
          channel: "VOICE_CALL",
          body: `\u{1F4DE} ${callerLabel} memulai panggilan suara Puro \u2014 ketuk ikon Telepon di kanan atas untuk bergabung.`
        },
        include: { sender: { select: { fullName: true, roles: true } } }
      }).catch(() => null);
      if (ringMsg) {
        io.to(`order:${order.id}`).emit("voice:ring", {
          orderId: order.id,
          orderCode: order.orderCode,
          callerName: ringMsg.sender.fullName,
          channelName: voice.channelName
        });
      }
    }
    return {
      success: true,
      data: {
        ...voice,
        orderId: order.id,
        orderCode: order.orderCode,
        peerName,
        peerRole
      }
    };
  });
  app.post("/v1/webhooks/midtrans", async (request, reply) => {
    const payload = request.body;
    if (!verifyMidtransSignatureAny(payload, getMidtransWebhookSecrets())) {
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
      if (!matchesMidtransOrderAmount(payload, order.grandTotalRp)) {
        return reply.status(400).send({
          success: false,
          error: { code: "AMOUNT_MISMATCH", message: "Nominal webhook Midtrans tidak cocok dengan total order." }
        });
      }
      const nextStatus = order.status === "PENDING_PAYMENT" ? order.serviceType === "PURO_KIRIM" ? "SEARCHING_DRIVER" : "WAITING_MERCHANT" : order.status;
      if (order.status === "PENDING_PAYMENT") {
        assertOrderTransition(order.status, nextStatus, "ADMIN");
      }
      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: { id: order.id, paymentStatus: { not: "PAID" } },
          data: {
            paymentStatus: "PAID",
            paidAt: /* @__PURE__ */ new Date(),
            status: nextStatus
          }
        });
        if (claimed.count === 0) return null;
        if (order.payment) {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: {
              status: "PAID",
              paidAt: /* @__PURE__ */ new Date(),
              midtransTransactionId: payload.transaction_id ?? void 0,
              paymentType: payload.payment_type ?? void 0,
              rawWebhookPayloadJson: payload
            }
          });
        }
        return tx.order.findUniqueOrThrow({
          where: { id: order.id },
          include: {
            buyer: { select: { fullName: true } },
            merchant: { select: { id: true, name: true } },
            driver: { select: { id: true, user: { select: { fullName: true } } } },
            items: true,
            payment: true
          }
        });
      });
      if (updated) {
        emitOrderChange(toOrderDto(updated));
        return {
          success: true,
          data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: updated.status }
        };
      }
    }
    if (order && (mapped === "EXPIRED" || mapped === "FAILED") && order.status === "PENDING_PAYMENT") {
      const cancelled = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: mapped,
          status: "CANCELLED",
          cancelReason: mapped === "EXPIRED" ? "Pembayaran Midtrans kedaluwarsa" : "Pembayaran ditolak/dibatalkan",
          cancelledBy: "ADMIN",
          cancelledAt: /* @__PURE__ */ new Date(),
          payment: order.payment ? {
            update: {
              status: mapped,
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
      emitOrderChange(toOrderDto(cancelled));
      return {
        success: true,
        data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: cancelled.status }
      };
    }
    return {
      success: true,
      data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: order?.status ?? null }
    };
  });
  const resolveMerchant = async (auth, merchantId) => {
    if (merchantId && isAdminRole(auth.roles)) {
      return prisma.merchant.findUnique({
        where: { id: merchantId },
        include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } }
      });
    }
    return prisma.merchant.findUnique({
      where: { userId: auth.sub },
      include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } }
    });
  };
  app.get("/v1/merchant/profile", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth, q.merchantId);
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
    const merchant = await resolveMerchant(auth, body.merchantId);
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
    const merchant = await resolveMerchant(auth, q.merchantId);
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
    const merchant = await resolveMerchant(auth, raw.merchantId);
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
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || existing.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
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
    const merchant = await resolveMerchant(auth, q.merchantId);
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
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
    }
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
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
    }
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
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
    }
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
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
    }
    if (order.fulfillmentType !== "SELF_PICKUP" || !order.selfPickupPin || body.pin !== order.selfPickupPin) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_PIN", message: "Verifikasi PIN hanya berlaku untuk order Self-Pickup dengan PIN 4-digit valid." }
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
    if (order.merchant?.wallet) {
      await ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: order.merchant.wallet.id,
        merchantNetEarningRp: order.merchantNetEarningRp,
        driverNetEarningRp: 0,
        instantRelease: config.settlementReleaseMode === "INSTANT_RELEASE"
      });
    }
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
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });
  app.get("/v1/merchant/wallet", async (request, reply) => {
    const auth = requireAuth(request, reply, ["MERCHANT", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const merchant = await resolveMerchant(auth, q.merchantId);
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
    const merchant = await resolveMerchant(auth, body.merchantId);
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
  const resolveDriver = async (auth, driverId) => {
    if (driverId && isAdminRole(auth.roles)) {
      return prisma.driver.findUnique({
        where: { id: driverId },
        include: { wallet: true, user: { select: { fullName: true, phone: true } } }
      });
    }
    return prisma.driver.findUnique({
      where: { userId: auth.sub },
      include: { wallet: true, user: { select: { fullName: true, phone: true } } }
    });
  };
  app.get("/v1/driver/profile", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth, q.driverId);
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
    const driver = await resolveDriver(auth, body.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (body.isOnline && driver.verificationStatus !== "APPROVED" && !isAdminRole(auth.roles)) {
      return reply.status(403).send({
        success: false,
        error: { code: "KYC_NOT_APPROVED", message: "Akun driver menunggu verifikasi KYC sebelum dapat online." }
      });
    }
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: { isOnline: Boolean(body.isOnline) }
    });
    if (!updated.isOnline) {
      await geo.removeDriver(updated.id);
    }
    return { success: true, data: { id: updated.id, isOnline: updated.isOnline } };
  });
  app.patch("/v1/driver/location", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const parsed = DriverLocationUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    const driver = await resolveDriver(auth, parsed.data.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const now = /* @__PURE__ */ new Date();
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: {
        lastLat: parsed.data.lat,
        lastLng: parsed.data.lng,
        lastLocationAt: now
      }
    });
    await geo.updateDriverLocation(updated.id, parsed.data.lat, parsed.data.lng);
    io.to("admin:ops").emit("driver:location", {
      driverId: updated.id,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      orderId: parsed.data.orderId
    });
    if (parsed.data.orderId) {
      io.to(`order:${parsed.data.orderId}`).emit("order:driver:location", {
        driverId: updated.id,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        orderId: parsed.data.orderId
      });
    }
    return {
      success: true,
      data: {
        driverId: updated.id,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        updatedAt: now.toISOString()
      }
    };
  });
  app.get("/v1/driver/orders", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth, q.driverId);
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
    const driver = await resolveDriver(auth);
    if (!driver) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (driver.verificationStatus !== "APPROVED" && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: "KYC_NOT_APPROVED", message: "Akun driver belum disetujui KYC." } });
    }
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
    const claimed = await prisma.order.updateMany({
      where: { id: order.id, driverId: null },
      data: { driverId: driver.id, status: "DRIVER_ASSIGNED", driverAssignedAt: /* @__PURE__ */ new Date() }
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: "ORDER_ALREADY_TAKEN", message: "Order sudah diambil driver lain." }
      });
    }
    await prisma.driver.update({ where: { id: driver.id }, data: { isBusy: true } });
    const updated = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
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
  app.post("/v1/driver/orders/:id/status", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const { id } = request.params;
    const body = request.body ?? {};
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (!isAdminRole(auth.roles)) {
      const callerDriver = await resolveDriver(auth);
      if (!callerDriver || order.driverId !== callerDriver.id) {
        return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
      }
    }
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
    const driver = await resolveDriver(auth, body.driverId ?? order.driverId ?? void 0);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    if (!isAdminRole(auth.roles) && order.driverId !== driver.id) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
    }
    try {
      assertOrderTransition(order.status, "COMPLETED", "DRIVER");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const config = await getSystemConfig();
    if (order.paymentMethod === "COD") {
      const driverCommissionRp = Math.max(0, order.deliveryFeeRp - order.driverNetEarningRp);
      try {
        await ledger.deductCodCommissionFromDeposit({
          orderId: order.id,
          driverWalletId: driver.wallet.id,
          platformDeductionRp: driverCommissionRp + order.buyerPlatformFeeRp
        });
      } catch (err) {
        return reply.status(400).send({
          success: false,
          error: { code: "INSUFFICIENT_COD_DEPOSIT", message: err.message }
        });
      }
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
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "COMPLETED",
        ...order.paymentMethod === "COD" ? { paymentStatus: "PAID", paidAt: /* @__PURE__ */ new Date() } : {},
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
    const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: { order: dto, driverWallet: updatedWallet } };
  });
  app.get("/v1/driver/wallet", async (request, reply) => {
    const auth = requireAuth(request, reply, ["DRIVER", "ADMIN", "SUPER_ADMIN"]);
    if (!auth) return;
    const q = request.query;
    const driver = await resolveDriver(auth, q.driverId);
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
    const driver = await resolveDriver(auth, body.driverId);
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
    const driver = await resolveDriver(auth, body.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    const source = body.source ?? "AVAILABLE";
    if (source !== "AVAILABLE" && !isAdminRole(auth.roles)) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "MIDTRANS_SETTLEMENT_REQUIRED",
          message: "Top-up deposit via QRIS/VA memerlukan konfirmasi pembayaran Midtrans. Gunakan transfer instan dari Saldo Tersedia (Available) di MVP ini."
        }
      });
    }
    const topUpId = request.headers["idempotency-key"] ?? randomUUID();
    try {
      await ledger.topUpDriverDeposit({
        topUpId,
        driverWalletId: driver.wallet.id,
        amountRp,
        source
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
          imageUrl: m.imageUrl,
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
    const initialImageUrl = parsed.data.imageUrl ?? parsed.data.evidencePhotoUrls[0];
    const evidencePhotoUrls = Array.from(
      /* @__PURE__ */ new Set([
        ...parsed.data.evidencePhotoUrls,
        ...parsed.data.imageUrl ? [parsed.data.imageUrl] : []
      ])
    );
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
        evidencePhotoUrls,
        messages: {
          create: {
            senderId: auth.sub,
            body: parsed.data.description,
            imageUrl: initialImageUrl,
            isAdmin: false
          }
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
      messages: created.messages.map((m) => ({
        id: m.id,
        from: "USER",
        text: m.body,
        imageUrl: m.imageUrl,
        time: "Baru saja"
      })),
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
    const text = (body.text ?? "").trim();
    const imageUrl = body.imageUrl?.trim() || void 0;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_MEDIA_URL", message: "URL gambar tidak valid." }
      });
    }
    if (!text && !imageUrl) {
      return reply.status(400).send({
        success: false,
        error: { code: "EMPTY_MESSAGE", message: "Pesan atau foto lampiran tidak boleh kosong." }
      });
    }
    const isAdmin = auth.roles.includes("ADMIN") || auth.roles.includes("SUPER_ADMIN");
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true, reporterId: true }
    });
    if (!ticket) {
      return reply.status(404).send({ success: false, error: { code: "NOT_FOUND" } });
    }
    if (!isAdmin && ticket.reporterId !== auth.sub) {
      return reply.status(403).send({ success: false, error: { code: "FORBIDDEN" } });
    }
    const created = await prisma.supportMessage.create({
      data: { ticketId: id, senderId: auth.sub, body: text, imageUrl, isAdmin }
    });
    const dto = {
      id: created.id,
      from: isAdmin ? "CS" : "USER",
      text: created.body,
      imageUrl: created.imageUrl,
      time: "Baru saja"
    };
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
      prisma.order.findMany({
        where: {
          status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] }
        },
        select: { grandTotalRp: true, platformNetRevenueRp: true, status: true }
      }),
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
    if (order.fulfillmentType === "SELF_PICKUP") {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_FULFILLMENT", message: "Order Self-Pickup tidak memerlukan driver." }
      });
    }
    try {
      assertOrderTransition(order.status, "DRIVER_ASSIGNED", "ADMIN");
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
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
    try {
      assertOrderTransition(order.status, "CANCELLED", "ADMIN");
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
    if (order.driverId) {
      await prisma.driver.update({ where: { id: order.driverId }, data: { isBusy: false } }).catch(() => {
      });
    }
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
    const parsed = SystemConfigSchema.partial().safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "VALIDATION_ERROR", details: parsed.error.flatten() }
      });
    }
    await prisma.systemConfig.update({
      where: { id: "singleton" },
      data: { ...parsed.data, updatedByAdminId: auth.sub }
    });
    await recordAudit(auth.sub, "UPDATE_SYSTEM_CONFIG", "singleton", parsed.data);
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
    const claimed = await prisma.withdrawRequest.updateMany({
      where: { id, status: "REQUESTED" },
      data: {
        status: "COMPLETED",
        externalPayoutRef: ref,
        processedByAdminId: auth.sub,
        processedAt: /* @__PURE__ */ new Date()
      }
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: "WITHDRAW_NOT_REQUESTED", message: "Withdraw sudah diproses atau tidak ditemukan." }
      });
    }
    const updated = await prisma.withdrawRequest.findUniqueOrThrow({
      where: { id },
      include: { wallet: { select: { ownerType: true } } }
    });
    await recordAudit(auth.sub, "COMPLETE_WITHDRAW", updated.withdrawCode, { transferRef: ref });
    return {
      success: true,
      data: {
        id: updated.id,
        code: updated.withdrawCode,
        walletId: updated.walletId,
        ownerName: updated.bankAccountName,
        role: updated.wallet.ownerType === "DRIVER" ? "Driver" : "UMKM",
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
    const reason = body.reason ?? "Nomor rekening tidak cocok";
    const claimed = await prisma.withdrawRequest.updateMany({
      where: { id, status: "REQUESTED" },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        processedByAdminId: auth.sub,
        processedAt: /* @__PURE__ */ new Date()
      }
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: "WITHDRAW_NOT_REQUESTED", message: "Withdraw sudah diproses sebelumnya." }
      });
    }
    const wd = await prisma.withdrawRequest.findUniqueOrThrow({ where: { id } });
    await ledger.rejectWithdrawReversal({
      withdrawRequestId: wd.id,
      walletId: wd.walletId,
      amountRp: wd.amountRp,
      reason
    });
    await recordAudit(auth.sub, "REJECT_WITHDRAW", wd.withdrawCode, { reason });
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
    const promo = await prisma.promoBanner.findFirst({
      where: {
        OR: [{ id }, { title: { startsWith: id, mode: "insensitive" } }]
      }
    });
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
      if (process.env.AUTO_SEED === "true") {
        await prisma.$connect();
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
    await new Promise((resolve) => {
      res.once("finish", resolve);
      res.once("close", resolve);
      app.server.emit("request", req, res);
    });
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
