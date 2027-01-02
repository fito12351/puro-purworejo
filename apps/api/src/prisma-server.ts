import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import type { PrismaClient, UserRole as PrismaUserRole } from '@prisma/client';
import {
  calculateOrderBreakdown,
  canUseCod,
  CreateOrderSchema,
  CreateProductSchema,
  CreateSupportTicketSchema,
  DEFAULT_SYSTEM_CONFIG,
  DriverLocationUpdateSchema,
  fetchOsrmRoute,
  GoogleAuthSchema,
  LoginEmailSchema,
  PricingQuoteSchema,
  PublicDeleteAccountRequestSchema,
  RegisterSchema,
  RouteRequestSchema,
  SystemConfigSchema,
  type OrderStatus,
  type SystemConfig,
  type UserRole,
  UpdateProductSchema,
  UploadChatPhotoSchema,
  WithdrawRequestSchema,
} from '@puro/shared';
import {
  assertOrderTransition,
  InvalidStateTransitionError,
} from './services/order-state-machine.service';
import {
  createMidtransSnapTransaction,
  fetchMidtransTransactionStatus,
  getMidtransServerKey,
  getMidtransWebhookSecrets,
  isMidtransProduction,
  mapMidtransStatusToPaymentStatus,
  matchesMidtransOrderAmount,
  type MidtransWebhookPayload,
  signMidtransWebhookPayload,
  verifyMidtransSignatureAny,
} from './services/midtrans.service';
import {
  createReverseWaChallenge,
  extractVerificationCodeFromWaText,
} from './services/reverse-wa.service';
import {
  getAuthFromRequest,
  hashPassword,
  requireAuth,
  signAccessToken,
  verifyAccessToken,
  verifyGoogleIdToken,
  verifyPassword,
} from './services/auth.service';
import { PrismaWalletLedgerService } from './services/prisma-ledger.service';
import {
  createPrivateKycPresignedUrl,
  decodeAndValidateChatPhoto,
  isSafeMediaUrl,
  uploadPublicChatPhotoToSupabase,
} from './services/storage.service';
import { DriverGeoService } from './services/redis.service';
import {
  createAgoraVoiceToken,
  MAX_FREE_MONTHLY_VOICE_SESSIONS,
  MAX_VOICE_CALL_TTL_SECONDS,
} from './services/agora.service';

async function estimateRouteDistanceMeters(
  pickup: { lat: number; lng: number },
  dropoff?: { lat: number; lng: number },
): Promise<number> {
  if (!dropoff) return 0;
  const route = await fetchOsrmRoute(pickup, dropoff, {
    osrmBaseUrl: process.env.OSRM_BASE_URL,
    timeoutMs: 2800,
  });
  return route.distanceMeters;
}

function mapCategoryLabel(category: string): string {
  switch (category) {
    case 'FOOD_BEVERAGE':
      return 'Kuliner';
    case 'GROCERY_MART':
      return 'Sembako';
    case 'SOUVENIR_CRAFT':
      return 'Oleh-Oleh';
    default:
      return 'UMKM Lokal';
  }
}

function mapServiceByCategory(category: string): 'PURO_FOOD' | 'PURO_MART' {
  return category === 'GROCERY_MART' ? 'PURO_MART' : 'PURO_FOOD';
}

export function buildPrismaServer(prisma: PrismaClient) {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test',
    bodyLimit: 3 * 1024 * 1024,
  });
  const ledger = new PrismaWalletLedgerService(prisma);
  const geo = new DriverGeoService();
  const orderIdempotency = new Map<string, unknown>();

  const allowedOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const hasExplicitCors = Boolean(allowedOrigins && allowedOrigins.length > 0);

  app.register(cors, {
    origin: hasExplicitCors ? allowedOrigins : true,
    credentials: hasExplicitCors,
  });

  app.setErrorHandler((err: unknown, _request, reply) => {
    const prismaCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (prismaCode === 'P2002') {
      return reply.status(409).send({
        success: false,
        error: { code: 'CONFLICT', message: 'Data sudah terdaftar di sistem.' },
      });
    }
    if (prismaCode === 'P2025') {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' },
      });
    }
    if (prismaCode === 'P2003') {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_REFERENCE', message: 'Referensi data tidak valid.' },
      });
    }
    const statusCode =
      typeof err === 'object' && err !== null && 'statusCode' in err
        ? Number((err as { statusCode?: unknown }).statusCode) || 500
        : 500;
    const message = err instanceof Error ? err.message : 'Internal server error';
    return reply.status(statusCode).send({
      success: false,
      error: { code: 'INTERNAL_ERROR', message },
    });
  });

  const isAdminRole = (roles: ReadonlyArray<UserRole>): boolean =>
    roles.includes('ADMIN') || roles.includes('SUPER_ADMIN');

  const io = new SocketIOServer(app.server, {
    cors: { origin: hasExplicitCors ? allowedOrigins : '*' },
  });

  io.use((socket, next) => {
    const rawAuth =
      (typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null) ??
      (typeof socket.handshake.headers.authorization === 'string' &&
      socket.handshake.headers.authorization.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice(7).trim()
        : null);
    if (!rawAuth) {
      return next(new Error('UNAUTHORIZED'));
    }
    const payload = verifyAccessToken(rawAuth);
    if (!payload) {
      return next(new Error('UNAUTHORIZED'));
    }
    socket.data.auth = payload;
    return next();
  });

  io.on('connection', (socket) => {
    const socketAuth = socket.data.auth as
      | { sub: string; roles: UserRole[]; driverId?: string | null; merchantId?: string | null }
      | undefined;

    socket.on('order:join', async (orderId: string) => {
      if (!socketAuth || typeof orderId !== 'string') return;
      if (isAdminRole(socketAuth.roles)) {
        void socket.join(`order:${orderId}`);
        return;
      }
      const order = await prisma.order
        .findFirst({
          where: { OR: [{ id: orderId }, { orderCode: orderId }] },
          select: { id: true, buyerId: true, merchantId: true, driverId: true },
        })
        .catch(() => null);
      if (
        order &&
        (order.buyerId === socketAuth.sub ||
          (socketAuth.merchantId && order.merchantId === socketAuth.merchantId) ||
          (socketAuth.driverId && order.driverId === socketAuth.driverId))
      ) {
        void socket.join(`order:${order.id}`);
      }
    });

    socket.on('support:join', async (ticketId: string) => {
      if (!socketAuth || typeof ticketId !== 'string') return;
      if (isAdminRole(socketAuth.roles)) {
        void socket.join(`ticket:${ticketId}`);
        return;
      }
      const ticket = await prisma.supportTicket
        .findUnique({ where: { id: ticketId }, select: { id: true, reporterId: true } })
        .catch(() => null);
      if (ticket && ticket.reporterId === socketAuth.sub) {
        void socket.join(`ticket:${ticket.id}`);
      }
    });

    socket.on('admin:join', () => {
      if (!socketAuth || !isAdminRole(socketAuth.roles)) return;
      void socket.join('admin:ops');
    });

    socket.on(
      'driver:location:update',
      async (payload: { orderId?: string; lat: number; lng: number }) => {
        if (!socketAuth?.driverId) return;
        if (!Number.isFinite(payload.lat) || !Number.isFinite(payload.lng)) return;
        const driverId = socketAuth.driverId;
        await geo.updateDriverLocation(driverId, payload.lat, payload.lng);
        await prisma.driver
          .update({
            where: { id: driverId },
            data: { lastLat: payload.lat, lastLng: payload.lng, lastLocationAt: new Date() },
          })
          .catch(() => {});
        const safePayload = { driverId, orderId: payload.orderId, lat: payload.lat, lng: payload.lng };
        io.to('admin:ops').emit('driver:location', safePayload);
        if (payload.orderId) {
          io.to(`order:${payload.orderId}`).emit('order:driver:location', safePayload);
        }
      },
    );
  });

  app.addHook('onClose', async () => {
    await geo.close();
  });

  const getSystemConfig = async (): Promise<SystemConfig> => {
    const row = await prisma.systemConfig.findUnique({ where: { id: 'singleton' } });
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
      settlementReleaseMode: row.settlementReleaseMode,
    };
  };

  const toOrderDto = (o: {
    id: string;
    orderCode: string;
    serviceType: 'PURO_FOOD' | 'PURO_MART' | 'PURO_KIRIM';
    fulfillmentType: 'DELIVERY' | 'SELF_PICKUP';
    paymentMethod: 'MIDTRANS_QRIS' | 'MIDTRANS_EWALLET' | 'MIDTRANS_VA' | 'COD';
    paymentStatus: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'REFUNDED';
    status: OrderStatus;
    pickupAddress: string;
    dropoffAddress: string | null;
    pickupLat?: number | null;
    pickupLng?: number | null;
    dropoffLat?: number | null;
    dropoffLng?: number | null;
    distanceMeters: number;
    itemsSubtotalRp: number;
    deliveryFeeRp: number;
    buyerPlatformFeeRp: number;
    discountRp: number;
    grandTotalRp: number;
    merchantNetEarningRp: number;
    driverNetEarningRp: number;
    platformNetRevenueRp: number;
    selfPickupPin: string | null;
    packageDescription: string | null;
    createdAt: Date;
    buyer?: { fullName: string } | null;
    merchant?: { id: string; name: string } | null;
    driver?: { id: string; user: { fullName: string } } | null;
    items?: Array<{ productNameSnapshot: string; quantity: number }>;
    payment?: { snapToken: string | null; snapRedirectUrl: string | null } | null;
  }) => {
    const merchantCommissionRp = Math.max(0, o.itemsSubtotalRp - o.merchantNetEarningRp);
    const driverCommissionRp = Math.max(0, o.deliveryFeeRp - o.driverNetEarningRp);
    const itemsSummary =
      o.items && o.items.length > 0
        ? o.items.map((it) => `${it.quantity}× ${it.productNameSnapshot}`).join(', ')
        : o.packageDescription ?? 'Paket PuroKirim';

    return {
      id: o.id,
      code: o.orderCode,
      buyerName: o.buyer?.fullName ?? 'Pembeli Puro',
      merchantId: o.merchant?.id,
      merchantName: o.merchant?.name ?? 'PuroKirim Instan',
      driverId: o.driver?.id,
      driverName: o.driver?.user.fullName,
      serviceType: o.serviceType,
      fulfillmentType: o.fulfillmentType,
      paymentMethod: o.paymentMethod,
      paymentStatus:
        o.paymentMethod === 'COD' && o.paymentStatus === 'PENDING' ? 'COD_DUE' : o.paymentStatus,
      status: o.status,
      itemsSummary,
      pickupAddress: o.pickupAddress,
      dropoffAddress: o.dropoffAddress ?? `Ambil Sendiri di ${o.merchant?.name ?? 'Toko'}`,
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
        platformNetRevenueRp: o.platformNetRevenueRp,
      },
      pickupPin: o.selfPickupPin,
      midtransSnapToken: o.payment?.snapToken ?? null,
      midtransRedirectUrl: o.payment?.snapRedirectUrl ?? null,
      createdAt: o.createdAt.toISOString(),
    };
  };

  const emitOrderChange = (order: ReturnType<typeof toOrderDto>) => {
    io.to(`order:${order.id}`).emit('order:status:changed', {
      orderId: order.id,
      orderCode: order.code,
      status: order.status,
      updatedAt: new Date().toISOString(),
    });
    io.to('admin:ops').emit('admin:order:updated', order);
  };

  const recordAudit = async (adminId: string, action: string, targetId?: string, metaJson?: unknown) => {
    await prisma.auditLog
      .create({
        data: {
          adminId,
          action,
          targetId,
          metaJson: metaJson ? (metaJson as object) : undefined,
        },
      })
      .catch(() => {});
  };

  // ==========================================================================
  // 0. HEALTH & GEOFENCE (PostGIS ST_Contains)
  // ==========================================================================
  app.get('/health', async () => {
    const zones = await prisma.geofenceZone.findMany({
      where: { isActive: true },
      select: { code: true },
    });
    return {
      success: true,
      data: {
        service: 'puro-api',
        mode: 'production-postgres',
        region: 'Kabupaten Purworejo',
        activeZones: zones.map((z) => z.code),
        midtransProduction: isMidtransProduction(),
        redisEnabled: geo.isRedisEnabled,
        timestamp: new Date().toISOString(),
      },
    };
  });

  app.get('/v1/geofence/check', async (request, reply) => {
    const q = request.query as { lat?: string; lng?: string };
    const lat = Number(q.lat ?? -7.714);
    const lng = Number(q.lng ?? 110.008);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_COORDINATES', message: 'Koordinat lat/lng tidak valid.' },
      });
    }

    const matched = await prisma.$queryRaw<
      Array<{ code: string; name: string; isActive: boolean }>
    >`
      SELECT code, name, "isActive"
      FROM "GeofenceZone"
      WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326))
      ORDER BY "isActive" DESC, wave ASC
      LIMIT 1
    `;
    const zone = matched[0];
    const inPurworejo = Boolean(zone) || (lat >= -7.9 && lat <= -7.5 && lng >= 109.75 && lng <= 110.16);

    return {
      success: true,
      data: {
        inPurworejo,
        allowedDelivery: Boolean(zone?.isActive),
        allowedSelfPickup: inPurworejo,
        zoneCode: zone?.code ?? null,
        zoneName: zone?.name ?? (inPurworejo ? 'Kabupaten Purworejo' : 'Di luar Purworejo'),
      },
    };
  });

  app.post('/v1/maps/route', async (request, reply) => {
    const parsed = RouteRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const route = await fetchOsrmRoute(parsed.data.pickup, parsed.data.dropoff, {
      osrmBaseUrl: process.env.OSRM_BASE_URL,
      timeoutMs: 3200,
    });
    return { success: true, data: route };
  });

  // ==========================================================================
  // 1. REAL PRODUCTION AUTH (JWT + BCRYPT + GOOGLE + REVERSE WA + DELETE ACCOUNT)
  // ==========================================================================
  const buildAuthResponse = async (userId: string) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { merchantProfile: true, driverProfile: true },
    });
    const roles = user.roles as UserRole[];
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles,
      merchantId: user.merchantProfile?.id ?? null,
      driverId: user.driverProfile?.id ?? null,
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
        driverId: user.driverProfile?.id ?? null,
      },
    };
  };

  app.post('/v1/auth/register', async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Data pendaftaran belum lengkap atau tidak valid.', details: parsed.error.flatten() },
      });
    }
    const data = parsed.data;
    const emailLower = data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: emailLower } });
    if (existing) {
      return reply.status(409).send({
        success: false,
        error: { code: 'EMAIL_EXISTS', message: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' },
      });
    }

    const safeRole: PrismaUserRole =
      data.role === 'MERCHANT' || data.role === 'DRIVER' ? data.role : 'BUYER';
    const passwordHash = await hashPassword(data.password);

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: emailLower,
          passwordHash,
          fullName: data.fullName,
          phone: data.phone || null,
          roles: [safeRole],
          status: 'ACTIVE',
        },
      });

      if (safeRole === 'MERCHANT') {
        const slug = `${(data.merchantName ?? data.fullName)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}-${randomUUID().slice(0, 5)}`;
        const merchant = await tx.merchant.create({
          data: {
            userId: user.id,
            zoneId: 'zone_pwr_kota',
            name: data.merchantName ?? `Warung ${data.fullName}`,
            slug,
            category: 'FOOD_BEVERAGE',
            description: 'UMKM Lokal Purworejo',
            phone: data.phone ?? '6281200000000',
            address: data.merchantAddress ?? 'Kecamatan Purworejo, Kabupaten Purworejo',
            lat: -7.714,
            lng: 110.008,
            ktpObjectKey: `kyc/merchants/${slug}/ktp.jpg`,
            storefrontObjectKey: `kyc/merchants/${slug}/storefront.jpg`,
            bankCode: 'BRI',
            bankAccountNumber: '0000000000',
            bankAccountName: data.fullName,
            verificationStatus: 'PENDING_VERIFICATION',
          },
        });
        await tx.wallet.create({
          data: { ownerType: 'MERCHANT', merchantId: merchant.id },
        });
      } else if (safeRole === 'DRIVER') {
        const plate = (data.vehiclePlate ?? `AA ${Math.floor(1000 + Math.random() * 8999)} PR`).toUpperCase();
        const driver = await tx.driver.create({
          data: {
            userId: user.id,
            vehicleBrand: data.vehicleBrand ?? 'Honda Beat',
            vehiclePlate: plate,
            vehicleColor: data.vehicleColor ?? 'Hitam',
            ktpObjectKey: `kyc/drivers/${plate.replace(/\s+/g, '_')}/ktp.jpg`,
            selfieKtpObjectKey: `kyc/drivers/${plate.replace(/\s+/g, '_')}/selfie.jpg`,
            simCObjectKey: `kyc/drivers/${plate.replace(/\s+/g, '_')}/simc.jpg`,
            stnkObjectKey: `kyc/drivers/${plate.replace(/\s+/g, '_')}/stnk.jpg`,
            vehiclePhotoObjectKey: `kyc/drivers/${plate.replace(/\s+/g, '_')}/vehicle.jpg`,
            bankCode: 'BRI',
            bankAccountNumber: '0000000000',
            bankAccountName: data.fullName,
            verificationStatus: 'PENDING_VERIFICATION',
            lastLat: -7.714,
            lastLng: 110.008,
          },
        });
        await tx.wallet.create({
          data: { ownerType: 'DRIVER', driverId: driver.id },
        });
      }

      return user;
    });

    const session = await buildAuthResponse(createdUser.id);
    return reply.status(201).send({ success: true, data: session });
  });

  app.post('/v1/auth/login-email', async (request, reply) => {
    const parsed = LoginEmailSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email dan kata sandi wajib diisi dengan benar.' },
      });
    }

    const emailLower = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: emailLower } });
    if (!user || user.status !== 'ACTIVE' || !user.passwordHash) {
      return reply.status(401).send({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak cocok.' },
      });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak cocok.' },
      });
    }

    const session = await buildAuthResponse(user.id);
    return { success: true, data: session };
  });

  app.get('/v1/auth/google/config', async (request) => {
    const envOrigin = process.env.PUBLIC_API_URL?.trim().replace(/\/+$/, '');
    const proto =
      String(request.headers['x-forwarded-proto'] ?? 'https')
        .split(',')[0]
        ?.trim() || 'https';
    const host =
      String(
        request.headers['x-forwarded-host'] ??
          request.headers.host ??
          'puro-api-purworejo.vercel.app',
      )
        .split(',')[0]
        ?.trim() || 'puro-api-purworejo.vercel.app';
    const origin = envOrigin || `${proto}://${host}`;
    return {
      success: true,
      data: {
        clientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
        callbackUrl: `${origin}/v1/auth/google/callback`,
      },
    };
  });

  app.get('/v1/auth/google/callback', async (_request, reply) => {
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
    return reply.header('Content-Type', 'text/html; charset=utf-8').send(html);
  });

  app.post('/v1/auth/google', async (request, reply) => {
    const parsed = GoogleAuthSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Payload Google Sign-In tidak valid.' },
      });
    }

    let googleProfile: { googleId?: string; email: string; fullName: string; avatarUrl?: string } | null = null;
    if (parsed.data.idToken) {
      googleProfile = await verifyGoogleIdToken(parsed.data.idToken);
      if (!googleProfile) {
        return reply.status(401).send({
          success: false,
          error: { code: 'INVALID_GOOGLE_TOKEN', message: 'Token Google Sign-In tidak valid atau kadaluarsa.' },
        });
      }
    } else if (process.env.NODE_ENV !== 'production' && !process.env.GOOGLE_CLIENT_ID && parsed.data.email) {
      // Hanya diperbolehkan di mode dev/test lokal sebelum GOOGLE_CLIENT_ID diset
      googleProfile = {
        email: parsed.data.email.toLowerCase(),
        fullName: parsed.data.fullName ?? parsed.data.email.split('@')[0] ?? 'Pengguna Puro',
      };
    } else {
      return reply.status(400).send({
        success: false,
        error: { code: 'GOOGLE_TOKEN_REQUIRED', message: 'Google idToken wajib dikirimkan.' },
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
          roles: ['BUYER'],
          status: 'ACTIVE',
        },
      });
    } else if (user.status !== 'ACTIVE') {
      return reply.status(403).send({
        success: false,
        error: { code: 'ACCOUNT_INACTIVE', message: 'Akun Anda sedang dinonaktifkan atau telah dihapus.' },
      });
    }

    const session = await buildAuthResponse(user.id);
    return { success: true, data: session };
  });

  app.get('/v1/auth/me', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      include: { merchantProfile: true, driverProfile: true },
    });
    if (!user || user.status !== 'ACTIVE') {
      return reply.status(401).send({ success: false, error: { code: 'UNAUTHORIZED', message: 'Akun tidak aktif.' } });
    }
    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        phoneVerified: Boolean(user.phoneVerifiedAt),
        roles: user.roles as UserRole[],
        isReviewerDemo: user.isReviewerDemo,
        merchantId: user.merchantProfile?.id ?? null,
        driverId: user.driverProfile?.id ?? null,
      },
    };
  });

  app.post('/v1/auth/wa-verify/request', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const challenge = createReverseWaChallenge(
      auth.sub,
      process.env.META_WA_OFFICIAL_NUMBER ?? '6281234567890',
    );
    await prisma.whatsappVerification.create({
      data: {
        userId: auth.sub,
        code: challenge.code,
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });
    return { success: true, data: challenge };
  });

  app.get('/v1/auth/wa-verify/status', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const user = await prisma.user.findUnique({ where: { id: auth.sub } });
    return {
      success: true,
      data: { phoneVerified: Boolean(user?.phoneVerifiedAt), phone: user?.phone ?? null },
    };
  });

  app.get('/v1/webhooks/meta-whatsapp', async (request, reply) => {
    const q = request.query as {
      'hub.mode'?: string;
      'hub.verify_token'?: string;
      'hub.challenge'?: string;
    };
    const expectedToken = process.env.META_WA_VERIFY_TOKEN?.trim() || 'puro-wa-verify-token';
    if (q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === expectedToken && q['hub.challenge']) {
      return reply.status(200).type('text/plain').send(q['hub.challenge']);
    }
    return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
  });

  app.post('/v1/webhooks/meta-whatsapp', async (request, reply) => {
    const metaSecret = process.env.META_APP_SECRET?.trim();
    if (metaSecret) {
      const sigHeader = String(request.headers['x-hub-signature-256'] ?? '');
      const rawBody = JSON.stringify(request.body ?? {});
      const expected = `sha256=${createHmac('sha256', metaSecret).update(rawBody).digest('hex')}`;
      const a = Buffer.from(sigHeader, 'utf8');
      const b = Buffer.from(expected, 'utf8');
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return reply.status(403).send({ success: false, error: { code: 'INVALID_META_SIGNATURE' } });
      }
    } else if (process.env.NODE_ENV === 'production') {
      return reply.status(403).send({
        success: false,
        error: { code: 'META_SECRET_REQUIRED', message: 'META_APP_SECRET wajib diset di production.' },
      });
    }

    const raw = (request.body ?? {}) as {
      text?: string;
      from?: string;
      entry?: Array<{
        changes?: Array<{
          value?: {
            messages?: Array<{ from?: string; text?: { body?: string } }>;
          };
        }>;
      }>;
    };
    const metaMsg = raw.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const incomingText = metaMsg?.text?.body ?? raw.text;
    const incomingFrom = metaMsg?.from ?? raw.from;

    const code = incomingText ? extractVerificationCodeFromWaText(incomingText) : null;
    if (code) {
      const challenge = await prisma.whatsappVerification.findUnique({ where: { code } });
      if (challenge && !challenge.verifiedAt && challenge.expiresAt > new Date()) {
        const phoneTaken = incomingFrom
          ? await prisma.user.findFirst({
              where: { phone: incomingFrom, id: { not: challenge.userId } },
              select: { id: true },
            })
          : null;
        if (phoneTaken) {
          return reply.status(409).send({
            success: false,
            error: { code: 'PHONE_ALREADY_USED', message: 'Nomor WhatsApp sudah terhubung ke akun lain.' },
          });
        }
        await prisma.$transaction([
          prisma.whatsappVerification.update({
            where: { id: challenge.id },
            data: { verifiedAt: new Date(), targetPhone: incomingFrom ?? null },
          }),
          prisma.user.update({
            where: { id: challenge.userId },
            data: {
              phoneVerifiedAt: new Date(),
              ...(incomingFrom ? { phone: incomingFrom } : {}),
            },
          }),
        ]);
      }
    }
    return {
      success: true,
      data: { verified: Boolean(code), matchedCode: code, senderPhone: incomingFrom ?? null },
    };
  });

  app.post('/v1/users/delete-request', async (request, reply) => {
    const parsed = PublicDeleteAccountRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const { identifier, role, reason } = parsed.data;
    const matchedUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { phone: identifier }],
      },
      select: { id: true },
    });
    const fallbackAdmin = matchedUser
      ? null
      : await prisma.user.findFirst({ select: { id: true } });
    const reporterId = matchedUser?.id ?? fallbackAdmin?.id;
    const ticketCode = `DEL-${Date.now().toString().slice(-6)}`;
    if (reporterId) {
      await prisma.supportTicket.create({
        data: {
          ticketCode,
          reporterId,
          reporterRole: role,
          category: 'ACCOUNT_KYC',
          priority: 'HIGH',
          subject: `Permintaan Hapus Akun Web (${role}): ${identifier}`,
          description: reason?.trim() || `Permintaan penghapusan akun dari formulir web publik untuk ${identifier}.`,
          status: 'OPEN',
        },
      });
    }
    return reply.status(201).send({
      success: true,
      data: {
        ticketCode,
        status: 'RECEIVED',
        message: 'Permintaan penghapusan akun telah dicatat. Tim CS Puro akan memverifikasi maksimal 1x24 jam kerja.',
      },
    });
  });

  app.delete('/v1/users/me', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const activeOrderCount = await prisma.order.count({
      where: {
        OR: [{ buyerId: auth.sub }, { driver: { userId: auth.sub } }],
        status: {
          in: [
            'PENDING_PAYMENT',
            'WAITING_MERCHANT',
            'MERCHANT_PREPARING',
            'READY_FOR_PICKUP',
            'SEARCHING_DRIVER',
            'NEEDS_ADMIN_DISPATCH',
            'DRIVER_ASSIGNED',
            'DRIVER_AT_PICKUP',
            'ON_DELIVERY',
          ],
        },
      },
    });
    if (activeOrderCount > 0) {
      return reply.status(409).send({
        success: false,
        error: {
          code: 'ACTIVE_ORDERS_EXIST',
          message: 'Selesaikan semua pesanan aktif sebelum menghapus akun.',
        },
      });
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: auth.sub },
        data: {
          fullName: 'Akun Dihapus',
          email: `deleted-${auth.sub}@anonymized.puro.id`,
          phone: null,
          passwordHash: null,
          googleId: null,
          status: 'DELETED',
          deletedAt: new Date(),
        },
      }),
      prisma.driver.updateMany({
        where: { userId: auth.sub },
        data: { isOnline: false, isBusy: false },
      }),
      prisma.merchant.updateMany({
        where: { userId: auth.sub },
        data: { isOpen: false },
      }),
    ]);
    return {
      success: true,
      data: {
        deleted: true,
        message: 'Data pribadi telah dianonimkan; catatan akuntansi anonim disimpan untuk audit.',
      },
    };
  });

  // ==========================================================================
  // 2. PRICING QUOTE, CATALOG & ORDERS
  // ==========================================================================
  app.post('/v1/pricing/quote', async (request, reply) => {
    const parsed = PricingQuoteSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const config = await getSystemConfig();
    const distanceMeters =
      parsed.data.fulfillmentType === 'SELF_PICKUP'
        ? 0
        : await estimateRouteDistanceMeters(parsed.data.pickup, parsed.data.dropoff);

    const breakdown = calculateOrderBreakdown({
      serviceType: parsed.data.serviceType,
      fulfillmentType: parsed.data.fulfillmentType,
      itemsSubtotalRp: parsed.data.itemsSubtotalRp,
      distanceMeters,
      config,
    });

    const auth = getAuthFromRequest(request);
    const buyer = auth ? await prisma.user.findUnique({ where: { id: auth.sub } }) : null;
    const codCheck = canUseCod({
      fulfillmentType: parsed.data.fulfillmentType,
      grandTotalRp: breakdown.grandTotalRp,
      phoneVerified: buyer ? Boolean(buyer.phoneVerifiedAt) : true,
      codBlocked: Boolean(buyer?.codBlocked),
      config,
    });

    return {
      success: true,
      data: {
        distanceMeters,
        breakdown,
        codEligible: codCheck.allowed,
        codReason: codCheck.reason ?? null,
      },
    };
  });

  app.get('/v1/home', async () => {
    const [zones, promos, merchants] = await Promise.all([
      prisma.geofenceZone.findMany({ where: { isActive: true }, orderBy: { wave: 'asc' } }),
      prisma.promoBanner.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
      prisma.merchant.findMany({
        where: { verificationStatus: 'APPROVED', isOpen: true },
        include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
        orderBy: [{ isOpen: 'desc' }, { ratingAvg: 'desc' }],
      }),
    ]);

    return {
      success: true,
      data: {
        activeZones: zones.map((z) => z.name),
        promos: promos.map((p) => ({
          id: p.id,
          code: p.title.split(' ')[0] ?? 'PROMO',
          title: p.title,
          active: p.isActive,
        })),
        merchants: merchants.map((m) => ({
          id: m.id,
          name: m.name,
          owner: m.user.fullName,
          service: mapServiceByCategory(m.category),
          category: mapCategoryLabel(m.category),
          tagline: m.description ?? 'UMKM Lokal Purworejo',
          address: m.address,
          district: m.zone?.name ?? 'Purworejo',
          lat: m.lat,
          lng: m.lng,
          rating: m.ratingAvg,
          reviewCount: m.ratingCount,
          isOpen: m.isOpen,
          selfPickup: m.supportsSelfPickup,
          openHours: '08:00 - 21:00',
        })),
      },
    };
  });

  app.get('/v1/merchants', async (request) => {
    const q = request.query as { search?: string; category?: string; selfPickupOnly?: string };
    const merchants = await prisma.merchant.findMany({
      where: {
        verificationStatus: 'APPROVED',
        isOpen: true,
        ...(q.selfPickupOnly === 'true' ? { supportsSelfPickup: true } : {}),
        ...(q.search
          ? {
              OR: [
                { name: { contains: q.search, mode: 'insensitive' } },
                { description: { contains: q.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
      orderBy: [{ isOpen: 'desc' }, { ratingAvg: 'desc' }],
    });

    const mapped = merchants
      .map((m) => ({
        id: m.id,
        name: m.name,
        owner: m.user.fullName,
        service: mapServiceByCategory(m.category),
        category: mapCategoryLabel(m.category),
        tagline: m.description ?? 'UMKM Lokal Purworejo',
        address: m.address,
        district: m.zone?.name ?? 'Purworejo',
        lat: m.lat,
        lng: m.lng,
        rating: m.ratingAvg,
        reviewCount: m.ratingCount,
        isOpen: m.isOpen,
        selfPickup: m.supportsSelfPickup,
        openHours: '08:00 - 21:00',
      }))
      .filter((m) => !q.category || q.category === 'Semua' || m.category === q.category);

    return { success: true, data: mapped };
  });

  app.get('/v1/merchants/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const merchant = await prisma.merchant.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true } },
        zone: { select: { name: true } },
        products: { where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!merchant) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Toko UMKM tidak ditemukan.' },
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
          tagline: merchant.description ?? 'UMKM Lokal Purworejo',
          address: merchant.address,
          district: merchant.zone?.name ?? 'Purworejo',
          lat: merchant.lat,
          lng: merchant.lng,
          rating: merchant.ratingAvg,
          reviewCount: merchant.ratingCount,
          isOpen: merchant.isOpen,
          selfPickup: merchant.supportsSelfPickup,
          openHours: '08:00 - 21:00',
        },
        products: merchant.products.map((p) => ({
          id: p.id,
          merchantId: p.merchantId,
          name: p.name,
          category: p.categoryName,
          description: p.description ?? '',
          priceRp: p.priceRp,
          available: p.isAvailable,
          soldToday: 0,
          imageUrl: p.imageUrl,
        })),
      },
    };
  });

  app.get('/v1/orders', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const isAdmin = auth.roles.includes('ADMIN') || auth.roles.includes('SUPER_ADMIN');
    const orders = await prisma.order.findMany({
      where: isAdmin ? undefined : { buyerId: auth.sub },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { success: true, data: orders.map(toOrderDto) };
  });

  app.get('/v1/orders/:id', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    if (!order) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' },
      });
    }
    return { success: true, data: toOrderDto(order) };
  });

  app.post('/v1/orders', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const rawIdemKey = request.headers['idempotency-key'] as string | undefined;
    const idemKey = rawIdemKey ? `${auth.sub}:${rawIdemKey}` : undefined;
    if (idemKey && orderIdempotency.has(idemKey)) {
      return reply.status(200).send({ success: true, data: orderIdempotency.get(idemKey) });
    }

    const parsed = CreateOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }

    const data = parsed.data;
    const [buyer, config] = await Promise.all([
      prisma.user.findUnique({ where: { id: auth.sub } }),
      getSystemConfig(),
    ]);
    if (!buyer || buyer.status !== 'ACTIVE') {
      return reply.status(401).send({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Akun tidak aktif.' },
      });
    }

    const merchant =
      data.serviceType === 'PURO_KIRIM'
        ? null
        : data.merchantId
          ? await prisma.merchant.findUnique({ where: { id: data.merchantId } })
          : await prisma.merchant.findFirst({ where: { verificationStatus: 'APPROVED', isOpen: true } });

    if (data.serviceType !== 'PURO_KIRIM' && !merchant) {
      return reply.status(404).send({
        success: false,
        error: { code: 'MERCHANT_NOT_FOUND', message: 'Toko UMKM tidak ditemukan atau belum aktif.' },
      });
    }

    // Validasi PostGIS Geofence pada alamat antar (WAJIB zona aktif untuk DELIVERY)
    if (data.fulfillmentType === 'DELIVERY' && data.dropoff) {
      const zoneHit = await prisma.$queryRaw<Array<{ code: string; isActive: boolean }>>`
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
            code: 'OUTSIDE_ACTIVE_ZONE',
            message: 'Alamat antar berada di luar zona layanan aktif Kabupaten Purworejo.',
          },
        });
      }
    }

    let itemsSubtotalRp = 0;
    const orderItemsToCreate: Array<{
      productId: string;
      productNameSnapshot: string;
      unitPriceRp: number;
      quantity: number;
      subtotalRp: number;
      notes?: string;
    }> = [];

    if (data.items && data.items.length > 0 && merchant) {
      const products = await prisma.product.findMany({
        where: {
          id: { in: data.items.map((i) => i.productId) },
          merchantId: merchant.id,
          isAvailable: true,
          deletedAt: null,
        },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const item of data.items) {
        const prod = productMap.get(item.productId);
        if (!prod) {
          return reply.status(400).send({
            success: false,
            error: {
              code: 'INVALID_PRODUCT',
              message: `Menu (${item.productId}) tidak tersedia atau bukan milik toko ini.`,
            },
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
          notes: item.notes,
        });
      }
    }

    if (data.serviceType !== 'PURO_KIRIM' && orderItemsToCreate.length === 0) {
      return reply.status(400).send({
        success: false,
        error: { code: 'EMPTY_CART', message: 'Minimal pilih 1 menu yang tersedia untuk memesan.' },
      });
    }

    const pickupLat = data.pickup?.lat ?? merchant?.lat ?? -7.7139;
    const pickupLng = data.pickup?.lng ?? merchant?.lng ?? 110.0086;
    const dropoffLat = data.dropoff?.lat ?? -7.716;
    const dropoffLng = data.dropoff?.lng ?? 110.011;

    const distanceMeters =
      data.fulfillmentType === 'SELF_PICKUP'
        ? 0
        : await estimateRouteDistanceMeters(
            { lat: pickupLat, lng: pickupLng },
            { lat: dropoffLat, lng: dropoffLng },
          );

    let breakdown: ReturnType<typeof calculateOrderBreakdown>;
    try {
      breakdown = calculateOrderBreakdown({
        serviceType: data.serviceType,
        fulfillmentType: data.fulfillmentType,
        itemsSubtotalRp,
        distanceMeters,
        config,
      });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'PRICING_ERROR', message: (err as Error).message },
      });
    }

    if (data.paymentMethod === 'COD') {
      const codCheck = canUseCod({
        fulfillmentType: data.fulfillmentType,
        grandTotalRp: breakdown.grandTotalRp,
        phoneVerified: Boolean(buyer.phoneVerifiedAt) || buyer.isReviewerDemo,
        codBlocked: buyer.codBlocked,
        config,
      });
      if (!codCheck.allowed) {
        return reply.status(400).send({
          success: false,
          error: { code: 'COD_NOT_ALLOWED', message: codCheck.reason },
        });
      }
    }

    const orderCode = `PURO-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const initialStatus: OrderStatus =
      data.paymentMethod === 'COD'
        ? data.serviceType === 'PURO_KIRIM'
          ? 'SEARCHING_DRIVER'
          : 'WAITING_MERCHANT'
        : 'PENDING_PAYMENT';

    let snapToken: string | null = null;
    let snapRedirectUrl: string | null = null;
    if (data.paymentMethod !== 'COD') {
      const snap = await createMidtransSnapTransaction({
        orderCode,
        grossAmountRp: breakdown.grandTotalRp,
        customerName: buyer.fullName,
        customerEmail: buyer.email,
        customerPhone: buyer.phone,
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
        pickupContactPhone: data.pickupContactPhone ?? merchant?.phone ?? buyer.phone ?? '6281200000000',
        pickupAddress: data.pickupAddress ?? merchant?.address ?? 'Purworejo Kota',
        pickupLat,
        pickupLng,
        dropoffContactName:
          data.fulfillmentType === 'SELF_PICKUP' ? null : (data.dropoffContactName ?? buyer.fullName),
        dropoffContactPhone:
          data.fulfillmentType === 'SELF_PICKUP' ? null : (data.dropoffContactPhone ?? buyer.phone ?? '6281200000000'),
        dropoffAddress:
          data.fulfillmentType === 'SELF_PICKUP'
            ? null
            : (data.dropoffAddress ?? 'Jl. Ahmad Yani No. 14, Sindurjan, Purworejo'),
        dropoffLat: data.fulfillmentType === 'SELF_PICKUP' ? null : dropoffLat,
        dropoffLng: data.fulfillmentType === 'SELF_PICKUP' ? null : dropoffLng,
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
        paymentStatus: 'PENDING',
        items: orderItemsToCreate.length > 0 ? { create: orderItemsToCreate } : undefined,
        payment:
          data.paymentMethod !== 'COD'
            ? {
                create: {
                  midtransOrderId: orderCode,
                  snapToken,
                  snapRedirectUrl,
                  paymentType: data.paymentMethod.toLowerCase(),
                  grossAmountRp: breakdown.grandTotalRp,
                  status: 'PENDING',
                },
              }
            : undefined,
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });

    const dto = toOrderDto(created);
    if (idemKey) orderIdempotency.set(idemKey, dto);
    emitOrderChange(dto);
    return reply.status(201).send({ success: true, data: dto });
  });

  // Sandbox helper: hanya aktif jika MIDTRANS_IS_PRODUCTION !== 'true'
  app.post('/v1/orders/:id/sandbox-pay', async (request, reply) => {
    if (isMidtransProduction()) {
      return reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN_IN_PRODUCTION', message: 'Simulasi bayar nonaktif di Midtrans Production.' },
      });
    }
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
    });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } });
    }
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Anda tidak berhak membayar order ini.' } });
    }
    const gross = `${order.grandTotalRp}.00`;
    const serverKey = getMidtransWebhookSecrets()[0] ?? getMidtransServerKey();
    const signature_key = signMidtransWebhookPayload({
      orderId: order.orderCode,
      statusCode: '200',
      grossAmount: gross,
      serverKey,
    });
    const res = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/midtrans',
      payload: {
        order_id: order.orderCode,
        status_code: '200',
        gross_amount: gross,
        signature_key,
        transaction_status: 'settlement',
        payment_type: 'qris',
      },
    });
    return reply.status(res.statusCode).send(res.json());
  });

  app.post('/v1/orders/:id/sync-payment', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' } });
    }
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
    }
    if (order.paymentStatus === 'PAID' || order.paymentMethod === 'COD') {
      return {
        success: true,
        data: {
          orderId: order.id,
          paymentStatus: order.paymentStatus,
          orderStatus: order.status,
          syncedFromMidtrans: false,
        },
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
          syncedFromMidtrans: false,
        },
      };
    }

    const mapped = mapMidtransStatusToPaymentStatus(remote.transaction_status, remote.fraud_status);
    if (mapped === 'PAID') {
      if (!matchesMidtransOrderAmount(remote, order.grandTotalRp)) {
        return reply.status(400).send({
          success: false,
          error: { code: 'AMOUNT_MISMATCH', message: 'Nominal status Midtrans tidak cocok dengan total order.' },
        });
      }
      const nextStatus: OrderStatus =
        order.status === 'PENDING_PAYMENT'
          ? order.serviceType === 'PURO_KIRIM'
            ? 'SEARCHING_DRIVER'
            : 'WAITING_MERCHANT'
          : (order.status as OrderStatus);
      if (order.status === 'PENDING_PAYMENT') {
        assertOrderTransition(order.status as OrderStatus, nextStatus, 'ADMIN');
      }
      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: { id: order.id, paymentStatus: { not: 'PAID' } },
          data: { paymentStatus: 'PAID', paidAt: new Date(), status: nextStatus },
        });
        if (claimed.count === 0) return null;
        if (order.payment) {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: {
              status: 'PAID',
              paidAt: new Date(),
              midtransTransactionId: remote.transaction_id ?? undefined,
              paymentType: remote.payment_type ?? undefined,
              rawWebhookPayloadJson: remote as unknown as object,
            },
          });
        }
        return tx.order.findUniqueOrThrow({
          where: { id: order.id },
          include: {
            buyer: { select: { fullName: true } },
            merchant: { select: { id: true, name: true } },
            driver: { select: { id: true, user: { select: { fullName: true } } } },
            items: true,
            payment: true,
          },
        });
      });
      if (updated) {
        emitOrderChange(toOrderDto(updated));
        return {
          success: true,
          data: {
            orderId: updated.id,
            paymentStatus: 'PAID',
            orderStatus: updated.status,
            syncedFromMidtrans: true,
          },
        };
      }
    }

    if ((mapped === 'EXPIRED' || mapped === 'FAILED') && order.status === 'PENDING_PAYMENT') {
      const cancelled = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: mapped,
          status: 'CANCELLED',
          cancelReason: mapped === 'EXPIRED' ? 'Pembayaran Midtrans kedaluwarsa' : 'Pembayaran ditolak/dibatalkan',
          cancelledBy: 'ADMIN',
          cancelledAt: new Date(),
          payment: order.payment
            ? {
                update: {
                  status: mapped,
                  rawWebhookPayloadJson: remote as unknown as object,
                },
              }
            : undefined,
        },
        include: {
          buyer: { select: { fullName: true } },
          merchant: { select: { id: true, name: true } },
          driver: { select: { id: true, user: { select: { fullName: true } } } },
          items: true,
          payment: true,
        },
      });
      emitOrderChange(toOrderDto(cancelled));
      return {
        success: true,
        data: {
          orderId: cancelled.id,
          paymentStatus: mapped,
          orderStatus: cancelled.status,
          syncedFromMidtrans: true,
        },
      };
    }

    return {
      success: true,
      data: {
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        orderStatus: order.status,
        syncedFromMidtrans: true,
      },
    };
  });

  app.post('/v1/orders/:id/cancel', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    }
    if (order.buyerId !== auth.sub && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Anda tidak berhak membatalkan order ini.' } });
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'CANCELLED', 'BUYER');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      throw err;
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancelReason: 'Dibatalkan pembeli',
        cancelledBy: 'BUYER',
        cancelledAt: new Date(),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.get('/v1/orders/:id/chat', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      select: { id: true, buyerId: true, merchantId: true, driverId: true },
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const canView =
      isAdminRole(auth.roles) ||
      order.buyerId === auth.sub ||
      (auth.merchantId && order.merchantId === auth.merchantId) ||
      (auth.driverId && order.driverId === auth.driverId);
    if (!canView) return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });

    const messages = await prisma.chatMessage.findMany({
      where: { orderId: order.id },
      include: { sender: { select: { fullName: true, roles: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return {
      success: true,
      data: messages.map((m) => ({
        id: m.id,
        orderId: m.orderId,
        senderRole: (m.sender.roles[0] ?? 'BUYER') as 'BUYER' | 'MERCHANT' | 'DRIVER' | 'ADMIN',
        senderName: m.sender.fullName,
        body: m.body,
        imageUrl: m.imageUrl,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  });

  app.post('/v1/uploads/chat-photo', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;

    const parsed = UploadChatPhotoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'INVALID_UPLOAD_PAYLOAD',
          message: 'Format upload foto tidak valid (maks 1,5 MB, JPG/PNG/WebP).',
          details: parsed.error.flatten(),
        },
      });
    }

    let decoded: ReturnType<typeof decodeAndValidateChatPhoto>;
    try {
      decoded = decodeAndValidateChatPhoto(parsed.data.base64Data, parsed.data.mimeType);
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_IMAGE', message: (err as Error).message },
      });
    }

    const mediaId = `cm_${randomUUID().replace(/-/g, '')}`;
    const objectKey = `chat/${parsed.data.scope.toLowerCase()}/${mediaId}.${decoded.extension}`;
    const supabasePublicUrl = await uploadPublicChatPhotoToSupabase(
      objectKey,
      decoded.buffer,
      decoded.mimeType,
    );

    if (supabasePublicUrl) {
      return reply.status(201).send({
        success: true,
        data: {
          id: mediaId,
          url: supabasePublicUrl,
          mimeType: decoded.mimeType,
          byteSize: decoded.byteSize,
        },
      });
    }

    await prisma.chatMedia.create({
      data: {
        id: mediaId,
        uploaderId: auth.sub,
        scope: parsed.data.scope,
        mimeType: decoded.mimeType,
        byteSize: decoded.byteSize,
        data: new Uint8Array(decoded.buffer),
      },
    });

    const envOrigin = process.env.PUBLIC_API_URL?.trim().replace(/\/+$/, '');
    const proto =
      String(request.headers['x-forwarded-proto'] ?? 'https')
        .split(',')[0]
        ?.trim() || 'https';
    const host =
      String(
        request.headers['x-forwarded-host'] ??
          request.headers.host ??
          'puro-api-purworejo.vercel.app',
      )
        .split(',')[0]
        ?.trim() || 'puro-api-purworejo.vercel.app';
    const origin = envOrigin || `${proto}://${host}`;

    return reply.status(201).send({
      success: true,
      data: {
        id: mediaId,
        url: `${origin}/v1/media/chat/${mediaId}`,
        mimeType: decoded.mimeType,
        byteSize: decoded.byteSize,
      },
    });
  });

  app.get('/v1/media/chat/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_MEDIA_ID' } });
    }
    const media = await prisma.chatMedia.findUnique({ where: { id } });
    if (!media) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    }
    return reply
      .header('Content-Type', media.mimeType)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .header('X-Content-Type-Options', 'nosniff')
      .send(Buffer.from(media.data));
  });

  app.post('/v1/orders/:id/chat', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { body?: string; imageUrl?: string; channel?: string };
    const text = (body.body ?? '').trim();
    const imageUrl = body.imageUrl?.trim() || undefined;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_MEDIA_URL', message: 'URL gambar tidak valid.' },
      });
    }
    if (!text && !imageUrl) {
      return reply.status(400).send({ success: false, error: { code: 'EMPTY_MESSAGE', message: 'Pesan tidak boleh kosong.' } });
    }
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      select: { id: true, buyerId: true, merchantId: true, driverId: true },
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const canSend =
      isAdminRole(auth.roles) ||
      order.buyerId === auth.sub ||
      (auth.merchantId && order.merchantId === auth.merchantId) ||
      (auth.driverId && order.driverId === auth.driverId);
    if (!canSend) return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });

    const created = await prisma.chatMessage.create({
      data: {
        orderId: order.id,
        senderId: auth.sub,
        channel: body.channel ?? 'BUYER_DRIVER',
        body: text,
        imageUrl,
      },
      include: { sender: { select: { fullName: true, roles: true } } },
    });
    const dto = {
      id: created.id,
      orderId: created.orderId,
      senderRole: (created.sender.roles[0] ?? 'BUYER') as 'BUYER' | 'MERCHANT' | 'DRIVER' | 'ADMIN',
      senderName: created.sender.fullName,
      body: created.body,
      imageUrl: created.imageUrl,
      createdAt: created.createdAt.toISOString(),
    };
    io.to(`order:${order.id}`).emit('chat:message', dto);
    return { success: true, data: dto };
  });

  app.post('/v1/orders/:id/voice-token', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as {
      notifyPeer?: boolean;
      targetRole?: 'BUYER' | 'DRIVER' | 'MERCHANT';
    };

    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: {
        buyer: { select: { id: true, fullName: true } },
        merchant: { select: { id: true, name: true, userId: true } },
        driver: { select: { id: true, user: { select: { id: true, fullName: true } } } },
      },
    });
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Pesanan tidak ditemukan.' } });
    }
    const isBuyer = order.buyerId === auth.sub;
    const isMerchant = Boolean(auth.merchantId && order.merchantId === auth.merchantId);
    const isDriver = Boolean(auth.driverId && order.driverId === auth.driverId);
    if (!isAdminRole(auth.roles) && !isBuyer && !isMerchant && !isDriver) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN', message: 'Akses panggilan ditolak.' } });
    }
    if (order.status === 'CANCELLED') {
      return reply.status(400).send({
        success: false,
        error: { code: 'ORDER_CANCELLED', message: 'Panggilan tidak tersedia untuk pesanan yang dibatalkan.' },
      });
    }

    // Preventive monthly quota guard: guarantee usage stays safely below Agora's 10,000 free min/mo
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const monthlySessions = await prisma.chatMessage.count({
      where: {
        channel: 'VOICE_CALL',
        createdAt: { gte: monthStart },
      },
    });
    if (monthlySessions >= MAX_FREE_MONTHLY_VOICE_SESSIONS) {
      return reply.status(429).send({
        success: false,
        error: {
          code: 'VOICE_QUOTA_PROTECTED',
          message:
            'Batas aman kuota telepon gratis bulan ini tercapai (proteksi Rp0). Silakan lanjutkan komunikasi via Chat In-App.',
        },
      });
    }

    let voice: ReturnType<typeof createAgoraVoiceToken>;
    try {
      voice = createAgoraVoiceToken({
        orderId: order.id,
        userId: auth.sub,
        ttlSeconds: MAX_VOICE_CALL_TTL_SECONDS,
      });
    } catch (err) {
      return reply.status(503).send({
        success: false,
        error: { code: 'VOICE_UNAVAILABLE', message: (err as Error).message },
      });
    }

    let peerName = order.buyer.fullName;
    let peerRole: 'BUYER' | 'DRIVER' | 'MERCHANT' | 'ADMIN' = 'BUYER';
    if (isBuyer) {
      if (body.targetRole === 'MERCHANT' || (!order.driver && order.merchant)) {
        peerName = order.merchant?.name ?? 'Mitra UMKM Puro';
        peerRole = 'MERCHANT';
      } else {
        peerName = order.driver?.user.fullName ?? 'Mitra PuroDriver';
        peerRole = 'DRIVER';
      }
    } else if (isDriver) {
      peerName = body.targetRole === 'MERCHANT' && order.merchant ? order.merchant.name : order.buyer.fullName;
      peerRole = body.targetRole === 'MERCHANT' && order.merchant ? 'MERCHANT' : 'BUYER';
    } else if (isMerchant) {
      peerName = order.buyer.fullName;
      peerRole = 'BUYER';
    }

    if (body.notifyPeer !== false) {
      const callerLabel = isDriver
        ? 'Driver'
        : isMerchant
          ? (order.merchant?.name ?? 'Mitra UMKM')
          : 'Pembeli';
      const ringMsg = await prisma.chatMessage
        .create({
          data: {
            orderId: order.id,
            senderId: auth.sub,
            channel: 'VOICE_CALL',
            body: `📞 ${callerLabel} memulai panggilan suara Puro — ketuk ikon Telepon di kanan atas untuk bergabung.`,
          },
          include: { sender: { select: { fullName: true, roles: true } } },
        })
        .catch(() => null);
      if (ringMsg) {
        io.to(`order:${order.id}`).emit('voice:ring', {
          orderId: order.id,
          orderCode: order.orderCode,
          callerName: ringMsg.sender.fullName,
          channelName: voice.channelName,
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
        peerRole,
      },
    };
  });

  // ==========================================================================
  // 3. MIDTRANS WEBHOOK (SHA-512 VERIFIED & IDEMPOTENT)
  // ==========================================================================
  app.post('/v1/webhooks/midtrans', async (request, reply) => {
    const payload = request.body as MidtransWebhookPayload;
    if (!verifyMidtransSignatureAny(payload, getMidtransWebhookSecrets())) {
      return reply.status(403).send({
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'Signature SHA-512 Midtrans tidak valid.' },
      });
    }

    const mapped = mapMidtransStatusToPaymentStatus(
      payload.transaction_status,
      payload.fraud_status,
    );

    const order = await prisma.order.findFirst({
      where: { OR: [{ id: payload.order_id }, { orderCode: payload.order_id }] },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });

    if (order && mapped === 'PAID' && order.paymentStatus !== 'PAID') {
      if (!matchesMidtransOrderAmount(payload, order.grandTotalRp)) {
        return reply.status(400).send({
          success: false,
          error: { code: 'AMOUNT_MISMATCH', message: 'Nominal webhook Midtrans tidak cocok dengan total order.' },
        });
      }

      const nextStatus: OrderStatus =
        order.status === 'PENDING_PAYMENT'
          ? order.serviceType === 'PURO_KIRIM'
            ? 'SEARCHING_DRIVER'
            : 'WAITING_MERCHANT'
          : (order.status as OrderStatus);

      if (order.status === 'PENDING_PAYMENT') {
        assertOrderTransition(order.status as OrderStatus, nextStatus, 'ADMIN');
      }

      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: { id: order.id, paymentStatus: { not: 'PAID' } },
          data: {
            paymentStatus: 'PAID',
            paidAt: new Date(),
            status: nextStatus,
          },
        });
        if (claimed.count === 0) return null;
        if (order.payment) {
          await tx.payment.update({
            where: { id: order.payment.id },
            data: {
              status: 'PAID',
              paidAt: new Date(),
              midtransTransactionId: payload.transaction_id ?? undefined,
              paymentType: payload.payment_type ?? undefined,
              rawWebhookPayloadJson: payload as unknown as object,
            },
          });
        }
        return tx.order.findUniqueOrThrow({
          where: { id: order.id },
          include: {
            buyer: { select: { fullName: true } },
            merchant: { select: { id: true, name: true } },
            driver: { select: { id: true, user: { select: { fullName: true } } } },
            items: true,
            payment: true,
          },
        });
      });

      if (updated) {
        emitOrderChange(toOrderDto(updated));
        return {
          success: true,
          data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: updated.status },
        };
      }
    }

    if (order && (mapped === 'EXPIRED' || mapped === 'FAILED') && order.status === 'PENDING_PAYMENT') {
      const cancelled = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: mapped,
          status: 'CANCELLED',
          cancelReason: mapped === 'EXPIRED' ? 'Pembayaran Midtrans kedaluwarsa' : 'Pembayaran ditolak/dibatalkan',
          cancelledBy: 'ADMIN',
          cancelledAt: new Date(),
          payment: order.payment
            ? {
                update: {
                  status: mapped,
                  rawWebhookPayloadJson: payload as unknown as object,
                },
              }
            : undefined,
        },
        include: {
          buyer: { select: { fullName: true } },
          merchant: { select: { id: true, name: true } },
          driver: { select: { id: true, user: { select: { fullName: true } } } },
          items: true,
          payment: true,
        },
      });
      emitOrderChange(toOrderDto(cancelled));
      return {
        success: true,
        data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: cancelled.status },
      };
    }

    return {
      success: true,
      data: { orderId: payload.order_id, paymentStatus: mapped, orderStatus: order?.status ?? null },
    };
  });

  // ==========================================================================
  // 4. MERCHANT APP ENDPOINTS (PuroMitra)
  // ==========================================================================
  const resolveMerchant = async (
    auth: { sub: string; roles: ReadonlyArray<UserRole> },
    merchantId?: string,
  ) => {
    if (merchantId && isAdminRole(auth.roles)) {
      return prisma.merchant.findUnique({
        where: { id: merchantId },
        include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } },
      });
    }
    return prisma.merchant.findUnique({
      where: { userId: auth.sub },
      include: { wallet: true, user: { select: { fullName: true } }, zone: { select: { name: true } } },
    });
  };

  app.get('/v1/merchant/profile', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { merchantId?: string };
    const merchant = await resolveMerchant(auth, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Profil UMKM tidak ditemukan.' } });
    return {
      success: true,
      data: {
        id: merchant.id,
        name: merchant.name,
        owner: merchant.user.fullName,
        service: mapServiceByCategory(merchant.category),
        category: mapCategoryLabel(merchant.category),
        tagline: merchant.description ?? '',
        address: merchant.address,
        district: merchant.zone?.name ?? 'Purworejo',
        lat: merchant.lat,
        lng: merchant.lng,
        rating: merchant.ratingAvg,
        reviewCount: merchant.ratingCount,
        isOpen: merchant.isOpen,
        selfPickup: merchant.supportsSelfPickup,
        openHours: '08:00 - 21:00',
        verificationStatus: merchant.verificationStatus,
        bankCode: merchant.bankCode,
        bankAccountNumber: merchant.bankAccountNumber,
        bankAccountName: merchant.bankAccountName,
      },
    };
  });

  app.patch('/v1/merchant/profile', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const body = (request.body ?? {}) as { merchantId?: string; isOpen?: boolean };
    const merchant = await resolveMerchant(auth, body.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const updated = await prisma.merchant.update({
      where: { id: merchant.id },
      data: { ...(typeof body.isOpen === 'boolean' ? { isOpen: body.isOpen } : {}) },
    });
    return { success: true, data: { id: updated.id, isOpen: updated.isOpen } };
  });

  app.get('/v1/merchant/products', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { merchantId?: string };
    const merchant = await resolveMerchant(auth, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const products = await prisma.product.findMany({
      where: { merchantId: merchant.id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      data: products.map((p) => ({
        id: p.id,
        merchantId: p.merchantId,
        name: p.name,
        category: p.categoryName,
        description: p.description ?? '',
        priceRp: p.priceRp,
        available: p.isAvailable,
        soldToday: 0,
        imageUrl: p.imageUrl,
      })),
    };
  });

  app.post('/v1/merchant/products', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const raw = (request.body ?? {}) as { merchantId?: string; category?: string; categoryName?: string; name: string; description?: string; priceRp: number };
    const parsed = CreateProductSchema.safeParse({
      name: raw.name,
      categoryName: raw.categoryName ?? raw.category ?? 'Makanan Berat',
      description: raw.description,
      priceRp: Math.round(Number(raw.priceRp)),
    });
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const merchant = await resolveMerchant(auth, raw.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const product = await prisma.product.create({
      data: {
        merchantId: merchant.id,
        name: parsed.data.name,
        categoryName: parsed.data.categoryName,
        description: parsed.data.description,
        priceRp: parsed.data.priceRp,
        isAvailable: true,
      },
    });
    return reply.status(201).send({
      success: true,
      data: {
        id: product.id,
        merchantId: product.merchantId,
        name: product.name,
        category: product.categoryName,
        description: product.description ?? '',
        priceRp: product.priceRp,
        available: product.isAvailable,
        soldToday: 0,
      },
    });
  });

  app.patch('/v1/merchant/products/:id', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const raw = (request.body ?? {}) as { available?: boolean; isAvailable?: boolean; priceRp?: number; name?: string };
    const parsed = UpdateProductSchema.safeParse({
      name: raw.name,
      priceRp: raw.priceRp !== undefined ? Math.round(raw.priceRp) : undefined,
      isAvailable: raw.isAvailable ?? raw.available,
    });
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR' } });
    }
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || existing.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }
    const updated = await prisma.product.update({
      where: { id },
      data: parsed.data,
    });
    return {
      success: true,
      data: {
        id: updated.id,
        merchantId: updated.merchantId,
        name: updated.name,
        category: updated.categoryName,
        description: updated.description ?? '',
        priceRp: updated.priceRp,
        available: updated.isAvailable,
        soldToday: 0,
      },
    };
  });

  app.get('/v1/merchant/orders', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { merchantId?: string };
    const merchant = await resolveMerchant(auth, q.merchantId);
    if (!merchant) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const orders = await prisma.order.findMany({
      where: { merchantId: merchant.id },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { success: true, data: orders.map(toOrderDto) };
  });

  app.post('/v1/merchant/orders/:id/accept', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'MERCHANT_PREPARING', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'MERCHANT_PREPARING', merchantAcceptedAt: new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/merchant/orders/:id/reject', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'CANCELLED', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancelReason: body.reason ?? 'Ditolak UMKM',
        cancelledBy: 'MERCHANT',
        cancelledAt: new Date(),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/merchant/orders/:id/ready', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'READY_FOR_PICKUP', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const pin =
      order.fulfillmentType === 'SELF_PICKUP'
        ? (order.selfPickupPin ?? String(Math.floor(1000 + Math.random() * 8999)))
        : null;
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: order.fulfillmentType === 'DELIVERY' ? 'SEARCHING_DRIVER' : 'READY_FOR_PICKUP',
        selfPickupPin: pin,
        readyForPickupAt: new Date(),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/merchant/orders/:id/verify-pickup', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { pin?: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: { merchant: { include: { wallet: true } } },
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerMerchant = await resolveMerchant(auth);
      if (!callerMerchant || order.merchantId !== callerMerchant.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }
    if (order.fulfillmentType !== 'SELF_PICKUP' || !order.selfPickupPin || body.pin !== order.selfPickupPin) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_PIN', message: 'Verifikasi PIN hanya berlaku untuk order Self-Pickup dengan PIN 4-digit valid.' },
      });
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'COMPLETED', 'MERCHANT');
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
        instantRelease: config.settlementReleaseMode === 'INSTANT_RELEASE',
      });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED', completedAt: new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });

    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.get('/v1/merchant/wallet', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { merchantId?: string };
    const merchant = await resolveMerchant(auth, q.merchantId);
    if (!merchant?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const entries = await prisma.walletTransaction.findMany({
      where: { walletId: merchant.wallet.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return {
      success: true,
      data: {
        wallet: {
          id: merchant.wallet.id,
          ownerType: merchant.wallet.ownerType,
          pendingBalanceRp: merchant.wallet.pendingBalanceRp,
          availableBalanceRp: merchant.wallet.availableBalanceRp,
          depositBalanceRp: merchant.wallet.depositBalanceRp,
        },
        entries: entries.map((e) => ({
          id: e.id,
          bucket: e.bucket,
          direction: e.direction,
          entryType: e.entryType,
          amountRp: e.amountRp,
          balanceAfterRp: e.balanceAfterRp,
          description: e.description,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  });

  app.post('/v1/merchant/wallet/withdraw', async (request, reply) => {
    const auth = requireAuth(request, reply, ['MERCHANT', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const body = request.body as { merchantId?: string; amountRp: number };
    const merchant = await resolveMerchant(auth, body.merchantId);
    if (!merchant?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    const config = await getSystemConfig();
    const reqId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();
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
        bankAccountName: merchant.bankAccountName,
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
          status: 'REQUESTED',
          payoutAdapter: payout.adapter,
        },
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: merchant.wallet.id } });
      return reply.status(201).send({
        success: true,
        data: { withdraw: wdRow, payout, wallet: updatedWallet },
      });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'WITHDRAW_REJECTED', message: (err as Error).message },
      });
    }
  });

  // ==========================================================================
  // 5. DRIVER APP ENDPOINTS (PuroDriver)
  // ==========================================================================
  const resolveDriver = async (
    auth: { sub: string; roles: ReadonlyArray<UserRole> },
    driverId?: string,
  ) => {
    if (driverId && isAdminRole(auth.roles)) {
      return prisma.driver.findUnique({
        where: { id: driverId },
        include: { wallet: true, user: { select: { fullName: true, phone: true } } },
      });
    }
    return prisma.driver.findUnique({
      where: { userId: auth.sub },
      include: { wallet: true, user: { select: { fullName: true, phone: true } } },
    });
  };

  app.get('/v1/driver/profile', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { driverId?: string };
    const driver = await resolveDriver(auth, q.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    return {
      success: true,
      data: {
        id: driver.id,
        name: driver.user.fullName,
        plate: driver.vehiclePlate,
        vehicle: `${driver.vehicleBrand} (${driver.vehicleColor})`,
        phone: driver.user.phone ?? '',
        district: 'Purworejo',
        lat: driver.lastLat ?? -7.714,
        lng: driver.lastLng ?? 110.008,
        isOnline: driver.isOnline,
        isBusy: driver.isBusy,
        rating: driver.ratingAvg,
        tripsToday: driver.totalCompletedOrder,
        verificationStatus: driver.verificationStatus,
        bankCode: driver.bankCode,
        bankAccountNumber: driver.bankAccountNumber,
        bankAccountName: driver.bankAccountName,
      },
    };
  });

  app.patch('/v1/driver/availability', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const body = (request.body ?? {}) as { driverId?: string; isOnline: boolean };
    const driver = await resolveDriver(auth, body.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (body.isOnline && driver.verificationStatus !== 'APPROVED' && !isAdminRole(auth.roles)) {
      return reply.status(403).send({
        success: false,
        error: { code: 'KYC_NOT_APPROVED', message: 'Akun driver menunggu verifikasi KYC sebelum dapat online.' },
      });
    }
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: { isOnline: Boolean(body.isOnline) },
    });
    if (!updated.isOnline) {
      await geo.removeDriver(updated.id);
    }
    return { success: true, data: { id: updated.id, isOnline: updated.isOnline } };
  });

  app.patch('/v1/driver/location', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const parsed = DriverLocationUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const driver = await resolveDriver(auth, parsed.data.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    const now = new Date();
    const updated = await prisma.driver.update({
      where: { id: driver.id },
      data: {
        lastLat: parsed.data.lat,
        lastLng: parsed.data.lng,
        lastLocationAt: now,
      },
    });
    await geo.updateDriverLocation(updated.id, parsed.data.lat, parsed.data.lng);
    io.to('admin:ops').emit('driver:location', {
      driverId: updated.id,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      orderId: parsed.data.orderId,
    });
    if (parsed.data.orderId) {
      io.to(`order:${parsed.data.orderId}`).emit('order:driver:location', {
        driverId: updated.id,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        orderId: parsed.data.orderId,
      });
    }
    return {
      success: true,
      data: {
        driverId: updated.id,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        updatedAt: now.toISOString(),
      },
    };
  });

  app.get('/v1/driver/orders', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { driverId?: string };
    const driver = await resolveDriver(auth, q.driverId);
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    const include = {
      buyer: { select: { fullName: true } },
      merchant: { select: { id: true, name: true } },
      driver: { select: { id: true, user: { select: { fullName: true } } } },
      items: true,
      payment: true,
    } as const;

    const [activeOrders, availableOrders, completedOrders] = await Promise.all([
      prisma.order.findMany({
        where: { driverId: driver.id, status: { in: ['DRIVER_ASSIGNED', 'DRIVER_AT_PICKUP', 'ON_DELIVERY'] } },
        include,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.order.findMany({
        where: { status: { in: ['SEARCHING_DRIVER', 'READY_FOR_PICKUP'] }, fulfillmentType: 'DELIVERY', driverId: null },
        include,
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.order.findMany({
        where: { driverId: driver.id, status: 'COMPLETED' },
        include,
        orderBy: { completedAt: 'desc' },
        take: 25,
      }),
    ]);

    return {
      success: true,
      data: {
        activeOrders: activeOrders.map(toOrderDto),
        availableOrders: availableOrders.map(toOrderDto),
        completedOrders: completedOrders.map(toOrderDto),
      },
    };
  });

  app.post('/v1/driver/orders/:id/accept', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const driver = await resolveDriver(auth);
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (driver.verificationStatus !== 'APPROVED' && !isAdminRole(auth.roles)) {
      return reply.status(403).send({ success: false, error: { code: 'KYC_NOT_APPROVED', message: 'Akun driver belum disetujui KYC.' } });
    }
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    try {
      assertOrderTransition(order.status as OrderStatus, 'DRIVER_ASSIGNED', 'DRIVER');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    const claimed = await prisma.order.updateMany({
      where: { id: order.id, driverId: null },
      data: { driverId: driver.id, status: 'DRIVER_ASSIGNED', driverAssignedAt: new Date() },
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: 'ORDER_ALREADY_TAKEN', message: 'Order sudah diambil driver lain.' },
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
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/driver/orders/:id/status', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { status: 'DRIVER_AT_PICKUP' | 'ON_DELIVERY' };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles)) {
      const callerDriver = await resolveDriver(auth);
      if (!callerDriver || order.driverId !== callerDriver.id) {
        return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
      }
    }

    try {
      assertOrderTransition(order.status as OrderStatus, body.status, 'DRIVER');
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
        ...(body.status === 'ON_DELIVERY' ? { pickedUpAt: new Date() } : {}),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/driver/orders/:id/complete', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { driverId?: string; deliveryProofPhotoUrl?: string };
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderCode: id }] },
      include: { merchant: { include: { wallet: true } } },
    });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    const driver = await resolveDriver(auth, body.driverId ?? order.driverId ?? undefined);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (!isAdminRole(auth.roles) && order.driverId !== driver.id) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
    }

    try {
      assertOrderTransition(order.status as OrderStatus, 'COMPLETED', 'DRIVER');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    const config = await getSystemConfig();
    // Jalankan ledger DAHULU sebelum menandai order COMPLETED agar jika saldo deposit COD kurang, order tidak terlanjur selesai!
    if (order.paymentMethod === 'COD') {
      const driverCommissionRp = Math.max(0, order.deliveryFeeRp - order.driverNetEarningRp);
      try {
        await ledger.deductCodCommissionFromDeposit({
          orderId: order.id,
          driverWalletId: driver.wallet.id,
          platformDeductionRp: driverCommissionRp + order.buyerPlatformFeeRp,
        });
      } catch (err) {
        return reply.status(400).send({
          success: false,
          error: { code: 'INSUFFICIENT_COD_DEPOSIT', message: (err as Error).message },
        });
      }
    } else {
      await ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: order.merchant?.wallet?.id,
        merchantNetEarningRp: order.merchantNetEarningRp,
        driverWalletId: driver.wallet.id,
        driverNetEarningRp: order.driverNetEarningRp,
        instantRelease: config.settlementReleaseMode === 'INSTANT_RELEASE',
      });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'COMPLETED',
        ...(order.paymentMethod === 'COD' ? { paymentStatus: 'PAID', paidAt: new Date() } : {}),
        deliveryProofPhotoUrl: body.deliveryProofPhotoUrl ?? 'https://media.puro.id/proof.jpg',
        completedAt: new Date(),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });

    await prisma.driver.update({
      where: { id: driver.id },
      data: { isBusy: false, totalCompletedOrder: { increment: 1 } },
    });

    const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: { order: dto, driverWallet: updatedWallet } };
  });

  app.get('/v1/driver/wallet', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { driverId?: string };
    const driver = await resolveDriver(auth, q.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const entries = await prisma.walletTransaction.findMany({
      where: { walletId: driver.wallet.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return {
      success: true,
      data: {
        wallet: {
          id: driver.wallet.id,
          ownerType: driver.wallet.ownerType,
          pendingBalanceRp: driver.wallet.pendingBalanceRp,
          availableBalanceRp: driver.wallet.availableBalanceRp,
          depositBalanceRp: driver.wallet.depositBalanceRp,
        },
        entries: entries.map((e) => ({
          id: e.id,
          bucket: e.bucket,
          direction: e.direction,
          entryType: e.entryType,
          amountRp: e.amountRp,
          balanceAfterRp: e.balanceAfterRp,
          description: e.description,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  });

  app.post('/v1/driver/wallet/withdraw', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const body = request.body as { driverId?: string; amountRp: number };
    const driver = await resolveDriver(auth, body.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const config = await getSystemConfig();
    const reqId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();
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
        bankAccountName: driver.bankAccountName,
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
          status: 'REQUESTED',
          payoutAdapter: payout.adapter,
        },
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
      return reply.status(201).send({ success: true, data: { withdraw: wdRow, payout, wallet: updatedWallet } });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'WITHDRAW_REJECTED', message: (err as Error).message },
      });
    }
  });

  app.post('/v1/driver/wallet/topup-deposit', async (request, reply) => {
    const auth = requireAuth(request, reply, ['DRIVER', 'ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const body = (request.body ?? {}) as { driverId?: string; amountRp?: number; source?: 'QRIS' | 'VA' | 'AVAILABLE' };
    const amountRp = Math.round(body.amountRp ?? 0);
    if (amountRp < 10000) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_AMOUNT', message: 'Minimal top-up deposit COD Rp10.000.' },
      });
    }
    const driver = await resolveDriver(auth, body.driverId);
    if (!driver?.wallet) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const source = body.source ?? 'AVAILABLE';
    if (source !== 'AVAILABLE' && !isAdminRole(auth.roles)) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'MIDTRANS_SETTLEMENT_REQUIRED',
          message:
            'Top-up deposit via QRIS/VA memerlukan konfirmasi pembayaran Midtrans. Gunakan transfer instan dari Saldo Tersedia (Available) di MVP ini.',
        },
      });
    }
    const topUpId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();

    try {
      await ledger.topUpDriverDeposit({
        topUpId,
        driverWalletId: driver.wallet.id,
        amountRp,
        source,
      });
      const updatedWallet = await prisma.wallet.findUniqueOrThrow({ where: { id: driver.wallet.id } });
      return { success: true, data: { wallet: updatedWallet } };
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'TOPUP_FAILED', message: (err as Error).message },
      });
    }
  });

  // ==========================================================================
  // 6. SUPPORT CS TICKETS
  // ==========================================================================
  app.get('/v1/support/tickets', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const isAdmin = auth.roles.includes('ADMIN') || auth.roles.includes('SUPER_ADMIN');
    const tickets = await prisma.supportTicket.findMany({
      where: isAdmin ? undefined : { reporterId: auth.sub },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        order: { select: { orderCode: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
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
          from: m.isAdmin ? 'CS' : 'USER',
          text: m.body,
          imageUrl: m.imageUrl,
          time: m.createdAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        })),
        createdAt: t.createdAt.toISOString(),
      })),
    };
  });

  app.post('/v1/support/tickets', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const parsed = CreateSupportTicketSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const role: PrismaUserRole = auth.roles[0] ?? 'BUYER';
    const initialImageUrl = parsed.data.imageUrl ?? parsed.data.evidencePhotoUrls[0];
    const evidencePhotoUrls = Array.from(
      new Set([
        ...parsed.data.evidencePhotoUrls,
        ...(parsed.data.imageUrl ? [parsed.data.imageUrl] : []),
      ]),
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
            isAdmin: false,
          },
        },
      },
      include: { messages: true },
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
        from: 'USER' as const,
        text: m.body,
        imageUrl: m.imageUrl,
        time: 'Baru saja',
      })),
      createdAt: created.createdAt.toISOString(),
    };
    io.to('admin:ops').emit('support:ticket:new', dto);
    return reply.status(201).send({ success: true, data: dto });
  });

  app.post('/v1/support/tickets/:id/messages', async (request, reply) => {
    const auth = requireAuth(request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { text?: string; imageUrl?: string };
    const text = (body.text ?? '').trim();
    const imageUrl = body.imageUrl?.trim() || undefined;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_MEDIA_URL', message: 'URL gambar tidak valid.' },
      });
    }
    if (!text && !imageUrl) {
      return reply.status(400).send({
        success: false,
        error: { code: 'EMPTY_MESSAGE', message: 'Pesan atau foto lampiran tidak boleh kosong.' },
      });
    }
    const isAdmin = auth.roles.includes('ADMIN') || auth.roles.includes('SUPER_ADMIN');
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true, reporterId: true },
    });
    if (!ticket) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    }
    if (!isAdmin && ticket.reporterId !== auth.sub) {
      return reply.status(403).send({ success: false, error: { code: 'FORBIDDEN' } });
    }
    const created = await prisma.supportMessage.create({
      data: { ticketId: id, senderId: auth.sub, body: text, imageUrl, isAdmin },
    });
    const dto = {
      id: created.id,
      from: isAdmin ? 'CS' : 'USER',
      text: created.body,
      imageUrl: created.imageUrl,
      time: 'Baru saja',
    };
    io.to(`ticket:${id}`).emit('support:message', dto);
    return { success: true, data: dto };
  });

  // ==========================================================================
  // 7. WEB ADMIN ENDPOINTS (Puro Command — Protected by ADMIN / SUPER_ADMIN JWT)
  // ==========================================================================
  app.get('/v1/admin/dashboard', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;

    const [
      orders,
      onlineDrivers,
      openMerchants,
      pendingMerchants,
      pendingDrivers,
      pendingWithdrawCount,
      openTicketsCount,
      walletAgg,
    ] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: { notIn: ['CANCELLED', 'PENDING_PAYMENT'] },
        },
        select: { grandTotalRp: true, platformNetRevenueRp: true, status: true },
      }),
      prisma.driver.count({ where: { isOnline: true, verificationStatus: 'APPROVED' } }),
      prisma.merchant.count({ where: { isOpen: true, verificationStatus: 'APPROVED' } }),
      prisma.merchant.count({ where: { verificationStatus: 'PENDING_VERIFICATION' } }),
      prisma.driver.count({ where: { verificationStatus: 'PENDING_VERIFICATION' } }),
      prisma.withdrawRequest.count({ where: { status: 'REQUESTED' } }),
      prisma.supportTicket.count({ where: { status: 'OPEN' } }),
      prisma.wallet.aggregate({ _sum: { pendingBalanceRp: true, availableBalanceRp: true } }),
    ]);

    return {
      success: true,
      data: {
        ordersToday: orders.length,
        gmvTodayRp: orders.reduce((s, o) => s + o.grandTotalRp, 0),
        platformRevenueRp: orders.reduce((s, o) => s + o.platformNetRevenueRp, 0),
        onlineDrivers,
        openMerchants,
        needsDispatchCount: orders.filter((o) => o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'SEARCHING_DRIVER').length,
        pendingKycCount: pendingMerchants + pendingDrivers,
        pendingWithdrawCount,
        openTicketsCount,
        totalPendingRp: walletAgg._sum.pendingBalanceRp ?? 0,
        totalAvailableRp: walletAgg._sum.availableBalanceRp ?? 0,
      },
    };
  });

  app.get('/v1/admin/orders/live', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const orders = await prisma.order.findMany({
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
    return { success: true, data: orders.map(toOrderDto) };
  });

  app.get('/v1/admin/drivers', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const drivers = await prisma.driver.findMany({
      include: { user: { select: { fullName: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      data: drivers.map((d) => ({
        id: d.id,
        name: d.user.fullName,
        plate: d.vehiclePlate,
        vehicle: `${d.vehicleBrand} (${d.vehicleColor})`,
        phone: d.user.phone ?? '',
        district: 'Purworejo',
        lat: d.lastLat ?? -7.714,
        lng: d.lastLng ?? 110.008,
        isOnline: d.isOnline,
        isBusy: d.isBusy,
        rating: d.ratingAvg,
        tripsToday: d.totalCompletedOrder,
        verificationStatus: d.verificationStatus,
      })),
    };
  });

  app.get('/v1/admin/merchants', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const merchants = await prisma.merchant.findMany({
      include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      data: merchants.map((m) => ({
        id: m.id,
        name: m.name,
        owner: m.user.fullName,
        service: mapServiceByCategory(m.category),
        category: mapCategoryLabel(m.category),
        tagline: m.description ?? '',
        address: m.address,
        district: m.zone?.name ?? 'Purworejo',
        lat: m.lat,
        lng: m.lng,
        rating: m.ratingAvg,
        reviewCount: m.ratingCount,
        isOpen: m.isOpen,
        selfPickup: m.supportsSelfPickup,
        openHours: '08:00 - 21:00',
        verificationStatus: m.verificationStatus,
      })),
    };
  });

  app.post('/v1/admin/orders/:id/assign-driver', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { driverId?: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (order.fulfillmentType === 'SELF_PICKUP') {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_FULFILLMENT', message: 'Order Self-Pickup tidak memerlukan driver.' },
      });
    }
    try {
      assertOrderTransition(order.status as OrderStatus, 'DRIVER_ASSIGNED', 'ADMIN');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    const driver = body.driverId
      ? await prisma.driver.findUnique({ where: { id: body.driverId }, include: { user: true } })
      : await prisma.driver.findFirst({ where: { verificationStatus: 'APPROVED', isOnline: true }, include: { user: true } });
    if (!driver) return reply.status(404).send({ success: false, error: { code: 'NO_DRIVER_AVAILABLE', message: 'Tidak ada driver online yang tersedia.' } });

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { driverId: driver.id, status: 'DRIVER_ASSIGNED', driverAssignedAt: new Date() },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    await prisma.driver.update({ where: { id: driver.id }, data: { isBusy: true } });
    await recordAudit(auth.sub, 'ASSIGN_DRIVER_MANUAL', order.orderCode, { driverId: driver.id });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.post('/v1/admin/orders/:id/force-cancel', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const order = await prisma.order.findFirst({ where: { OR: [{ id }, { orderCode: id }] } });
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    try {
      assertOrderTransition(order.status as OrderStatus, 'CANCELLED', 'ADMIN');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        cancelReason: body.reason ?? 'Force Cancel oleh Admin Ops',
        cancelledBy: 'ADMIN',
        cancelledAt: new Date(),
      },
      include: {
        buyer: { select: { fullName: true } },
        merchant: { select: { id: true, name: true } },
        driver: { select: { id: true, user: { select: { fullName: true } } } },
        items: true,
        payment: true,
      },
    });
    if (order.driverId) {
      await prisma.driver.update({ where: { id: order.driverId }, data: { isBusy: false } }).catch(() => {});
    }
    await recordAudit(auth.sub, 'FORCE_CANCEL_ORDER', order.orderCode, { reason: body.reason });
    const dto = toOrderDto(updated);
    emitOrderChange(dto);
    return { success: true, data: dto };
  });

  app.get('/v1/admin/kyc', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const [merchants, drivers] = await Promise.all([
      prisma.merchant.findMany({
        include: { user: { select: { fullName: true } }, zone: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.driver.findMany({
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const rows = [
      ...merchants.map((m) => ({
        id: `merchant:${m.id}`,
        role: 'UMKM' as const,
        name: m.name,
        district: m.zone?.name ?? 'Purworejo',
        docs: `KTP (${m.ktpObjectKey}), Foto Toko (${m.storefrontObjectKey})`,
        nik: '3306••••••••••',
        plateOrStore: m.name,
        bank: `${m.bankCode} ${m.bankAccountNumber}`,
        submittedAt: m.createdAt.toISOString(),
        status:
          m.verificationStatus === 'APPROVED'
            ? ('APPROVED' as const)
            : m.verificationStatus === 'REJECTED'
              ? ('REJECTED' as const)
              : ('PENDING' as const),
        rejectReason: m.rejectionReason,
      })),
      ...drivers.map((d) => ({
        id: `driver:${d.id}`,
        role: 'Driver' as const,
        name: d.user.fullName,
        district: 'Purworejo',
        docs: `KTP, Selfie, SIM C, STNK (${d.vehiclePlate})`,
        nik: '3306••••••••••',
        plateOrStore: `${d.vehiclePlate} · ${d.vehicleBrand}`,
        bank: `${d.bankCode} ${d.bankAccountNumber}`,
        submittedAt: d.createdAt.toISOString(),
        status:
          d.verificationStatus === 'APPROVED'
            ? ('APPROVED' as const)
            : d.verificationStatus === 'REJECTED'
              ? ('REJECTED' as const)
              : ('PENDING' as const),
        rejectReason: d.rejectionReason,
      })),
    ];

    return { success: true, data: rows };
  });

  app.get('/v1/admin/kyc/presign', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const q = request.query as { key?: string };
    if (!q.key) {
      return reply.status(400).send({ success: false, error: { code: 'MISSING_KEY' } });
    }
    const signed = await createPrivateKycPresignedUrl(q.key, 300);
    await recordAudit(auth.sub, 'VIEW_KYC_DOCUMENT', q.key);
    return { success: true, data: signed };
  });

  app.post('/v1/admin/kyc/:id/verify', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { decision: 'APPROVED' | 'REJECTED'; reason?: string };

    const [kind, targetId] = id.includes(':') ? id.split(':') : ['merchant', id];
    if (kind === 'driver' && targetId) {
      await prisma.driver.update({
        where: { id: targetId },
        data: {
          verificationStatus: body.decision,
          rejectionReason: body.decision === 'REJECTED' ? (body.reason ?? 'Dokumen tidak lengkap') : null,
          verifiedAt: body.decision === 'APPROVED' ? new Date() : null,
          verifiedByAdminId: auth.sub,
        },
      });
    } else if (targetId) {
      await prisma.merchant.update({
        where: { id: targetId },
        data: {
          verificationStatus: body.decision,
          rejectionReason: body.decision === 'REJECTED' ? (body.reason ?? 'Dokumen tidak lengkap') : null,
          verifiedAt: body.decision === 'APPROVED' ? new Date() : null,
          verifiedByAdminId: auth.sub,
        },
      });
    }
    await recordAudit(auth.sub, `KYC_${body.decision}`, id, { reason: body.reason });
    return { success: true, data: { id, status: body.decision } };
  });

  app.get('/v1/admin/geofence-zones', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const zones = await prisma.geofenceZone.findMany({
      select: { id: true, code: true, name: true, wave: true, isActive: true },
      orderBy: [{ wave: 'asc' }, { name: 'asc' }],
    });
    return {
      success: true,
      data: zones.map((z) => ({
        id: z.id,
        code: z.code,
        name: z.name,
        wave: z.wave,
        active: z.isActive,
      })),
    };
  });

  app.patch('/v1/admin/geofence-zones/:code', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { code } = request.params as { code: string };
    const body = (request.body ?? {}) as { active: boolean };
    const updated = await prisma.geofenceZone.update({
      where: { code },
      data: { isActive: Boolean(body.active) },
      select: { id: true, code: true, name: true, wave: true, isActive: true },
    });
    await recordAudit(auth.sub, 'TOGGLE_GEOFENCE_ZONE', code, { active: updated.isActive });
    return {
      success: true,
      data: { id: updated.id, code: updated.code, name: updated.name, wave: updated.wave, active: updated.isActive },
    };
  });

  app.get('/v1/admin/config', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    return { success: true, data: await getSystemConfig() };
  });

  app.patch('/v1/admin/config', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const parsed = SystemConfigSchema.partial().safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    await prisma.systemConfig.update({
      where: { id: 'singleton' },
      data: { ...parsed.data, updatedByAdminId: auth.sub },
    });
    await recordAudit(auth.sub, 'UPDATE_SYSTEM_CONFIG', 'singleton', parsed.data);
    return { success: true, data: await getSystemConfig() };
  });

  app.get('/v1/admin/settlements/batches', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const batches = await prisma.settlementBatch.findMany({ orderBy: { createdAt: 'desc' } });
    return {
      success: true,
      data: batches.map((b) => ({
        id: b.id,
        batchCode: b.batchCode,
        midtransPayoutRef: b.midtransPayoutRef,
        totalGrossRp: b.totalGrossRp,
        totalNetReceivedRp: b.totalNetReceivedRp,
        status: b.status === 'CONFIRMED' ? 'RELEASED' : 'DRAFT',
        createdAt: b.createdAt.toISOString(),
        releasedAt: b.confirmedAt?.toISOString() ?? null,
      })),
    };
  });

  app.post('/v1/admin/settlements/batches/:id/confirm', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const batch = await prisma.settlementBatch.findUnique({ where: { id } });
    if (!batch) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    if (batch.status === 'CONFIRMED') {
      return {
        success: true,
        data: {
          batch: {
            id: batch.id,
            batchCode: batch.batchCode,
            totalGrossRp: batch.totalGrossRp,
            totalNetReceivedRp: batch.totalNetReceivedRp,
            status: 'RELEASED',
            createdAt: batch.createdAt.toISOString(),
            releasedAt: batch.confirmedAt?.toISOString() ?? null,
          },
          releasedWallets: 0,
        },
      };
    }

    const walletsWithPending = await prisma.wallet.findMany({
      where: { pendingBalanceRp: { gt: 0 } },
      select: { id: true, pendingBalanceRp: true },
    });

    const releasedWallets = await ledger.releaseSettlementBatch({
      settlementBatchId: batch.batchCode,
      releases: walletsWithPending.map((w) => ({
        walletId: w.id,
        amountRp: w.pendingBalanceRp,
      })),
    });

    const updated = await prisma.settlementBatch.update({
      where: { id: batch.id },
      data: { status: 'CONFIRMED', confirmedByAdminId: auth.sub, confirmedAt: new Date() },
    });
    await recordAudit(auth.sub, 'CONFIRM_SETTLEMENT_BATCH', batch.batchCode, { releasedWallets });
    return {
      success: true,
      data: {
        batch: {
          id: updated.id,
          batchCode: updated.batchCode,
          totalGrossRp: updated.totalGrossRp,
          totalNetReceivedRp: updated.totalNetReceivedRp,
          status: 'RELEASED',
          createdAt: updated.createdAt.toISOString(),
          releasedAt: updated.confirmedAt?.toISOString() ?? null,
        },
        releasedWallets,
      },
    };
  });

  app.get('/v1/admin/withdraws', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const withdraws = await prisma.withdrawRequest.findMany({
      include: {
        wallet: {
          include: {
            merchant: { select: { name: true } },
            driver: { include: { user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      data: withdraws.map((w) => ({
        id: w.id,
        code: w.withdrawCode,
        walletId: w.walletId,
        ownerName:
          w.wallet.merchant?.name ?? w.wallet.driver?.user.fullName ?? w.bankAccountName,
        role: w.wallet.ownerType === 'DRIVER' ? ('Driver' as const) : ('UMKM' as const),
        bank: `${w.bankCode} ${w.bankAccountNumber}`,
        amountRp: w.amountRp,
        status: w.status === 'COMPLETED' ? ('PAID' as const) : w.status,
        transferRef: w.externalPayoutRef,
        createdAt: w.createdAt.toISOString(),
      })),
    };
  });

  app.post('/v1/admin/withdraws/:id/complete', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { transferRef?: string };
    const ref = body.transferRef ?? `BIFAST-${Math.floor(100000 + Math.random() * 899999)}`;
    const claimed = await prisma.withdrawRequest.updateMany({
      where: { id, status: 'REQUESTED' },
      data: {
        status: 'COMPLETED',
        externalPayoutRef: ref,
        processedByAdminId: auth.sub,
        processedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: 'WITHDRAW_NOT_REQUESTED', message: 'Withdraw sudah diproses atau tidak ditemukan.' },
      });
    }
    const updated = await prisma.withdrawRequest.findUniqueOrThrow({
      where: { id },
      include: { wallet: { select: { ownerType: true } } },
    });
    await recordAudit(auth.sub, 'COMPLETE_WITHDRAW', updated.withdrawCode, { transferRef: ref });
    return {
      success: true,
      data: {
        id: updated.id,
        code: updated.withdrawCode,
        walletId: updated.walletId,
        ownerName: updated.bankAccountName,
        role: updated.wallet.ownerType === 'DRIVER' ? 'Driver' : 'UMKM',
        bank: `${updated.bankCode} ${updated.bankAccountNumber}`,
        amountRp: updated.amountRp,
        status: 'PAID',
        transferRef: updated.externalPayoutRef,
        createdAt: updated.createdAt.toISOString(),
      },
    };
  });

  app.post('/v1/admin/withdraws/:id/reject', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const reason = body.reason ?? 'Nomor rekening tidak cocok';
    const claimed = await prisma.withdrawRequest.updateMany({
      where: { id, status: 'REQUESTED' },
      data: {
        status: 'REJECTED',
        rejectionReason: reason,
        processedByAdminId: auth.sub,
        processedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      return reply.status(409).send({
        success: false,
        error: { code: 'WITHDRAW_NOT_REQUESTED', message: 'Withdraw sudah diproses sebelumnya.' },
      });
    }
    const wd = await prisma.withdrawRequest.findUniqueOrThrow({ where: { id } });
    await ledger.rejectWithdrawReversal({
      withdrawRequestId: wd.id,
      walletId: wd.walletId,
      amountRp: wd.amountRp,
      reason,
    });
    await recordAudit(auth.sub, 'REJECT_WITHDRAW', wd.withdrawCode, { reason });
    return { success: true, data: { id: wd.id, status: 'REJECTED' } };
  });

  app.get('/v1/admin/audit-logs', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const logs = await prisma.auditLog.findMany({
      include: { admin: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
    return {
      success: true,
      data: logs.map((l) => ({
        id: l.id,
        actor: l.admin.fullName,
        module: l.action.split('_')[0] ?? 'OPS',
        action: l.action,
        target: l.targetId ?? '-',
        createdAt: l.createdAt.toISOString(),
      })),
    };
  });

  app.get('/v1/admin/promos', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const promos = await prisma.promoBanner.findMany({ orderBy: { sortOrder: 'asc' } });
    return {
      success: true,
      data: promos.map((p) => ({
        id: p.id,
        code: p.title.split(' ')[0] ?? p.id,
        title: p.title,
        active: p.isActive,
      })),
    };
  });

  app.patch('/v1/admin/promos/:id', async (request, reply) => {
    const auth = requireAuth(request, reply, ['ADMIN', 'SUPER_ADMIN']);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const promo = await prisma.promoBanner.findFirst({
      where: {
        OR: [{ id }, { title: { startsWith: id, mode: 'insensitive' } }],
      },
    });
    if (!promo) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const updated = await prisma.promoBanner.update({
      where: { id: promo.id },
      data: { isActive: !promo.isActive },
    });
    await recordAudit(auth.sub, 'TOGGLE_PROMO', promo.id, { isActive: updated.isActive });
    return {
      success: true,
      data: { id: updated.id, code: updated.title.split(' ')[0] ?? updated.id, title: updated.title, active: updated.isActive },
    };
  });

  return app;
}
