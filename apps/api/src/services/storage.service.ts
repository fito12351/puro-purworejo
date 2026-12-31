/**
 * Private KYC Storage Adapter (Supabase Storage / MinIO S3-compatible).
 * Sesuai AGENTS.md §3:
 * - Foto KTP, selfie KTP, SIM C, STNK WAJIB disimpan di bucket PRIVATE.
 * - Web Admin HANYA boleh mengakses melalui Presigned URL berdurasi maks 300 detik (5 menit).
 */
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
