import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
} from './auth.service';
import {
  signMidtransWebhookPayload,
  verifyMidtransSignature,
} from './midtrans.service';

describe('Production Auth & Midtrans Security Services', () => {
  it('hashes and verifies passwords with bcryptjs and signs/verifies JWT roles', async () => {
    const hash = await hashPassword('PuroAdmin2026!');
    expect(hash).not.toBe('PuroAdmin2026!');
    expect(await verifyPassword('PuroAdmin2026!', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);

    const token = signAccessToken({
      sub: 'user-123',
      email: 'admin@puro.id',
      roles: ['SUPER_ADMIN', 'ADMIN'],
      merchantId: null,
      driverId: null,
    });

    const decoded = verifyAccessToken(token);
    expect(decoded?.sub).toBe('user-123');
    expect(decoded?.roles).toContain('SUPER_ADMIN');
    expect(verifyAccessToken('invalid.jwt.token')).toBeNull();
  });

  it('produces valid SHA-512 Midtrans signatures matching verifier', () => {
    const sig = signMidtransWebhookPayload({
      orderId: 'PURO-123456-78',
      statusCode: '200',
      grossAmount: '37000.00',
      serverKey: 'SB-Mid-server-test',
    });

    expect(
      verifyMidtransSignature(
        {
          order_id: 'PURO-123456-78',
          status_code: '200',
          gross_amount: '37000.00',
          signature_key: sig,
          transaction_status: 'settlement',
        },
        'SB-Mid-server-test',
      ),
    ).toBe(true);
  });
});
