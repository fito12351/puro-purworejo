import { describe, expect, it } from 'vitest';
import {
  AGORA_WEB_SDK_URL,
  buildAgoraVoiceCallHtml,
  buildAgoraVoiceLeaveScript,
  buildAgoraVoiceMuteScript,
  deriveAgoraChannelName,
  deriveAgoraUid,
} from './voice';

describe('Purworejo Shared Agora Voice Engine', () => {
  it('derives deterministic Agora channel names and safe positive numeric UIDs', () => {
    expect(deriveAgoraChannelName('ord-123/abc?test')).toBe('puro_order_ord-123abctest');
    const uid1 = deriveAgoraUid('user-buyer-001');
    const uid2 = deriveAgoraUid('user-buyer-001');
    const uid3 = deriveAgoraUid('user-driver-002');
    expect(uid1).toBe(uid2);
    expect(uid1).not.toBe(uid3);
    expect(uid1).toBeGreaterThanOrEqual(1000);
    expect(uid1).toBeLessThan(2_000_000_000);
  });

  it('builds safe Agora Voice HTML bridge with XSS escaping and mute/leave scripts', () => {
    const html = buildAgoraVoiceCallHtml({
      appId: '370dadb567b04add92c03ea771d61cea',
      channelName: 'puro_order_</script><script>alert(1)</script>',
      token: '007token',
      uid: 4242,
    });
    expect(html).toContain(AGORA_WEB_SDK_URL);
    expect(html).toContain('createMicrophoneAudioTrack');
    expect(html).toContain('__puroVoiceSetMute');
    expect(html).toContain('__puroVoiceLeave');
    expect(html).not.toContain('</script><script>alert(1)');
    expect(buildAgoraVoiceMuteScript(true)).toContain('__puroVoiceSetMute(true)');
    expect(buildAgoraVoiceLeaveScript()).toContain('__puroVoiceLeave');
  });
});
