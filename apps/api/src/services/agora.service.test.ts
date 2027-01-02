import { describe, expect, it } from 'vitest';
import { createAgoraVoiceToken } from './agora.service';

describe('Agora Voice Token Service', () => {
  it('signs a valid Agora AccessToken2 (007...) for an order channel', () => {
    const res = createAgoraVoiceToken({
      orderId: 'ord-purworejo-123',
      userId: 'usr-driver-1',
      appId: '370dadb567b04add92c03ea771d61cea',
      appCertificate: '00000000000000000000000000000000',
      ttlSeconds: 900,
    });
    expect(res.appId).toBe('370dadb567b04add92c03ea771d61cea');
    expect(res.channelName).toBe('puro_order_ord-purworejo-123');
    expect(res.token.startsWith('007')).toBe(true);
    expect(res.token.length).toBeGreaterThan(80);
    expect(res.uid).toBeGreaterThanOrEqual(1000);
    expect(new Date(res.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('throws clear error when Agora env credentials are missing', () => {
    const prevId = process.env.AGORA_APP_ID;
    const prevCert = process.env.AGORA_APP_CERTIFICATE;
    delete process.env.AGORA_APP_ID;
    delete process.env.AGORA_APP_CERTIFICATE;
    try {
      expect(() =>
        createAgoraVoiceToken({
          orderId: 'ord-1',
          userId: 'usr-1',
        }),
      ).toThrow(/AGORA_APP_ID/);
    } finally {
      if (prevId !== undefined) process.env.AGORA_APP_ID = prevId;
      if (prevCert !== undefined) process.env.AGORA_APP_CERTIFICATE = prevCert;
    }
  });
});
