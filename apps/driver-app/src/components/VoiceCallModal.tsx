import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  buildAgoraVoiceCallHtml,
  buildAgoraVoiceLeaveScript,
  buildAgoraVoiceMuteScript,
  type ApiVoiceTokenDto,
} from '@puro/shared';
import { requestMicrophonePermission } from './requestMicPermission';

interface Props {
  visible: boolean;
  session: ApiVoiceTokenDto | null;
  loading: boolean;
  error: string | null;
  accentColor?: string;
  onClose: () => void;
}

type VoiceUiState = 'CONNECTING' | 'WAITING_PEER' | 'CONNECTED' | 'PEER_LEFT' | 'ENDED';

function formatDuration(totalSecs: number): string {
  const mm = String(Math.floor(totalSecs / 60)).padStart(2, '0');
  const ss = String(totalSecs % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function VoiceCallModal({
  visible,
  session,
  loading,
  error,
  accentColor = '#1F8A5B',
  onClose,
}: Props) {
  const webRef = useRef<WebView | null>(null);
  const [micGranted, setMicGranted] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [callState, setCallState] = useState<VoiceUiState>('CONNECTING');
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsedSecs, setElapsedSecs] = useState(0);

  useEffect(() => {
    if (!visible) {
      setCallState('CONNECTING');
      setRuntimeError(null);
      setMuted(false);
      setElapsedSecs(0);
      setMicDenied(false);
      setMicGranted(false);
      return;
    }

    let alive = true;
    void requestMicrophonePermission('PuroDriver').then((ok) => {
      if (!alive) return;
      setMicGranted(ok);
      setMicDenied(!ok);
    });
    return () => {
      alive = false;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || callState !== 'CONNECTED') return;
    const id = setInterval(() => {
      setElapsedSecs((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [visible, callState]);

  const callHtml = useMemo(() => {
    if (!session) return '';
    return buildAgoraVoiceCallHtml({
      appId: session.appId,
      channelName: session.channelName,
      token: session.token,
      uid: session.uid,
    });
  }, [session]);

  const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        state?: VoiceUiState;
        muted?: boolean;
        message?: string;
      };
      if (msg.type === 'VOICE_STATE' && msg.state) {
        setCallState(msg.state);
      } else if (msg.type === 'VOICE_MUTE' && typeof msg.muted === 'boolean') {
        setMuted(msg.muted);
      } else if (msg.type === 'VOICE_ERROR' && msg.message) {
        setRuntimeError(msg.message);
      }
    } catch {
      // Ignore malformed bridge events
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    webRef.current?.injectJavaScript(buildAgoraVoiceMuteScript(next));
  };

  const handleHangUp = () => {
    webRef.current?.injectJavaScript(buildAgoraVoiceLeaveScript());
    onClose();
  };

  const displayError =
    error ||
    runtimeError ||
    (micDenied ? 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan HP.' : null);

  const statusText = displayError
    ? 'Gagal Menyambung'
    : loading
      ? 'Menyiapkan saluran terenkripsi...'
      : callState === 'CONNECTED'
        ? `Terhubung · ${formatDuration(elapsedSecs)}`
        : callState === 'WAITING_PEER'
          ? 'Memanggil pembeli...'
          : callState === 'PEER_LEFT'
            ? 'Pembeli mengakhiri panggilan'
            : 'Menyambungkan suara...';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleHangUp}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.privacyPill}>
            <Ionicons name="shield-checkmark" size={14} color="#92400E" />
            <Text style={styles.privacyText}>Telepon In-App Aman · Nomor HP Tersembunyi</Text>
          </View>

          <View style={[styles.avatarRing, { borderColor: accentColor }]}>
            <View style={[styles.avatarInner, { backgroundColor: accentColor }]}>
              <Ionicons name="call" size={34} color="#FFFFFF" />
            </View>
          </View>

          <Text style={styles.peerName}>{session?.peerName ?? 'Panggilan Suara PuroDriver'}</Text>
          <Text style={styles.orderCode}>
            {session ? `Order #${session.orderCode} · Agora VoIP` : 'Menghubungkan ke server...'}
          </Text>

          <View style={styles.statusBox}>
            {(loading || callState === 'CONNECTING' || callState === 'WAITING_PEER') &&
              !displayError && <ActivityIndicator size="small" color={accentColor} />}
            <Text style={[styles.statusLabel, displayError && { color: '#BE123C' }]}>
              {statusText}
            </Text>
          </View>

          {displayError && (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          )}

          {!displayError && callState === 'WAITING_PEER' && (
            <Text style={styles.hintText}>
              Notifikasi panggilan sudah dikirim ke ruang chat order. Suara langsung aktif begitu
              lawan bicara mengetuk tombol Telepon.
            </Text>
          )}

          <View style={styles.controlsRow}>
            <Pressable
              style={[styles.ctrlBtn, muted && styles.ctrlBtnMuted]}
              onPress={handleToggleMute}
              disabled={!session || Boolean(displayError)}
            >
              <Ionicons
                name={muted ? 'mic-off' : 'mic'}
                size={24}
                color={muted ? '#FFFFFF' : '#172620'}
              />
              <Text style={[styles.ctrlLabel, muted && { color: '#FFFFFF' }]}>
                {muted ? 'Bisu Aktif' : 'Bisukan'}
              </Text>
            </Pressable>

            <Pressable style={styles.hangupBtn} onPress={handleHangUp}>
              <Ionicons name="call" size={26} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
              <Text style={styles.hangupLabel}>Tutup</Text>
            </Pressable>
          </View>

          {visible && session && micGranted && !displayError && (
            <View style={styles.hiddenEngine} pointerEvents="none">
              <WebView
                ref={webRef}
                originWhitelist={['*']}
                source={{ html: callHtml, baseUrl: 'https://puro-purworejo.vercel.app' }}
                javaScriptEnabled
                domStorageEnabled
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                mediaCapturePermissionGrantType="grant"
                onMessage={handleWebMessage}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 38, 32, 0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: '#172620',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 34,
    alignItems: 'center',
    gap: 12,
  },
  privacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF6D8',
    borderWidth: 1.5,
    borderColor: '#172620',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  privacyText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#92400E',
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    backgroundColor: '#F6FBF8',
  },
  avatarInner: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    borderColor: '#172620',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerName: {
    fontSize: 21,
    fontWeight: '900',
    color: '#172620',
    textAlign: 'center',
  },
  orderCode: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#52655D',
    marginTop: -6,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F4F7F5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  statusLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#172620',
    fontVariant: ['tabular-nums'],
  },
  errorCard: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1.5,
    borderColor: '#E11D48',
    borderRadius: 14,
    padding: 12,
    width: '100%',
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#9F1239',
    textAlign: 'center',
  },
  hintText: {
    fontSize: 12,
    color: '#52655D',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginTop: 10,
    width: '100%',
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF6D8',
    borderWidth: 2,
    borderColor: '#172620',
    borderRadius: 999,
    paddingVertical: 14,
  },
  ctrlBtnMuted: {
    backgroundColor: '#172620',
  },
  ctrlLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172620',
  },
  hangupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#E11D48',
    borderWidth: 2,
    borderColor: '#172620',
    borderRadius: 999,
    paddingVertical: 14,
  },
  hangupLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hiddenEngine: {
    width: 1,
    height: 1,
    opacity: 0.01,
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
});
