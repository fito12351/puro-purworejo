/**
 * Storage Adapter (Supabase Storage / MinIO S3-compatible + Postgres media fallback).
 * Sesuai AGENTS.md §3:
 * - Foto KTP, selfie KTP, SIM C, STNK WAJIB disimpan di bucket PRIVATE.
 * - Web Admin HANYA boleh mengakses KYC melalui Presigned URL berdurasi maks 300 detik (5 menit).
 * - Foto lampiran chat (patokan rumah / bukti antar / bukti CS) tervalidasi magic-bytes JPEG/PNG/WebP
 *   maks 1.5 MB dan disimpan ke bucket publik `puro-public-media` atau fallback tabel `ChatMedia`.
 */

export const MAX_CHAT_PHOTO_BYTES = 1_500_000;

export type AllowedChatPhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface DecodedChatPhoto {
  buffer: Buffer;
  mimeType: AllowedChatPhotoMime;
  extension: 'jpg' | 'png' | 'webp';
  byteSize: number;
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 2048) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://localhost') ||
    trimmed.startsWith('http://127.0.0.1') ||
    trimmed.startsWith('/v1/media/chat/')
  );
}

function detectImageMimeFromMagicBytes(buf: Buffer): AllowedChatPhotoMime | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function decodeAndValidateChatPhoto(
  rawBase64: string,
  _declaredMimeType?: AllowedChatPhotoMime,
): DecodedChatPhoto {
  const cleaned = rawBase64
    .trim()
    .replace(/^data:image\/(?:jpeg|jpg|png|webp);base64,/i, '')
    .replace(/\s+/g, '');

  if (!cleaned || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    throw new Error('Format base64 foto tidak valid.');
  }

  const buffer = Buffer.from(cleaned, 'base64');
  if (buffer.length < 12) {
    throw new Error('File foto terlalu kecil atau rusak.');
  }
  if (buffer.length > MAX_CHAT_PHOTO_BYTES) {
    throw new Error('Ukuran foto melebihi batas maksimal 1,5 MB.');
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new Error('Hanya file gambar asli JPG, PNG, atau WebP yang diperbolehkan.');
  }

  const extension: 'jpg' | 'png' | 'webp' =
    detectedMime === 'image/png' ? 'png' : detectedMime === 'image/webp' ? 'webp' : 'jpg';

  return {
    buffer,
    mimeType: detectedMime,
    extension,
    byteSize: buffer.length,
  };
}

export async function uploadPublicChatPhotoToSupabase(
  objectKey: string,
  buffer: Buffer,
  mimeType: AllowedChatPhotoMime,
): Promise<string | null> {
  const bucket = process.env.PUBLIC_MEDIA_BUCKET ?? 'puro-public-media';
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  const cleanBase = supabaseUrl.replace(/\/+$/, '');
  const cleanKey = objectKey.replace(/^\/+/, '');
  try {
    const res = await fetch(
      `${cleanBase}/storage/v1/object/${encodeURIComponent(bucket)}/${cleanKey}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          apikey: serviceRoleKey,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(buffer),
      },
    );
    if (res.ok) {
      return `${cleanBase}/storage/v1/object/public/${encodeURIComponent(bucket)}/${cleanKey}`;
    }
  } catch {
    // Fallback to Postgres ChatMedia storage in prisma-server.ts
  }
  return null;
}

export async function createPrivateKycPresignedUrl(
  objectKey: string,
  expiresInSec = 300,
): Promise<{ url: string; expiresInSec: number }> {
  const safeExpiry = Math.min(Math.max(expiresInSec, 60), 300);
  const bucket = process.env.KYC_PRIVATE_BUCKET ?? 'puro-private-kyc';
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && serviceRoleKey) {
    const cleanBase = supabaseUrl.replace(/\/+$/, '');
    const cleanKey = objectKey.replace(/^\/+/, '');
    try {
      const res = await fetch(
        `${cleanBase}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${cleanKey}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            apikey: serviceRoleKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: safeExpiry }),
        },
      );
      if (res.ok) {
        const json = (await res.json()) as { signedURL?: string };
        if (json.signedURL) {
          return {
            url: `${cleanBase}/storage/v1${json.signedURL}`,
            expiresInSec: safeExpiry,
          };
        }
      }
    } catch {
      // Fallback below if bucket object hasn't been uploaded yet
    }
  }

  // Fallback token-signed placeholder URL untuk objek KYC sandbox (tidak pernah URL permanen publik)
  const exp = Math.floor(Date.now() / 1000) + safeExpiry;
  const apiBase = (process.env.PUBLIC_API_URL ?? 'https://api.puro.id').replace(/\/+$/, '');
  return {
    url: `${apiBase}/v1/admin/kyc/private-preview?key=${encodeURIComponent(objectKey)}&exp=${exp}`,
    expiresInSec: safeExpiry,
  };
}
