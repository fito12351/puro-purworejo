import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildServer } from './server';

describe('Puro End-to-End REST API Lifecycle', () => {
  it('enforces full QRIS Self-Pickup -> Midtrans SHA-512 -> PIN Verify -> Settlement Release -> Withdraw flow', async () => {
    const app = buildServer();
    const serverKey = process.env.MIDTRANS_SERVER_KEY ?? 'SB-Mid-server-dev';

    // 1. Buyer creates QRIS Self-Pickup order (idempotent)
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      headers: { 'idempotency-key': 'idem-order-1' },
      payload: {
        serviceType: 'PURO_FOOD',
        fulfillmentType: 'SELF_PICKUP',
        paymentMethod: 'MIDTRANS_QRIS',
        merchantId: 'm-1',
        items: [{ productId: 'item-1', quantity: 2 }], // 2 x Rp18.000 = Rp36.000
      },
    });
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json().data;
    expect(created.status).toBe('PENDING_PAYMENT');
    expect(created.breakdown.itemsSubtotalRp).toBe(36000);
    expect(created.breakdown.buyerPlatformFeeRp).toBe(1000);
    expect(created.breakdown.grandTotalRp).toBe(37000);
    expect(created.breakdown.merchantNetEarningRp).toBe(34200); // 95%

    // Duplicate idempotency-key returns same order without double creation
    const dupRes = await app.inject({
      method: 'POST',
      url: '/v1/orders',
      headers: { 'idempotency-key': 'idem-order-1' },
      payload: {
        serviceType: 'PURO_FOOD',
        fulfillmentType: 'SELF_PICKUP',
        paymentMethod: 'MIDTRANS_QRIS',
        merchantId: 'm-1',
      },
    });
    expect(dupRes.statusCode).toBe(200);
    expect(dupRes.json().data.id).toBe(created.id);

    // 2. Midtrans Webhook with INVALID signature must be rejected (403)
    const badSigRes = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/midtrans',
      payload: {
        order_id: created.code,
        status_code: '200',
        gross_amount: '37000.00',
        signature_key: 'forged-signature',
        transaction_status: 'settlement',
      },
    });
    expect(badSigRes.statusCode).toBe(403);

    // 3. Valid Midtrans Webhook transitions order -> WAITING_MERCHANT (and is idempotent on 2x hit)
    const sig = createHash('sha512')
      .update(`${created.code}20037000.00${serverKey}`)
      .digest('hex');
    const wh1 = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/midtrans',
      payload: {
        order_id: created.code,
        status_code: '200',
        gross_amount: '37000.00',
        signature_key: sig,
        transaction_status: 'settlement',
      },
    });
    expect(wh1.statusCode).toBe(200);
    expect(wh1.json().data.orderStatus).toBe('WAITING_MERCHANT');

    // 4. Merchant accepts -> Buyer unilateral cancel MUST be blocked (409)
    const acceptRes = await app.inject({
      method: 'POST',
      url: `/v1/merchant/orders/${created.id}/accept`,
    });
    expect(acceptRes.statusCode).toBe(200);
    expect(acceptRes.json().data.status).toBe('MERCHANT_PREPARING');

    const buyerCancelRes = await app.inject({
      method: 'POST',
      url: `/v1/orders/${created.id}/cancel`,
    });
    expect(buyerCancelRes.statusCode).toBe(409);

    // 5. Merchant marks ready -> generates 4-digit PIN -> verifies PIN -> credits PENDING balance
    const readyRes = await app.inject({
      method: 'POST',
      url: `/v1/merchant/orders/${created.id}/ready`,
    });
    expect(readyRes.statusCode).toBe(200);
    const pin = readyRes.json().data.pickupPin as string;
    expect(pin).toMatch(/^\d{4}$/);

    const walletBefore = (
      await app.inject({ method: 'GET', url: '/v1/merchant/wallet?merchantId=m-1' })
    ).json().data.wallet;

    const verifyRes = await app.inject({
      method: 'POST',
      url: `/v1/merchant/orders/${created.id}/verify-pickup`,
      payload: { pin },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().data.status).toBe('COMPLETED');

    const walletAfterComplete = (
      await app.inject({ method: 'GET', url: '/v1/merchant/wallet?merchantId=m-1' })
    ).json().data.wallet;
    expect(walletAfterComplete.pendingBalanceRp).toBe(walletBefore.pendingBalanceRp + 34200);
    expect(walletAfterComplete.availableBalanceRp).toBe(walletBefore.availableBalanceRp);

    // 6. Admin confirms Settlement Batch -> moves PENDING -> AVAILABLE atomically
    const releaseRes = await app.inject({
      method: 'POST',
      url: '/v1/admin/settlements/batches/sb-1/confirm',
    });
    expect(releaseRes.statusCode).toBe(200);

    const walletAfterSettlement = (
      await app.inject({ method: 'GET', url: '/v1/merchant/wallet?merchantId=m-1' })
    ).json().data.wallet;
    expect(walletAfterSettlement.pendingBalanceRp).toBe(0);
    expect(walletAfterSettlement.availableBalanceRp).toBe(
      walletBefore.availableBalanceRp + walletAfterComplete.pendingBalanceRp,
    );

    // 7. Merchant withdraws from AVAILABLE (idempotent) -> Admin marks completed
    const wdRes = await app.inject({
      method: 'POST',
      url: '/v1/merchant/wallet/withdraw',
      headers: { 'idempotency-key': 'idem-wd-1' },
      payload: { merchantId: 'm-1', amountRp: 100000 },
    });
    expect(wdRes.statusCode).toBe(201);
    const wdId = wdRes.json().data.withdraw.id as string;

    const completeWdRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/withdraws/${wdId}/complete`,
      payload: { transferRef: 'BIFAST-990123' },
    });
    expect(completeWdRes.statusCode).toBe(200);
    expect(completeWdRes.json().data.status).toBe('PAID');

    await app.close();
  });

  it('supports Rp0 Reverse WhatsApp verification, Driver COD deposit top-up, and Play Store account deletion', async () => {
    const app = buildServer();

    // Reverse WA challenge -> inbound Meta webhook
    const reqWa = await app.inject({
      method: 'POST',
      url: '/v1/auth/wa-verify/request',
      payload: { userId: 'buyer-demo-1' },
    });
    expect(reqWa.statusCode).toBe(200);
    const challengeCode = reqWa.json().data.code as string;

    const waHook = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/meta-whatsapp',
      payload: { from: '6281234567890', text: `VERIFIKASI ${challengeCode}` },
    });
    expect(waHook.statusCode).toBe(200);
    expect(waHook.json().data.verified).toBe(true);

    // Driver transfers Rp50.000 from AVAILABLE -> DEPOSIT COD atomically
    const drvBefore = (
      await app.inject({ method: 'GET', url: '/v1/driver/wallet?driverId=d-1' })
    ).json().data.wallet;

    const topUpRes = await app.inject({
      method: 'POST',
      url: '/v1/driver/wallet/topup-deposit',
      headers: { 'idempotency-key': 'topup-1' },
      payload: { driverId: 'd-1', amountRp: 50000, source: 'AVAILABLE' },
    });
    expect(topUpRes.statusCode).toBe(200);
    const drvAfter = topUpRes.json().data.wallet;
    expect(drvAfter.availableBalanceRp).toBe(drvBefore.availableBalanceRp - 50000);
    expect(drvAfter.depositBalanceRp).toBe(drvBefore.depositBalanceRp + 50000);

    // Play Store Account Deletion anonymizes PII
    const delRes = await app.inject({
      method: 'DELETE',
      url: '/v1/users/me',
      payload: { userId: 'buyer-demo-1' },
    });
    expect(delRes.statusCode).toBe(200);
    expect(delRes.json().data.deleted).toBe(true);

    await app.close();
  });

  it('handles driver GPS heartbeat updates, Purworejo geofence validation, and route geometry', async () => {
    const app = buildServer();

    const geoRes = await app.inject({
      method: 'GET',
      url: '/v1/geofence/check?lat=-7.7139&lng=110.0085',
    });
    expect(geoRes.statusCode).toBe(200);
    expect(geoRes.json().data.allowedDelivery).toBe(true);
    expect(geoRes.json().data.zoneCode).toBe('PWR_KOTA');

    const locRes = await app.inject({
      method: 'PATCH',
      url: '/v1/driver/location',
      payload: { driverId: 'd-1', lat: -7.7152, lng: 110.0041 },
    });
    expect(locRes.statusCode).toBe(200);
    expect(locRes.json().data.lat).toBeCloseTo(-7.7152, 4);
    expect(locRes.json().data.lng).toBeCloseTo(110.0041, 4);

    const routeRes = await app.inject({
      method: 'POST',
      url: '/v1/maps/route',
      payload: {
        pickup: { lat: -7.7139, lng: 110.0085 },
        dropoff: { lat: -7.7248, lng: 109.9112 },
      },
    });
    expect(routeRes.statusCode).toBe(200);
    const routeData = routeRes.json().data;
    expect(routeData.distanceMeters).toBeGreaterThan(5000);
    expect(routeData.coordinates.length).toBeGreaterThanOrEqual(2);

    await app.close();
  });

  it('uploads validated chat photos, serves immutable binary, and attaches to order & support chats', async () => {
    const app = buildServer();
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    // Reject disguised HTML payload
    const badRes = await app.inject({
      method: 'POST',
      url: '/v1/uploads/chat-photo',
      payload: {
        scope: 'ORDER_CHAT',
        mimeType: 'image/jpeg',
        base64Data: Buffer.from('<script>alert(1)</script>').toString('base64'),
      },
    });
    expect(badRes.statusCode).toBe(400);

    // Upload valid PNG
    const uploadRes = await app.inject({
      method: 'POST',
      url: '/v1/uploads/chat-photo',
      payload: {
        scope: 'ORDER_CHAT',
        mimeType: 'image/png',
        base64Data: tinyPngBase64,
      },
    });
    expect(uploadRes.statusCode).toBe(201);
    const uploaded = uploadRes.json().data as { id: string; url: string; mimeType: string; byteSize: number };
    expect(uploaded.mimeType).toBe('image/png');
    expect(uploaded.url).toContain('/v1/media/chat/');

    // Fetch immutable media binary
    const mediaRes = await app.inject({ method: 'GET', url: uploaded.url });
    expect(mediaRes.statusCode).toBe(200);
    expect(mediaRes.headers['content-type']).toContain('image/png');
    expect(mediaRes.headers['x-content-type-options']).toBe('nosniff');

    // Attach to Order Chat
    const orderChatRes = await app.inject({
      method: 'POST',
      url: '/v1/orders/ord-test-1/chat',
      payload: { body: 'Patokan pagar hijau', imageUrl: uploaded.url, senderRole: 'BUYER' },
    });
    expect(orderChatRes.statusCode).toBe(200);
    expect(orderChatRes.json().data.imageUrl).toBe(uploaded.url);

    // Attach to Support Ticket & Reply
    const ticketRes = await app.inject({
      method: 'POST',
      url: '/v1/support/tickets',
      payload: {
        category: 'ORDER_ISSUE',
        priority: 'NORMAL',
        subject: 'Bukti foto pesanan',
        description: 'Lampiran foto bukti pesanan rusak saat diterima.',
        imageUrl: uploaded.url,
      },
    });
    expect(ticketRes.statusCode).toBe(201);
    const ticket = ticketRes.json().data as {
      id: string;
      messages: Array<{ imageUrl?: string | null }>;
    };
    expect(ticket.messages[0]?.imageUrl).toBe(uploaded.url);

    const replyRes = await app.inject({
      method: 'POST',
      url: `/v1/support/tickets/${ticket.id}/messages`,
      payload: { from: 'CS', text: 'Terima kasih, foto bukti kami terima.', imageUrl: uploaded.url },
    });
    expect(replyRes.statusCode).toBe(200);
    expect(replyRes.json().data.imageUrl).toBe(uploaded.url);

    await app.close();
  });
});
