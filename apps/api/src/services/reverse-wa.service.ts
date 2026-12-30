import { randomInt } from 'node:crypto';

export interface WaVerificationChallenge {
  userId: string;
  code: string;
  expiresAt: Date;
  waDeepLink: string;
}

/**
 * Reverse WhatsApp Verification (Rp0 via Meta WhatsApp Cloud API Resmi)
 * User menekan tombol di aplikasi -> kirim kode unik ke nomor WA resmi Puro ->
 * pesan inbound gratis (user-initiated) diterima webhook -> nomor WA langsung terverifikasi!
 */
export function createReverseWaChallenge(
  userId: string,
  officialWaNumber: string,
  ttlMinutes = 10,
): WaVerificationChallenge {
  const digits = randomInt(10_000, 99_999);
  const code = `PURO-${digits}`;
  const text = encodeURIComponent(`VERIFIKASI ${code}`);
  const cleanNumber = officialWaNumber.replace(/\D/g, '');

  return {
    userId,
    code,
    expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
    waDeepLink: `https://wa.me/${cleanNumber}?text=${text}`,
  };
}

/** Ekstrak kode PURO-xxxxx dari isi pesan webhook Meta WhatsApp Cloud API */
export function extractVerificationCodeFromWaText(messageText: string): string | null {
  const match = messageText.toUpperCase().match(/\bPURO-\d{5}\b/);
  return match ? match[0] : null;
}
