import { RtcRole, RtcTokenBuilder } from 'agora-token';
import { deriveAgoraChannelName, deriveAgoraUid } from '@puro/shared';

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

  const ttlSeconds = Math.max(60, Math.min(3600, params.ttlSeconds ?? 900));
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
