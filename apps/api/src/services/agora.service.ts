import agoraToken from 'agora-token';
import { deriveAgoraChannelName, deriveAgoraUid } from '@puro/shared';

const { RtcRole, RtcTokenBuilder } = agoraToken;

/** Hard per-call ceiling: 5 minutes (300s) so no call can accidentally stay open overnight. */
export const MAX_VOICE_CALL_TTL_SECONDS = 300;
/**
 * Preventive monthly session cap (max 5 min × 2 participants = 10 participant-min/session).
 * 850 sessions × 10 min = 8,500 participant-min max (safely below Agora's 10,000 free min/mo).
 */
export const MAX_FREE_MONTHLY_VOICE_SESSIONS = 850;

export interface AgoraVoiceTokenResult {
  appId: string;
  channelName: string;
  token: string;
  uid: number;
  expiresAt: string;
}

export function createAgoraVoiceToken(params: {
  orderId: string;
  userId: string;
  ttlSeconds?: number;
  appId?: string;
  appCertificate?: string;
}): AgoraVoiceTokenResult {
  const appId = (params.appId ?? process.env.AGORA_APP_ID ?? '').trim();
  const appCertificate = (params.appCertificate ?? process.env.AGORA_APP_CERTIFICATE ?? '').trim();

  if (!appId || !appCertificate) {
    throw new Error(
      'Layanan telepon in-app (Agora) belum dikonfigurasi di server (AGORA_APP_ID / AGORA_APP_CERTIFICATE).',
    );
  }

  const ttlSeconds = Math.max(60, Math.min(MAX_VOICE_CALL_TTL_SECONDS, params.ttlSeconds ?? MAX_VOICE_CALL_TTL_SECONDS));
  const channelName = deriveAgoraChannelName(params.orderId);
  const uid = deriveAgoraUid(params.userId);
  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    RtcRole.PUBLISHER,
    ttlSeconds,
    ttlSeconds,
  );

  return {
    appId,
    channelName,
    token,
    uid,
    expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
  };
}
