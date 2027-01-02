export interface ApiVoiceTokenDto {
  appId: string;
  channelName: string;
  token: string;
  uid: number;
  expiresAt: string;
  orderId: string;
  orderCode: string;
  peerName: string;
  peerRole: 'BUYER' | 'DRIVER' | 'MERCHANT' | 'ADMIN';
}

export interface AgoraVoiceHtmlOptions {
  appId: string;
  channelName: string;
  token: string;
  uid: number;
}

export const AGORA_WEB_SDK_URL = 'https://download.agora.io/sdk/release/AgoraRTC_N-4.22.2.js';

export function deriveAgoraChannelName(orderId: string): string {
  const safe = orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return `puro_order_${safe || 'default'}`;
}

export function deriveAgoraUid(userId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < userId.length; i += 1) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  return (unsigned % 1_999_999_000) + 1000;
}

function safeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildAgoraVoiceMuteScript(muted: boolean): string {
  return `window.__puroVoiceSetMute && window.__puroVoiceSetMute(${muted ? 'true' : 'false'}); true;`;
}

export function buildAgoraVoiceLeaveScript(): string {
  return `window.__puroVoiceLeave && window.__puroVoiceLeave(); true;`;
}

export function buildAgoraVoiceCallHtml(options: AgoraVoiceHtmlOptions): string {
  const payload = safeJsonForInlineScript({
    appId: options.appId,
    channelName: options.channelName,
    token: options.token,
    uid: options.uid,
  });

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  </style>
</head>
<body>
  <script src="${AGORA_WEB_SDK_URL}"></script>
  <script>
    (function () {
      var cfg = ${payload};
      var client = null;
      var localTrack = null;
      var remoteUsers = {};
      var left = false;

      function emit(type, data) {
        try {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ type: type }, data || {})));
          }
        } catch (e) {}
      }

      async function leaveCall() {
        if (left) return;
        left = true;
        try {
          if (localTrack) {
            localTrack.stop();
            localTrack.close();
            localTrack = null;
          }
          if (client) {
            await client.leave();
            client = null;
          }
        } catch (e) {}
        emit('VOICE_STATE', { state: 'ENDED' });
      }

      window.__puroVoiceSetMute = async function (muted) {
        try {
          if (localTrack) {
            await localTrack.setMuted(Boolean(muted));
            emit('VOICE_MUTE', { muted: Boolean(muted) });
          }
        } catch (e) {}
      };

      window.__puroVoiceLeave = function () {
        leaveCall();
      };

      async function start() {
        if (typeof AgoraRTC === 'undefined') {
          emit('VOICE_ERROR', { message: 'Gagal memuat Agora Voice SDK. Periksa koneksi internet.' });
          return;
        }
        try {
          emit('VOICE_STATE', { state: 'CONNECTING' });
          AgoraRTC.setLogLevel(3);
          client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });

          client.on('user-published', async function (user, mediaType) {
            if (mediaType !== 'audio') return;
            await client.subscribe(user, mediaType);
            remoteUsers[String(user.uid)] = user;
            if (user.audioTrack) {
              user.audioTrack.play();
            }
            emit('VOICE_STATE', { state: 'CONNECTED', peerCount: Object.keys(remoteUsers).length });
          });

          client.on('user-joined', function (user) {
            remoteUsers[String(user.uid)] = user;
            emit('VOICE_STATE', { state: 'CONNECTED', peerCount: Object.keys(remoteUsers).length });
          });

          client.on('user-left', function (user) {
            delete remoteUsers[String(user.uid)];
            var count = Object.keys(remoteUsers).length;
            emit('VOICE_STATE', { state: count > 0 ? 'CONNECTED' : 'PEER_LEFT', peerCount: count });
          });

          client.on('connection-state-change', function (curState) {
            if (curState === 'DISCONNECTED' && !left) {
              emit('VOICE_STATE', { state: 'ENDED' });
            }
          });

          await client.join(cfg.appId, cfg.channelName, cfg.token, cfg.uid);
          localTrack = await AgoraRTC.createMicrophoneAudioTrack({
            AEC: true,
            ANS: true,
            AGC: true
          });
          await client.publish([localTrack]);

          var count = Object.keys(remoteUsers).length;
          emit('VOICE_STATE', { state: count > 0 ? 'CONNECTED' : 'WAITING_PEER', peerCount: count });
        } catch (err) {
          var msg = (err && err.message) ? String(err.message) : 'Gagal menyambung panggilan suara.';
          if (/permission|NotAllowedError/i.test(msg)) {
            msg = 'Izin mikrofon ditolak. Aktifkan izin mikrofon aplikasi untuk menelepon.';
          }
          emit('VOICE_ERROR', { message: msg });
        }
      }

      window.addEventListener('beforeunload', function () {
        leaveCall();
      });

      start();
    })();
  </script>
</body>
</html>`;
}
