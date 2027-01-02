import { createHash, timingSafeEqual } from 'node:crypto';

export interface MidtransGrossAmountInfo {
  original_amount?: string;
  gross_amount?: string;
  customer_imposed_payment_fee?: string;
  customer_imposed_fee_percentage?: string;
}

export interface MidtransMetadata {
  extra_info?: {
    gross_amount_info?: MidtransGrossAmountInfo;
  };
}

export interface MidtransWebhookPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
  metadata?: MidtransMetadata;
}

export interface MidtransStatusApiResponse {
  status_code?: string;
  order_id?: string;
  gross_amount?: string;
  transaction_status?: string;
  transaction_id?: string;
  payment_type?: string;
  fraud_status?: string;
  metadata?: MidtransMetadata;
}

/**
 * Verifikasi nominal pembayaran Midtrans:
 * - Default: `gross_amount` harus sama persis dengan `expectedOrderRp`.
 * - Jika akun Midtrans mengaktifkan Customer Imposed Fee (mis. di Sandbox), Midtrans menambahkan
 *   biaya channel ke `gross_amount` sambil mencatat nominal asli order di
 *   `metadata.extra_info.gross_amount_info.original_amount`. Terima hanya jika
 *   `original_amount === expectedOrderRp` DAN `gross_amount >= expectedOrderRp` (anti-underpayment).
 */
export function matchesMidtransOrderAmount(
  payload: { gross_amount?: string; metadata?: MidtransMetadata },
  expectedOrderRp: number,
): boolean {
  const incomingGrossRp = Math.round(Number(payload.gross_amount));
  if (!Number.isFinite(incomingGrossRp)) return false;
  if (incomingGrossRp === expectedOrderRp) return true;

  const originalRaw = payload.metadata?.extra_info?.gross_amount_info?.original_amount;
  if (originalRaw !== undefined) {
    const originalRp = Math.round(Number(originalRaw));
    if (
      Number.isFinite(originalRp) &&
      originalRp === expectedOrderRp &&
      incomingGrossRp >= expectedOrderRp
    ) {
      return true;
    }
  }
  return false;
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

/**
 * Midtrans Multiple Server Keys memisahkan Server Key (untuk API) dan Signature Secret Key
 * (`MIDTRANS_WEBHOOK_SECRET`) untuk menandatangani webhook SHA-512.
 * Kembalikan daftar secret yang sah agar kompatibel dengan sistem baru maupun akun legacy.
 */
export function getMidtransWebhookSecrets(): string[] {
  const secrets = new Set<string>();
  const dedicated = process.env.MIDTRANS_WEBHOOK_SECRET?.trim();
  if (dedicated) secrets.add(dedicated);
  secrets.add(getMidtransServerKey());
  return Array.from(secrets);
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
 * SHA512(order_id + status_code + gross_amount + secretKey)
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

export function verifyMidtransSignatureAny(
  payload: MidtransWebhookPayload,
  secrets: ReadonlyArray<string>,
): boolean {
  return secrets.some((secret) => verifyMidtransSignature(payload, secret));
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

export function hasRealMidtransServerKey(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  return Boolean(
    serverKey && serverKey !== 'SB-Mid-server-dev' && !serverKey.includes('REPLACE'),
  );
}

/**
 * Membuat transaksi Midtrans Snap asli saat MIDTRANS_SERVER_KEY aktif.
 * Jika masih dalam mode dev tanpa key real, mengembalikan token sandbox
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
  if (!hasRealMidtransServerKey() || !serverKey) {
    return {
      snapToken: `snap-sandbox-${params.orderCode}`,
      redirectUrl: null,
      isLiveMidtrans: false,
    };
  }

  const endpoint = isMidtransProduction()
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  const webBase = (process.env.PUBLIC_WEB_URL ?? 'https://puro-purworejo.vercel.app')
    .trim()
    .replace(/\/+$/, '');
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
      callbacks: {
        finish: `${webBase}/?payment=done&order_id=${encodeURIComponent(params.orderCode)}`,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Midtrans Snap gagal (HTTP ${res.status})${errText ? `: ${errText.slice(0, 140)}` : ''}`);
  }

  const json = (await res.json()) as { token: string; redirect_url?: string };
  return {
    snapToken: json.token,
    redirectUrl: json.redirect_url ?? null,
    isLiveMidtrans: true,
  };
}

/**
 * Menarik status pembayaran langsung dari Midtrans Core API `/v2/{order_id}/status`
 * sebagai backup aktif selain webhook (butuh izin Core API: Read).
 */
export async function fetchMidtransTransactionStatus(
  orderCode: string,
): Promise<MidtransStatusApiResponse | null> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!hasRealMidtransServerKey() || !serverKey) return null;

  const base = isMidtransProduction()
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';
  const auth = Buffer.from(`${serverKey}:`).toString('base64');
  const res = await fetch(`${base}/v2/${encodeURIComponent(orderCode)}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Basic ${auth}`,
    },
  });

  if (!res.ok) return null;
  const json = (await res.json()) as MidtransStatusApiResponse;
  if (json.status_code === '404') return null;
  return json;
}
