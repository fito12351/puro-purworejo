import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import {
  calculateOrderBreakdown,
  canUseCod,
  CreateOrderSchema,
  CreateSupportTicketSchema,
  DriverLocationUpdateSchema,
  fetchOsrmRoute,
  PricingQuoteSchema,
  RouteRequestSchema,
  type SystemConfig,
  UploadChatPhotoSchema,
  WithdrawRequestSchema,
} from '@puro/shared';
import {
  assertOrderTransition,
  InvalidStateTransitionError,
} from './services/order-state-machine.service';
import {
  mapMidtransStatusToPaymentStatus,
  type MidtransWebhookPayload,
  verifyMidtransSignature,
} from './services/midtrans.service';
import {
  createReverseWaChallenge,
  extractVerificationCodeFromWaText,
} from './services/reverse-wa.service';
import { PuroStore, type StoreOrder } from './store/puro-store';
import { createAgoraVoiceToken } from './services/agora.service';
import { decodeAndValidateChatPhoto, isSafeMediaUrl } from './services/storage.service';

function estimateDistanceMeters(
  pickup: { lat: number; lng: number },
  dropoff?: { lat: number; lng: number },
): number {
  if (!dropoff) return 0;
  const dLat = (dropoff.lat - pickup.lat) * 111_320;
  const dLng = (dropoff.lng - pickup.lng) * 110_200;
  return Math.max(500, Math.round(Math.hypot(dLat, dLng) * 1.35));
}

export function buildServer(customStore?: PuroStore) {
  const app = Fastify({ logger: false, bodyLimit: 3 * 1024 * 1024 });
  const store = customStore ?? new PuroStore();

  app.register(cors, { origin: true });

  const io = new SocketIOServer(app.server, { cors: { origin: '*' } });
  io.on('connection', (socket) => {
    socket.on('order:join', (orderId: string) => {
      void socket.join(`order:${orderId}`);
    });
    socket.on('support:join', (ticketId: string) => {
      void socket.join(`ticket:${ticketId}`);
    });
    socket.on(
      'driver:location:update',
      (payload: { driverId?: string; orderId?: string; lat: number; lng: number }) => {
        if (payload.driverId) {
          const drv = store.drivers.find((d) => d.id === payload.driverId);
          if (drv) {
            drv.lat = payload.lat;
            drv.lng = payload.lng;
          }
        }
        if (payload.orderId) {
          io.to(`order:${payload.orderId}`).emit('order:driver:location', payload);
        }
      },
    );
  });

  const emitOrderChange = (order: StoreOrder) => {
    io.to(`order:${order.id}`).emit('order:status:changed', {
      orderId: order.id,
      orderCode: order.code,
      status: order.status,
      updatedAt: order.updatedAt,
    });
  };

  // ==========================================================================
  // 0. HEALTH & GEOFENCE
  // ==========================================================================
  app.get('/health', async () => ({
    success: true,
    service: 'puro-api',
    region: 'Kabupaten Purworejo',
    activeZones: store.zones.filter((z) => z.active).map((z) => z.code),
    timestamp: new Date().toISOString(),
  }));

  app.get('/v1/geofence/check', async (request) => {
    const q = request.query as { lat?: string; lng?: string };
    const lat = Number(q.lat ?? -7.714);
    const lng = Number(q.lng ?? 110.008);
    const inPurworejo = lat >= -7.9 && lat <= -7.5 && lng >= 109.75 && lng <= 110.16;
    const matchedZone = store.zones.find(
      (z) => lat >= z.latMin && lat <= z.latMax && lng >= z.lngMin && lng <= z.lngMax,
    );
    return {
      success: true,
      data: {
        inPurworejo,
        allowedDelivery: Boolean(matchedZone?.active),
        allowedSelfPickup: inPurworejo,
        zoneCode: matchedZone?.code ?? null,
        zoneName: matchedZone?.name ?? (inPurworejo ? 'Kabupaten Purworejo' : 'Di luar Purworejo'),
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
      timeoutMs: 2500,
    });
    return { success: true, data: route };
  });

  // ==========================================================================
  // 1. AUTH, REVERSE WHATSAPP Rp0 & ACCOUNT DELETION
  // ==========================================================================
  app.post('/v1/auth/google', async (request) => {
    const body = (request.body ?? {}) as { email?: string; fullName?: string };
    const user = store.users.get('buyer-demo-1')!;
    return {
      success: true,
      data: {
        accessToken: `puro-jwt-${user.id}`,
        user: {
          ...user,
          email: body.email ?? user.email,
          fullName: body.fullName ?? user.fullName,
        },
      },
    };
  });

  app.post('/v1/auth/login-email', async (request) => {
    const body = (request.body ?? {}) as { email?: string };
    const user = store.users.get('buyer-demo-1')!;
    return {
      success: true,
      data: {
        accessToken: `puro-jwt-${user.id}`,
        user: { ...user, email: body.email ?? user.email },
      },
    };
  });

  app.post('/v1/auth/wa-verify/request', async (request) => {
    const body = (request.body ?? {}) as { userId?: string };
    const userId = body.userId ?? 'buyer-demo-1';
    const challenge = createReverseWaChallenge(
      userId,
      process.env.META_WA_OFFICIAL_NUMBER ?? '6281234567890',
    );
    store.waChallenges.set(challenge.code, {
      userId,
      code: challenge.code,
      expiresAt: Date.now() + 10 * 60_000,
    });
    return { success: true, data: challenge };
  });

  app.get('/v1/auth/wa-verify/status', async (request) => {
    const q = request.query as { userId?: string };
    const user = store.users.get(q.userId ?? 'buyer-demo-1');
    return {
      success: true,
      data: { phoneVerified: Boolean(user?.phoneVerified), phone: user?.phone ?? null },
    };
  });

  app.post('/v1/webhooks/meta-whatsapp', async (request) => {
    const payload = (request.body ?? {}) as { text?: string; from?: string };
    const code = payload.text ? extractVerificationCodeFromWaText(payload.text) : null;
    if (code) {
      const challenge = store.waChallenges.get(code);
      if (challenge && challenge.expiresAt > Date.now()) {
        const user = store.users.get(challenge.userId);
        if (user) {
          user.phoneVerified = true;
          if (payload.from) user.phone = payload.from;
        }
        store.waChallenges.delete(code);
      }
    }
    return {
      success: true,
      data: { verified: Boolean(code), matchedCode: code, senderPhone: payload.from ?? null },
    };
  });

  app.delete('/v1/users/me', async (request) => {
    const body = (request.body ?? {}) as { userId?: string };
    const user = store.users.get(body.userId ?? 'buyer-demo-1');
    if (user) {
      user.fullName = 'Akun Dihapus';
      user.email = `deleted-${user.id}@anonymized.puro.id`;
      user.phone = '';
      user.deletedAt = new Date().toISOString();
    }
    return {
      success: true,
      data: {
        deleted: true,
        message: 'Data pribadi telah dianonimkan; catatan akuntansi anonim disimpan untuk audit.',
      },
    };
  });

  // ==========================================================================
  // 2. PRICING QUOTE & BUYER CATALOG / ORDERS
  // ==========================================================================
  app.post('/v1/pricing/quote', async (request, reply) => {
    const parsed = PricingQuoteSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const distanceMeters =
      parsed.data.fulfillmentType === 'SELF_PICKUP'
        ? 0
        : estimateDistanceMeters(parsed.data.pickup, parsed.data.dropoff);

    const breakdown = calculateOrderBreakdown({
      serviceType: parsed.data.serviceType,
      fulfillmentType: parsed.data.fulfillmentType,
      itemsSubtotalRp: parsed.data.itemsSubtotalRp,
      distanceMeters,
      config: store.config,
    });

    const codCheck = canUseCod({
      fulfillmentType: parsed.data.fulfillmentType,
      grandTotalRp: breakdown.grandTotalRp,
      phoneVerified: true,
      codBlocked: false,
      config: store.config,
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

  app.get('/v1/home', async () => ({
    success: true,
    data: {
      activeZones: store.zones.filter((z) => z.active).map((z) => z.name),
      promos: store.promos.filter((p) => p.active),
      merchants: store.merchants.filter((m) => m.status === 'ACTIVE'),
    },
  }));

  app.get('/v1/merchants', async (request) => {
    const q = request.query as { search?: string; category?: string; selfPickupOnly?: string };
    const kw = (q.search ?? '').trim().toLowerCase();
    const list = store.merchants.filter((m) => {
      if (m.status !== 'ACTIVE') return false;
      if (q.category && q.category !== 'Semua' && m.category !== q.category) return false;
      if (q.selfPickupOnly === 'true' && !m.selfPickup) return false;
      if (kw && !m.name.toLowerCase().includes(kw) && !m.tagline.toLowerCase().includes(kw)) {
        return false;
      }
      return true;
    });
    return { success: true, data: list };
  });

  app.get('/v1/merchants/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const merchant = store.merchants.find((m) => m.id === id);
    if (!merchant) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Toko UMKM tidak ditemukan.' },
      });
    }
    const products = store.products.filter((p) => p.merchantId === merchant.id);
    return { success: true, data: { merchant, products } };
  });

  app.get('/v1/orders', async () => ({
    success: true,
    data: store.orders,
  }));

  app.get('/v1/orders/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' },
      });
    }
    return { success: true, data: order };
  });

  app.post('/v1/orders', async (request, reply) => {
    const idemKey = request.headers['idempotency-key'] as string | undefined;
    if (idemKey && store.orderIdempotency.has(idemKey)) {
      return reply.status(200).send({ success: true, data: store.orderIdempotency.get(idemKey) });
    }

    const parsed = CreateOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }

    const data = parsed.data;
    const merchant = data.merchantId
      ? store.merchants.find((m) => m.id === data.merchantId)
      : store.merchants[0];

    let itemsSubtotalRp = 0;
    const summaryParts: string[] = [];
    if (data.items && data.items.length > 0) {
      for (const it of data.items) {
        const prod = store.products.find((p) => p.id === it.productId);
        const unitPrice = prod?.priceRp ?? 18000;
        itemsSubtotalRp += unitPrice * it.quantity;
        summaryParts.push(`${it.quantity}× ${prod?.name ?? it.productId}`);
      }
    } else if (data.serviceType === 'PURO_KIRIM') {
      summaryParts.push(data.packageDescription ?? 'Paket PuroKirim');
    } else {
      itemsSubtotalRp = 28000;
      summaryParts.push('1× Nasi Goreng Kampung, 1× Dawet Ireng');
    }

    const distanceMeters =
      data.fulfillmentType === 'SELF_PICKUP'
        ? 0
        : data.pickup && data.dropoff
          ? estimateDistanceMeters(data.pickup, data.dropoff)
          : 2200;

    const breakdown = calculateOrderBreakdown({
      serviceType: data.serviceType,
      fulfillmentType: data.fulfillmentType,
      itemsSubtotalRp,
      distanceMeters,
      config: store.config,
    });

    if (data.paymentMethod === 'COD') {
      const buyer = store.users.get('buyer-demo-1');
      const codCheck = canUseCod({
        fulfillmentType: data.fulfillmentType,
        grandTotalRp: breakdown.grandTotalRp,
        phoneVerified: Boolean(buyer?.phoneVerified),
        codBlocked: Boolean(buyer?.codBlocked),
        config: store.config,
      });
      if (!codCheck.allowed) {
        return reply.status(400).send({
          success: false,
          error: { code: 'COD_NOT_ALLOWED', message: codCheck.reason },
        });
      }
    }

    const now = new Date().toISOString();
    const initialStatus: StoreOrder['status'] =
      data.paymentMethod === 'COD'
        ? data.serviceType === 'PURO_KIRIM'
          ? 'SEARCHING_DRIVER'
          : 'WAITING_MERCHANT'
        : 'PENDING_PAYMENT';

    const order: StoreOrder = {
      id: `ord-${randomUUID().slice(0, 8)}`,
      code: `PURO-${Math.floor(1000 + Math.random() * 8999)}`,
      buyerId: 'buyer-demo-1',
      buyerName: store.users.get('buyer-demo-1')?.fullName ?? 'Pembeli Puro',
      merchantId: data.serviceType === 'PURO_KIRIM' ? undefined : merchant?.id,
      merchantName:
        data.serviceType === 'PURO_KIRIM'
          ? 'PuroKirim Instan'
          : (merchant?.name ?? 'Warung Bu Siti'),
      serviceType: data.serviceType,
      fulfillmentType: data.fulfillmentType,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentMethod === 'COD' ? 'COD_DUE' : 'PENDING',
      status: initialStatus,
      itemsSummary: summaryParts.join(', '),
      pickupAddress: data.pickupAddress ?? merchant?.address ?? 'Purworejo Kota',
      dropoffAddress:
        data.fulfillmentType === 'SELF_PICKUP'
          ? `Ambil Sendiri di ${merchant?.name ?? 'Toko'}`
          : (data.dropoffAddress ?? 'Jl. Ahmad Yani No. 14, Sindurjan'),
      distanceMeters,
      breakdown,
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    if (idemKey) store.orderIdempotency.set(idemKey, order);
    emitOrderChange(order);

    return reply.status(201).send({
      success: true,
      data: {
        ...order,
        midtransSnapToken:
          data.paymentMethod === 'COD' ? null : `snap-dev-${order.code}`,
        midtransRedirectUrl: null,
      },
    });
  });

  app.post('/v1/orders/:id/sync-payment', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) {
      return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    }
    return {
      success: true,
      data: {
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        orderStatus: order.status,
        syncedFromMidtrans: false,
      },
    };
  });

  app.post('/v1/orders/:id/cancel', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Order tidak ditemukan.' },
      });
    }
    try {
      assertOrderTransition(order.status, 'CANCELLED', 'BUYER');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      throw err;
    }

    order.status = 'CANCELLED';
    order.cancelReason = 'Dibatalkan pembeli';
    order.updatedAt = new Date().toISOString();
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.get('/v1/orders/:id/chat', async (request) => {
    const { id } = request.params as { id: string };
    return { success: true, data: store.chats.filter((c) => c.orderId === id) };
  });

  app.post('/v1/uploads/chat-photo', async (request, reply) => {
    const parsed = UploadChatPhotoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_UPLOAD_PAYLOAD', details: parsed.error.flatten() },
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
    const id = `cm_${randomUUID().replace(/-/g, '')}`;
    store.chatMedia.set(id, {
      id,
      mimeType: decoded.mimeType,
      data: decoded.buffer,
      byteSize: decoded.byteSize,
    });
    return reply.status(201).send({
      success: true,
      data: {
        id,
        url: `/v1/media/chat/${id}`,
        mimeType: decoded.mimeType,
        byteSize: decoded.byteSize,
      },
    });
  });

  app.get('/v1/media/chat/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const media = store.chatMedia.get(id);
    if (!media) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    return reply
      .header('Content-Type', media.mimeType)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .header('X-Content-Type-Options', 'nosniff')
      .send(media.data);
  });

  app.post('/v1/orders/:id/chat', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as {
      senderRole?: 'BUYER' | 'MERCHANT' | 'DRIVER';
      senderName?: string;
      body?: string;
      imageUrl?: string;
    };
    const imageUrl = body.imageUrl?.trim() || undefined;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_MEDIA_URL' } });
    }
    const msg = {
      id: randomUUID(),
      orderId: id,
      senderRole: body.senderRole ?? 'BUYER',
      senderName: body.senderName ?? 'Fito Pratama',
      body: body.body ?? '',
      imageUrl,
      createdAt: new Date().toISOString(),
    };
    store.chats.push(msg);
    io.to(`order:${id}`).emit('chat:message', msg);
    return { success: true, data: msg };
  });

  app.post('/v1/orders/:id/voice-token', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    try {
      const voice = createAgoraVoiceToken({
        orderId: order.id,
        userId: 'dev-user',
        ttlSeconds: 900,
      });
      return {
        success: true,
        data: {
          ...voice,
          orderId: order.id,
          orderCode: order.code,
          peerName: order.driverName ?? order.merchantName,
          peerRole: 'DRIVER',
        },
      };
    } catch (err) {
      return reply.status(503).send({
        success: false,
        error: { code: 'VOICE_UNAVAILABLE', message: (err as Error).message },
      });
    }
  });

  // ==========================================================================
  // 3. MIDTRANS WEBHOOK (SHA-512 VERIFIED & IDEMPOTENT)
  // ==========================================================================
  app.post('/v1/webhooks/midtrans', async (request, reply) => {
    const payload = request.body as MidtransWebhookPayload;
    const serverKey = process.env.MIDTRANS_SERVER_KEY ?? 'SB-Mid-server-dev';
    if (!verifyMidtransSignature(payload, serverKey)) {
      return reply.status(403).send({
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'Signature SHA-512 Midtrans tidak valid.' },
      });
    }

    const mapped = mapMidtransStatusToPaymentStatus(
      payload.transaction_status,
      payload.fraud_status,
    );

    const order = store.orders.find(
      (o) => o.id === payload.order_id || o.code === payload.order_id,
    );

    if (order && mapped === 'PAID' && order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'PAID';
      if (order.status === 'PENDING_PAYMENT') {
        const nextStatus: StoreOrder['status'] =
          order.serviceType === 'PURO_KIRIM' ? 'SEARCHING_DRIVER' : 'WAITING_MERCHANT';
        assertOrderTransition(order.status, nextStatus, 'ADMIN');
        order.status = nextStatus;
        order.updatedAt = new Date().toISOString();
        emitOrderChange(order);
      }
    }

    return {
      success: true,
      data: {
        orderId: payload.order_id,
        paymentStatus: mapped,
        orderStatus: order?.status ?? null,
      },
    };
  });

  // ==========================================================================
  // 4. MERCHANT APP ENDPOINTS (PuroMitra)
  // ==========================================================================
  app.get('/v1/merchant/profile', async (request) => {
    const q = request.query as { merchantId?: string };
    const merchant = store.merchants.find((m) => m.id === (q.merchantId ?? 'm-1')) ?? store.merchants[0]!;
    return { success: true, data: merchant };
  });

  app.patch('/v1/merchant/profile', async (request) => {
    const body = (request.body ?? {}) as { merchantId?: string; isOpen?: boolean; openHours?: string };
    const merchant = store.merchants.find((m) => m.id === (body.merchantId ?? 'm-1')) ?? store.merchants[0]!;
    if (typeof body.isOpen === 'boolean') merchant.isOpen = body.isOpen;
    if (body.openHours) merchant.openHours = body.openHours;
    return { success: true, data: merchant };
  });

  app.get('/v1/merchant/products', async (request) => {
    const q = request.query as { merchantId?: string };
    const merchantId = q.merchantId ?? 'm-1';
    return { success: true, data: store.products.filter((p) => p.merchantId === merchantId) };
  });

  app.post('/v1/merchant/products', async (request, reply) => {
    const body = (request.body ?? {}) as {
      merchantId?: string;
      name: string;
      category?: string;
      description?: string;
      priceRp: number;
    };
    const product = {
      id: `item-${randomUUID().slice(0, 6)}`,
      merchantId: body.merchantId ?? 'm-1',
      name: body.name,
      category: body.category ?? 'Makanan Berat',
      description: body.description ?? '',
      priceRp: Math.round(body.priceRp),
      available: true,
      soldToday: 0,
    };
    store.products.unshift(product);
    return reply.status(201).send({ success: true, data: product });
  });

  app.patch('/v1/merchant/products/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { available?: boolean; priceRp?: number };
    const product = store.products.find((p) => p.id === id);
    if (!product) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Produk tidak ditemukan.' },
      });
    }
    if (typeof body.available === 'boolean') product.available = body.available;
    if (typeof body.priceRp === 'number') product.priceRp = Math.round(body.priceRp);
    return { success: true, data: product };
  });

  app.get('/v1/merchant/orders', async (request) => {
    const q = request.query as { merchantId?: string };
    const merchantId = q.merchantId ?? 'm-1';
    return { success: true, data: store.orders.filter((o) => o.merchantId === merchantId) };
  });

  app.post('/v1/merchant/orders/:id/accept', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    try {
      assertOrderTransition(order.status, 'MERCHANT_PREPARING', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    order.status = 'MERCHANT_PREPARING';
    order.updatedAt = new Date().toISOString();
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.post('/v1/merchant/orders/:id/reject', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    try {
      assertOrderTransition(order.status, 'CANCELLED', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    order.status = 'CANCELLED';
    order.cancelReason = body.reason ?? 'Ditolak UMKM';
    order.updatedAt = new Date().toISOString();
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.post('/v1/merchant/orders/:id/ready', async (request, reply) => {
    const { id } = request.params as { id: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    try {
      assertOrderTransition(order.status, 'READY_FOR_PICKUP', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    order.status = 'READY_FOR_PICKUP';
    if (order.fulfillmentType === 'SELF_PICKUP' && !order.pickupPin) {
      order.pickupPin = String(Math.floor(1000 + Math.random() * 8999));
    }
    order.updatedAt = new Date().toISOString();
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.post('/v1/merchant/orders/:id/verify-pickup', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { pin?: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (order.pickupPin && body.pin !== order.pickupPin) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_PIN', message: 'PIN 4-digit pengambilan tidak cocok.' },
      });
    }
    try {
      assertOrderTransition(order.status, 'COMPLETED', 'MERCHANT');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    order.status = 'COMPLETED';
    order.updatedAt = new Date().toISOString();

    const merchant = store.merchants.find((m) => m.id === order.merchantId);
    if (merchant) {
      store.ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: merchant.walletId,
        merchantNetEarningRp: order.breakdown.merchantNetEarningRp,
        driverNetEarningRp: 0,
      });
    }

    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.get('/v1/merchant/wallet', async (request) => {
    const q = request.query as { merchantId?: string };
    const merchant = store.merchants.find((m) => m.id === (q.merchantId ?? 'm-1')) ?? store.merchants[0]!;
    return {
      success: true,
      data: {
        wallet: store.ledger.getWallet(merchant.walletId),
        entries: store.ledger.getLedgerEntries(merchant.walletId),
      },
    };
  });

  app.post('/v1/merchant/wallet/withdraw', async (request, reply) => {
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const body = request.body as { merchantId?: string; amountRp: number };
    const merchant = store.merchants.find((m) => m.id === (body.merchantId ?? 'm-1')) ?? store.merchants[0]!;
    const reqId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();
    const withdrawCode = `WD-M-${Date.now().toString().slice(-6)}`;

    try {
      const payout = await store.ledger.requestWithdraw({
        withdrawRequestId: reqId,
        withdrawCode,
        walletId: merchant.walletId,
        amountRp: parsed.data.amountRp,
        minWithdrawRp: store.config.minWithdrawAmountRp,
        bankCode: merchant.bankCode,
        bankAccountNumber: merchant.bankAccountNumber,
        bankAccountName: merchant.bankAccountName,
      });

      const wdRow = {
        id: reqId,
        code: withdrawCode,
        walletId: merchant.walletId,
        ownerName: merchant.name,
        role: 'UMKM' as const,
        bank: `${merchant.bankCode} ${merchant.bankAccountNumber}`,
        amountRp: parsed.data.amountRp,
        status: 'REQUESTED' as const,
        createdAt: new Date().toISOString(),
      };
      if (!store.withdraws.some((w) => w.id === reqId)) {
        store.withdraws.unshift(wdRow);
      }
      return reply.status(201).send({
        success: true,
        data: { withdraw: wdRow, payout, wallet: store.ledger.getWallet(merchant.walletId) },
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
  app.patch('/v1/driver/availability', async (request) => {
    const body = (request.body ?? {}) as { driverId?: string; isOnline: boolean };
    const driver = store.drivers.find((d) => d.id === (body.driverId ?? 'd-1')) ?? store.drivers[0]!;
    driver.isOnline = Boolean(body.isOnline);
    return { success: true, data: driver };
  });

  app.patch('/v1/driver/location', async (request, reply) => {
    const parsed = DriverLocationUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const driver = store.drivers.find((d) => d.id === (parsed.data.driverId ?? 'd-1')) ?? store.drivers[0]!;
    driver.lat = parsed.data.lat;
    driver.lng = parsed.data.lng;
    const updatedAt = new Date().toISOString();
    if (parsed.data.orderId) {
      io.to(`order:${parsed.data.orderId}`).emit('order:driver:location', {
        driverId: driver.id,
        lat: driver.lat,
        lng: driver.lng,
        orderId: parsed.data.orderId,
      });
    }
    return {
      success: true,
      data: {
        driverId: driver.id,
        lat: driver.lat,
        lng: driver.lng,
        updatedAt,
      },
    };
  });

  app.post('/v1/driver/orders/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { driverId?: string; deliveryProofPhotoUrl?: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });

    const driver = store.drivers.find((d) => d.id === (body.driverId ?? order.driverId ?? 'd-1')) ?? store.drivers[0]!;
    const merchant = store.merchants.find((m) => m.id === order.merchantId);

    // Ensure valid transition to COMPLETED (allow direct ON_DELIVERY -> COMPLETED)
    try {
      assertOrderTransition(order.status, 'COMPLETED', 'DRIVER');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }

    order.status = 'COMPLETED';
    order.deliveryProofPhotoUrl = body.deliveryProofPhotoUrl ?? 'https://media.puro.id/proof.jpg';
    order.updatedAt = new Date().toISOString();
    driver.isBusy = false;
    driver.tripsToday += 1;

    if (order.paymentMethod === 'COD') {
      const codDeductionRp = order.breakdown.driverCommissionRp + order.breakdown.buyerPlatformFeeRp;
      store.ledger.deductCodCommissionFromDeposit({
        orderId: order.id,
        driverWalletId: driver.walletId,
        platformDeductionRp: codDeductionRp,
      });
    } else {
      store.ledger.creditPendingOnOrderCompleted({
        orderId: order.id,
        merchantWalletId: merchant?.walletId,
        merchantNetEarningRp: order.breakdown.merchantNetEarningRp,
        driverWalletId: driver.walletId,
        driverNetEarningRp: order.breakdown.driverNetEarningRp,
      });
    }

    emitOrderChange(order);
    return {
      success: true,
      data: { order, driverWallet: store.ledger.getWallet(driver.walletId) },
    };
  });

  app.get('/v1/driver/wallet', async (request) => {
    const q = request.query as { driverId?: string };
    const driver = store.drivers.find((d) => d.id === (q.driverId ?? 'd-1')) ?? store.drivers[0]!;
    return {
      success: true,
      data: {
        wallet: store.ledger.getWallet(driver.walletId),
        entries: store.ledger.getLedgerEntries(driver.walletId),
      },
    };
  });

  app.post('/v1/driver/wallet/withdraw', async (request, reply) => {
    const parsed = WithdrawRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } });
    }
    const body = request.body as { driverId?: string; amountRp: number };
    const driver = store.drivers.find((d) => d.id === (body.driverId ?? 'd-1')) ?? store.drivers[0]!;
    const reqId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();
    const withdrawCode = `WD-D-${Date.now().toString().slice(-6)}`;

    try {
      const payout = await store.ledger.requestWithdraw({
        withdrawRequestId: reqId,
        withdrawCode,
        walletId: driver.walletId,
        amountRp: parsed.data.amountRp,
        minWithdrawRp: store.config.minWithdrawAmountRp,
        bankCode: driver.bankCode,
        bankAccountNumber: driver.bankAccountNumber,
        bankAccountName: driver.bankAccountName,
      });
      const wdRow = {
        id: reqId,
        code: withdrawCode,
        walletId: driver.walletId,
        ownerName: driver.name,
        role: 'Driver' as const,
        bank: `${driver.bankCode} ${driver.bankAccountNumber}`,
        amountRp: parsed.data.amountRp,
        status: 'REQUESTED' as const,
        createdAt: new Date().toISOString(),
      };
      if (!store.withdraws.some((w) => w.id === reqId)) {
        store.withdraws.unshift(wdRow);
      }
      return reply.status(201).send({
        success: true,
        data: { withdraw: wdRow, payout, wallet: store.ledger.getWallet(driver.walletId) },
      });
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'WITHDRAW_REJECTED', message: (err as Error).message },
      });
    }
  });

  app.post('/v1/driver/wallet/topup-deposit', async (request, reply) => {
    const body = (request.body ?? {}) as {
      driverId?: string;
      amountRp?: number;
      source?: 'QRIS' | 'VA' | 'AVAILABLE';
    };
    const amountRp = Math.round(body.amountRp ?? 0);
    if (amountRp < 10000) {
      return reply.status(400).send({
        success: false,
        error: { code: 'INVALID_AMOUNT', message: 'Minimal top-up deposit COD Rp10.000.' },
      });
    }
    const driver = store.drivers.find((d) => d.id === (body.driverId ?? 'd-1')) ?? store.drivers[0]!;
    const topUpId = (request.headers['idempotency-key'] as string | undefined) ?? randomUUID();

    try {
      store.ledger.topUpDriverDeposit({
        topUpId,
        driverWalletId: driver.walletId,
        amountRp,
        source: body.source ?? 'QRIS',
      });
      return { success: true, data: { wallet: store.ledger.getWallet(driver.walletId) } };
    } catch (err) {
      return reply.status(400).send({
        success: false,
        error: { code: 'TOPUP_FAILED', message: (err as Error).message },
      });
    }
  });

  // ==========================================================================
  // 6. SUPPORT & HELPDESK CS
  // ==========================================================================
  app.get('/v1/support/tickets', async () => ({ success: true, data: store.tickets }));

  app.post('/v1/support/tickets', async (request, reply) => {
    const parsed = CreateSupportTicketSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    const ticket = {
      id: randomUUID(),
      code: `CS-${Date.now().toString().slice(-6)}`,
      role: 'Pembeli' as const,
      orderId: parsed.data.orderId,
      orderCode: parsed.data.orderId,
      category: parsed.data.category,
      priority: parsed.data.priority,
      subject: parsed.data.subject,
      status: 'OPEN' as const,
      messages: [
        {
          id: randomUUID(),
          from: 'USER' as const,
          text: parsed.data.description,
          imageUrl: parsed.data.imageUrl ?? parsed.data.evidencePhotoUrls[0] ?? null,
          time: 'Baru saja',
        },
      ],
      createdAt: new Date().toISOString(),
    };
    store.tickets.unshift(ticket);
    io.emit('support:ticket:new', ticket);
    return reply.status(201).send({ success: true, data: ticket });
  });

  app.post('/v1/support/tickets/:id/messages', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as {
      from?: 'USER' | 'CS';
      text?: string;
      imageUrl?: string;
    };
    const ticket = store.tickets.find((t) => t.id === id || t.code === id);
    if (!ticket) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const imageUrl = body.imageUrl?.trim() || undefined;
    if (imageUrl && !isSafeMediaUrl(imageUrl)) {
      return reply.status(400).send({ success: false, error: { code: 'INVALID_MEDIA_URL' } });
    }
    const msg = {
      id: randomUUID(),
      from: body.from ?? 'USER',
      text: body.text ?? '',
      imageUrl: imageUrl ?? null,
      time: 'Baru saja',
    };
    ticket.messages.push(msg);
    io.to(`ticket:${ticket.id}`).emit('support:message', msg);
    return { success: true, data: msg };
  });

  // ==========================================================================
  // 7. WEB ADMIN ENDPOINTS (Puro Command)
  // ==========================================================================
  app.get('/v1/admin/dashboard', async () => {
    const totalPendingRp =
      store.merchants.reduce((s, m) => s + store.ledger.getWallet(m.walletId).pendingBalanceRp, 0) +
      store.drivers.reduce((s, d) => s + store.ledger.getWallet(d.walletId).pendingBalanceRp, 0);
    const totalAvailableRp =
      store.merchants.reduce((s, m) => s + store.ledger.getWallet(m.walletId).availableBalanceRp, 0) +
      store.drivers.reduce((s, d) => s + store.ledger.getWallet(d.walletId).availableBalanceRp, 0);

    return {
      success: true,
      data: {
        ordersToday: store.orders.length,
        gmvTodayRp: store.orders.reduce((s, o) => s + o.breakdown.grandTotalRp, 0),
        platformRevenueRp: store.orders.reduce((s, o) => s + o.breakdown.platformNetRevenueRp, 0),
        onlineDrivers: store.drivers.filter((d) => d.isOnline).length,
        openMerchants: store.merchants.filter((m) => m.isOpen).length,
        needsDispatchCount: store.orders.filter((o) => o.status === 'NEEDS_ADMIN_DISPATCH').length,
        pendingKycCount: store.kycApplicants.filter((k) => k.status === 'PENDING').length,
        pendingWithdrawCount: store.withdraws.filter((w) => w.status === 'REQUESTED').length,
        openTicketsCount: store.tickets.filter((t) => t.status === 'OPEN').length,
        totalPendingRp,
        totalAvailableRp,
      },
    };
  });

  app.get('/v1/admin/orders/live', async () => ({ success: true, data: store.orders }));

  app.post('/v1/admin/orders/:id/assign-driver', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { driverId?: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    const driver = store.drivers.find((d) => d.id === (body.driverId ?? 'd-2')) ?? store.drivers[0]!;
    try {
      assertOrderTransition(order.status, 'DRIVER_ASSIGNED', 'ADMIN');
    } catch (err) {
      if (err instanceof InvalidStateTransitionError) {
        return reply.status(err.statusCode).send({ success: false, error: { code: err.code, message: err.message } });
      }
      throw err;
    }
    order.driverId = driver.id;
    order.driverName = driver.name;
    order.status = 'DRIVER_ASSIGNED';
    order.updatedAt = new Date().toISOString();
    driver.isBusy = true;
    store.appendAudit('Rizky Pratama', 'DISPATCH', `Assign manual driver ${driver.name}`, order.code);
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.post('/v1/admin/orders/:id/force-cancel', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const order = store.orders.find((o) => o.id === id || o.code === id);
    if (!order) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    order.status = 'CANCELLED';
    order.cancelReason = body.reason ?? 'Force Cancel oleh Admin Ops';
    order.updatedAt = new Date().toISOString();
    store.appendAudit('Rizky Pratama', 'DISPATCH', `Force cancel (${order.cancelReason})`, order.code);
    emitOrderChange(order);
    return { success: true, data: order };
  });

  app.get('/v1/admin/kyc', async () => ({ success: true, data: store.kycApplicants }));

  app.post('/v1/admin/kyc/:id/verify', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { decision: 'APPROVED' | 'REJECTED'; reason?: string };
    const kyc = store.kycApplicants.find((k) => k.id === id);
    if (!kyc) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    kyc.status = body.decision;
    if (body.reason) kyc.rejectReason = body.reason;
    store.appendAudit('Rizky Pratama', 'KYC', `KYC ${body.decision}`, kyc.name);
    return { success: true, data: kyc };
  });

  app.get('/v1/admin/geofence-zones', async () => ({ success: true, data: store.zones }));

  app.patch('/v1/admin/geofence-zones/:code', async (request, reply) => {
    const { code } = request.params as { code: string };
    const body = (request.body ?? {}) as { active: boolean };
    const zone = store.zones.find((z) => z.code === code);
    if (!zone) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    zone.active = Boolean(body.active);
    store.appendAudit('Rizky Pratama', 'CONFIG', `Toggle zona ${zone.name} -> ${zone.active ? 'ON' : 'OFF'}`, zone.code);
    return { success: true, data: zone };
  });

  app.get('/v1/admin/config', async () => ({ success: true, data: store.config }));

  app.patch('/v1/admin/config', async (request) => {
    const patch = (request.body ?? {}) as Partial<SystemConfig>;
    store.config = { ...store.config, ...patch };
    store.appendAudit('Fito Pratama', 'CONFIG', 'Update SystemConfig tarif & komisi', 'SystemConfig');
    return { success: true, data: store.config };
  });

  app.get('/v1/admin/settlements/batches', async () => ({
    success: true,
    data: store.settlementBatches,
  }));

  app.post('/v1/admin/settlements/batches/:id/confirm', async (request, reply) => {
    const { id } = request.params as { id: string };
    const batch = store.settlementBatches.find((b) => b.id === id);
    if (!batch) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (batch.status === 'RELEASED') {
      return { success: true, data: batch };
    }

    // Pindahkan atomik Pending -> Available lewat WalletLedgerService
    const releases: Array<{ walletId: string; amountRp: number }> = [];
    for (const m of store.merchants) {
      const w = store.ledger.getWallet(m.walletId);
      if (w.pendingBalanceRp > 0) releases.push({ walletId: m.walletId, amountRp: w.pendingBalanceRp });
    }
    for (const d of store.drivers) {
      const w = store.ledger.getWallet(d.walletId);
      if (w.pendingBalanceRp > 0) releases.push({ walletId: d.walletId, amountRp: w.pendingBalanceRp });
    }

    store.ledger.releaseSettlementBatch({
      settlementBatchId: batch.batchCode,
      releases,
    });

    batch.status = 'RELEASED';
    batch.releasedAt = new Date().toISOString();
    store.appendAudit('Bambang Suryadi', 'FINANCE', `Konfirmasi Settlement Batch cair ke Bank`, batch.batchCode);
    return { success: true, data: { batch, releasedWallets: releases.length } };
  });

  app.get('/v1/admin/withdraws', async () => ({ success: true, data: store.withdraws }));

  app.post('/v1/admin/withdraws/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { transferRef?: string };
    const wd = store.withdraws.find((w) => w.id === id);
    if (!wd) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    wd.status = 'PAID';
    wd.transferRef = body.transferRef ?? `TR-${Math.floor(100000 + Math.random() * 899999)}`;
    store.appendAudit('Bambang Suryadi', 'FINANCE', `Selesaikan Withdraw ${wd.transferRef}`, wd.ownerName);
    return { success: true, data: wd };
  });

  app.post('/v1/admin/withdraws/:id/reject', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { reason?: string };
    const wd = store.withdraws.find((w) => w.id === id);
    if (!wd) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    if (wd.status === 'REQUESTED') {
      store.ledger.rejectWithdrawReversal({
        withdrawRequestId: wd.id,
        walletId: wd.walletId,
        amountRp: wd.amountRp,
        reason: body.reason ?? 'Nomor rekening tidak cocok',
      });
      wd.status = 'REJECTED';
      wd.rejectReason = body.reason ?? 'Nomor rekening tidak cocok';
      store.appendAudit('Bambang Suryadi', 'FINANCE', `Tolak Withdraw & Reversal saldo`, wd.ownerName);
    }
    return { success: true, data: wd };
  });

  app.get('/v1/admin/audit-logs', async () => ({ success: true, data: store.auditLogs }));
  app.get('/v1/admin/promos', async () => ({ success: true, data: store.promos }));
  app.patch('/v1/admin/promos/:code', async (request, reply) => {
    const { code } = request.params as { code: string };
    const promo = store.promos.find((p) => p.code === code);
    if (!promo) return reply.status(404).send({ success: false, error: { code: 'NOT_FOUND' } });
    promo.active = !promo.active;
    store.appendAudit('Rizky Pratama', 'CONFIG', `Toggle promo ${promo.code}`, promo.code);
    return { success: true, data: promo };
  });

  app.decorate('ledger', store.ledger);
  app.decorate('store', store);

  return app;
}
