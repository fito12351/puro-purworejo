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

/**
 * Verifikasi wajib SHA-512 Midtrans:
 * SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
 */
export function verifyMidtransSignature(
  payload: MidtransWebhookPayload,
  serverKey: string,
): boolean {
  if (!payload.signature_key || !serverKey) return false;
  const raw = `${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`;
  const expected = createHash('sha512').update(raw).digest('hex');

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
