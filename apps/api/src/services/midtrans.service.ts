import { createHash, timingSafeEqual } from 'node:crypto';

export interface MidtransWebhookPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
}

export function isMidtransProduction(): boolean {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true';
}

export function getMidtransServerKey(): string {
  const key = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (key) return key;
  if (isMidtransProduction()) {
    throw new Error('MIDTRANS_SERVER_KEY wajib diset saat MIDTRANS_IS_PRODUCTION=true!');
  }
  return 'SB-Mid-server-dev';
}

export function signMidtransWebhookPayload(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`;
  return createHash('sha512').update(raw).digest('hex');
}

/**
 * Verifikasi wajib SHA-512 Midtrans:
 * SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
 */
export function verifyMidtransSignature(
  payload: MidtransWebhookPayload,
  serverKey: string,
): boolean {
  if (!payload.signature_key || !serverKey) return false;
  const expected = signMidtransWebhookPayload({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    serverKey,
  });

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(payload.signature_key.toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function mapMidtransStatusToPaymentStatus(
  txStatus: string,
  fraudStatus?: string,
): 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' {
  if (txStatus === 'settlement') return 'PAID';
  if (txStatus === 'capture') {
    return fraudStatus === 'accept' || !fraudStatus ? 'PAID' : 'PENDING';
  }
  if (txStatus === 'expire') return 'EXPIRED';
  if (txStatus === 'deny' || txStatus === 'cancel') return 'FAILED';
  return 'PENDING';
}

/**
 * Membuat transaksi Midtrans Snap asli saat MIDTRANS_SERVER_KEY aktif.
 * Jika masih dalam mode Sandbox tanpa key real, mengembalikan token sandbox
 * yang dapat diselesaikan via endpoint sandbox-pay (tetap melalui webhook SHA-512).
 */
export async function createMidtransSnapTransaction(params: {
  orderCode: string;
  grossAmountRp: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
}): Promise<{ snapToken: string; redirectUrl: string | null; isLiveMidtrans: boolean }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const hasRealKey =
    Boolean(serverKey) &&
    serverKey !== 'SB-Mid-server-dev' &&
    !serverKey!.includes('REPLACE');

  if (!hasRealKey) {
    return {
      snapToken: `snap-sandbox-${params.orderCode}`,
      redirectUrl: null,
      isLiveMidtrans: false,
    };
  }

  const endpoint = isMidtransProduction()
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  const auth = Buffer.from(`${serverKey}:`).toString('base64');
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderCode,
        gross_amount: Math.round(params.grossAmountRp),
      },
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail ?? 'pembeli@puro.id',
        phone: params.customerPhone ?? '6281200000000',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Midtrans Snap gagal (HTTP ${res.status})`);
  }

  const json = (await res.json()) as { token: string; redirect_url?: string };
  return {
    snapToken: json.token,
    redirectUrl: json.redirect_url ?? null,
    isLiveMidtrans: true,
  };
}
