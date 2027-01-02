import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { UserRole } from '@puro/shared';

export interface JwtPayload {
  sub: string;
  email: string | null;
  roles: UserRole[];
  merchantId?: string | null;
  driverId?: string | null;
}

const DEV_FALLBACK_SECRET = 'puro-purworejo-dev-jwt-secret-change-in-prod';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET wajib diset minimal 16 karakter di production mode!');
  }
  return DEV_FALLBACK_SECRET;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '30d' });
}

export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (!decoded || typeof decoded.sub !== 'string') return null;
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function getAuthFromRequest(request: FastifyRequest): JwtPayload | null {
  const token = extractBearerToken(request);
  if (!token) return null;
  return verifyAccessToken(token);
}

export function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
  allowedRoles?: ReadonlyArray<UserRole>,
): JwtPayload | null {
  const auth = getAuthFromRequest(request);
  if (!auth) {
    void reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Sesi login diperlukan. Silakan masuk terlebih dahulu.' },
    });
    return null;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const ok = auth.roles.some((r) => allowedRoles.includes(r));
    if (!ok) {
      void reply.status(403).send({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Akun Anda tidak memiliki akses ke fitur ini.' },
      });
      return null;
    }
  }

  return auth;
}

export async function verifyGoogleIdToken(idToken: string): Promise<{
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
} | null> {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
      aud?: string;
    };
    if (!data.sub || !data.email) return null;
    if (data.email_verified !== 'true' && data.email_verified !== true) {
      return null;
    }
    const expectedClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (process.env.NODE_ENV === 'production' && !expectedClientId) {
      return null;
    }
    if (expectedClientId && data.aud !== expectedClientId) {
      return null;
    }
    return {
      googleId: data.sub,
      email: data.email.toLowerCase(),
      fullName: data.name ?? data.email.split('@')[0] ?? 'Pengguna Puro',
      avatarUrl: data.picture,
    };
  } catch {
    return null;
  }
}
