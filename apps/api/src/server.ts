import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import {
  calculateOrderBreakdown,
  canUseCod,
  CreateOrderSchema,
  CreateSupportTicketSchema,
  DEFAULT_SYSTEM_CONFIG,
  PricingQuoteSchema,
  WAVE_1_PURWOREJO_ZONES,
} from '@puro/shared';
import { WalletLedgerService } from './services/ledger.service';
import {
  mapMidtransStatusToPaymentStatus,
  type MidtransWebhookPayload,
  verifyMidtransSignature,
} from './services/midtrans.service';
import {
  createReverseWaChallenge,
  extractVerificationCodeFromWaText,
} from './services/reverse-wa.service';

export function buildServer() {
  const app = Fastify({ logger: true });
  const ledger = new WalletLedgerService();

  app.register(cors, { origin: true });

  // Health & Config Check
  app.get('/health', async () => ({
    success: true,
    service: 'puro-api',
    region: 'Kabupaten Purworejo',
    activeZones: WAVE_1_PURWOREJO_ZONES.map((z) => z.code),
    timestamp: new Date().toISOString(),
  }));

  // 1. Pricing Quote (Integer Rupiah, patuh BI MDR QRIS)
  app.post('/v1/pricing/quote', async (request, reply) => {
    const parsed = PricingQuoteSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }

    // Fallback jarak Haversine * 1.35 bila OSRM belum dihubungkan pada mode dev lokal
    const dLat = parsed.data.dropoff
      ? (parsed.data.dropoff.lat - parsed.data.pickup.lat) * 111_320
      : 0;
    const dLng = parsed.data.dropoff
      ? (parsed.data.dropoff.lng - parsed.data.pickup.lng) * 110_200
      : 0;
    const distanceMeters =
      parsed.data.fulfillmentType === 'SELF_PICKUP'
        ? 0
        : Math.max(500, Math.round(Math.hypot(dLat, dLng) * 1.35));

    const breakdown = calculateOrderBreakdown({
      serviceType: parsed.data.serviceType,
      fulfillmentType: parsed.data.fulfillmentType,
      itemsSubtotalRp: parsed.data.itemsSubtotalRp,
      distanceMeters,
      config: DEFAULT_SYSTEM_CONFIG,
    });

    const codCheck = canUseCod({
      fulfillmentType: parsed.data.fulfillmentType,
      grandTotalRp: breakdown.grandTotalRp,
      phoneVerified: true,
      codBlocked: false,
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

  // 2. Reverse WhatsApp Verification (Rp0 Meta Cloud API)
  app.post('/v1/auth/wa-verify/request', async (request) => {
    const body = (request.body ?? {}) as { userId?: string };
    const challenge = createReverseWaChallenge(
      body.userId ?? 'demo-buyer-01',
      process.env.META_WA_OFFICIAL_NUMBER ?? '6281234567890',
    );
    return { success: true, data: challenge };
  });

  app.post('/v1/webhooks/meta-whatsapp', async (request) => {
    const payload = (request.body ?? {}) as { text?: string; from?: string };
    const code = payload.text ? extractVerificationCodeFromWaText(payload.text) : null;
    return {
      success: true,
      data: { verified: Boolean(code), matchedCode: code, senderPhone: payload.from ?? null },
    };
  });

  // 3. Create Order (Validated via @puro/shared)
  app.post('/v1/orders', async (request, reply) => {
    const parsed = CreateOrderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    return reply.status(201).send({
      success: true,
      data: {
        orderCode: `PURO-${Date.now().toString().slice(-6)}`,
        status: parsed.data.paymentMethod === 'COD' ? 'WAITING_MERCHANT' : 'PENDING_PAYMENT',
        serviceType: parsed.data.serviceType,
        fulfillmentType: parsed.data.fulfillmentType,
      },
    });
  });

  // 4. Midtrans Webhook (Wajib SHA-512 Signature Check)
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

    return {
      success: true,
      data: { orderId: payload.order_id, paymentStatus: mapped },
    };
  });

  // 5. Customer Service Ticket Creation
  app.post('/v1/support/tickets', async (request, reply) => {
    const parsed = CreateSupportTicketSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      });
    }
    return reply.status(201).send({
      success: true,
      data: {
        ticketCode: `CS-${Date.now().toString().slice(-6)}`,
        status: 'OPEN',
        ...parsed.data,
      },
    });
  });

  // Expose ledger instance for testing / module wiring
  app.decorate('ledger', ledger);

  const io = new SocketIOServer(app.server, { cors: { origin: '*' } });
  io.on('connection', (socket) => {
    socket.on('order:join', (orderId: string) => {
      void socket.join(`order:${orderId}`);
    });
    socket.on('support:join', (ticketId: string) => {
      void socket.join(`ticket:${ticketId}`);
    });
  });

  return app;
}
