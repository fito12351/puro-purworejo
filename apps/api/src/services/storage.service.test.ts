import { describe, expect, it } from 'vitest';
import {
  decodeAndValidateChatPhoto,
  isSafeMediaUrl,
  MAX_CHAT_PHOTO_BYTES,
} from './storage.service';

// Minimal valid 1x1 PNG binary
const VALID_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

// Minimal valid JPEG header + EOI
const VALID_JPEG_BASE64 = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]).toString('base64');

describe('storage.service chat photo validation', () => {
  it('accepts valid PNG and strips data URI prefix', () => {
    const res = decodeAndValidateChatPhoto(`data:image/png;base64,${VALID_PNG_BASE64}`, 'image/png');
    expect(res.mimeType).toBe('image/png');
    expect(res.extension).toBe('png');
    expect(res.byteSize).toBeGreaterThan(20);
  });

  it('detects JPEG magic bytes accurately', () => {
    const res = decodeAndValidateChatPhoto(VALID_JPEG_BASE64, 'image/jpeg');
    expect(res.mimeType).toBe('image/jpeg');
    expect(res.extension).toBe('jpg');
  });

  it('rejects disguised HTML/SVG payloads even when declared as image/jpeg', () => {
    const fakeSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64');
    expect(() => decodeAndValidateChatPhoto(fakeSvg, 'image/jpeg')).toThrow(/JPG, PNG, atau WebP/i);
  });

  it('rejects oversized uploads above 1.5 MB', () => {
    const huge = Buffer.alloc(MAX_CHAT_PHOTO_BYTES + 16, 0);
    huge[0] = 0xff;
    huge[1] = 0xd8;
    huge[2] = 0xff;
    expect(() => decodeAndValidateChatPhoto(huge.toString('base64'), 'image/jpeg')).toThrow(/1,5 MB/i);
  });

  it('validates safe media URLs and blocks javascript/data injection', () => {
    expect(isSafeMediaUrl('https://puro-api-purworejo.vercel.app/v1/media/chat/cm_12345678')).toBe(true);
    expect(isSafeMediaUrl('/v1/media/chat/cm_12345678')).toBe(true);
    expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeMediaUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeMediaUrl('')).toBe(false);
  });
});
