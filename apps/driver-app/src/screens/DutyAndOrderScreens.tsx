import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { SoftyPressable, SoftyPulseDot, SoftyRadarRings } from '../components/SoftyMotion';
import { INITIAL_DRIVER_CHAT_MSGS, type DriverChatMsg } from '../data/driverData';
import { driverTheme as t, formatRp } from '../theme';

/* ============================================================================
 * SCREEN 1: BERANDA RADAR & SAKLAR ONLINE/OFFLINE (Stitch BerandaRadar.html)
 * ============================================================================ */
export function RadarHomeScreen({
  isOnline,
  todayTrips,
  todayEarnRp,
  depositCodRp,
  hasActiveJob,
  activeIssue,
  onToggleOnline,
  onSimulateOffer,
  onOpenActiveOrder,
  onOpenEmergency,
}: {
  isOnline: boolean;
  todayTrips: number;
  todayEarnRp: number;
  depositCodRp: number;
  hasActiveJob: boolean;
  activeIssue: string | null;
  onToggleOnline: () => void;
  onSimulateOffer: () => void;
  onOpenActiveOrder: () => void;
  onOpenEmergency: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 108 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Compact Dark Forest Top Bar */}
      <View style={[styles.darkHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.driverRow}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverInitials}>BS</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameStarRow}>
              <Text style={styles.driverName}>Budi Santoso</Text>
              <View style={styles.starPill}>
                <Text style={styles.starPillText}>★ 4.95</Text>
              </View>
            </View>
            <Text style={styles.vehicleSub}>Honda Beat · AA 4512 CL</Text>
          </View>

          <SoftyPressable
            style={[
              styles.onlineToggleBtn,
              isOnline ? styles.onlineBtnOn : styles.onlineBtnOff,
            ]}
            onPress={onToggleOnline}
          >
            {isOnline ? (
              <SoftyPulseDot color="#4ADE80" size={9} />
            ) : (
              <View style={[styles.onlineDot, { backgroundColor: '#94A3B8' }]} />
            )}
            <Text style={styles.onlineToggleText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
          </SoftyPressable>
        </View>
      </View>

      {/* Purworejo Radar Map Card */}
      <View style={styles.mapContainer}>
        <Svg width="100%" height={246} viewBox="0 0 360 246" preserveAspectRatio="xMidYMid slice">
          <Rect x="0" y="0" width="360" height="246" fill="#EDF3EE" />
          <Rect x="16" y="18" width="84" height="54" rx="10" fill="#E1EAE2" />
          <Rect x="122" y="20" width="98" height="48" rx="10" fill="#D4ECD9" />
          <Rect x="238" y="16" width="104" height="52" rx="10" fill="#E1EAE2" />
          <Rect x="20" y="148" width="94" height="66" rx="10" fill="#E1EAE2" />
          <Rect x="226" y="146" width="114" height="68" rx="10" fill="#E1EAE2" />

          {/* Road Network */}
          <Line x1="0" y1="84" x2="360" y2="84" stroke="#FFFFFF" strokeWidth="11" />
          <Line x1="0" y1="136" x2="360" y2="136" stroke="#FFFFFF" strokeWidth="11" />
          <Line x1="112" y1="0" x2="112" y2="246" stroke="#FFFFFF" strokeWidth="10" />
          <Line x1="220" y1="0" x2="220" y2="246" stroke="#FFFFFF" strokeWidth="10" />

          {isOnline && (
            <>
              <Circle cx="170" cy="44" r="28" fill="#F5B82E" opacity="0.26" />
              <Circle cx="282" cy="108" r="22" fill="#168A52" opacity="0.2" />
            </>
          )}

          <SvgText x="170" y="47" fill="#0F663C" fontSize="9.5" fontWeight="800" textAnchor="middle">
            ALUN-ALUN RAMAI
          </SvgText>
          <SvgText x="282" y="184" fill="#667085" fontSize="9" fontWeight="700" textAnchor="middle">
            Pasar Baledono
          </SvgText>
          <SvgText x="66" y="131" fill="#667085" fontSize="8.5" fontWeight="700" textAnchor="middle">
            Jl. Ahmad Yani
          </SvgText>

          {/* Driver Self Marker */}
          <G x="112" y="136">
            <Circle
              cx="0"
              cy="0"
              r="24"
              fill={activeIssue ? t.colors.danger : isOnline ? t.colors.emerald : '#94A3B8'}
              opacity="0.2"
            />
            <Circle
              cx="0"
              cy="0"
              r="12"
              fill={activeIssue ? t.colors.danger : isOnline ? t.colors.emerald : '#64748B'}
              stroke="#FFFFFF"
              strokeWidth="3"
            />
            <Circle cx="0" cy="0" r="4" fill={t.colors.gold} />
          </G>
        </Svg>

        {/* Live Animated Radar Pulse Overlay when ONLINE */}
        {isOnline && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 66,
              left: '16%',
            }}
          >
            <SoftyRadarRings color="#F6C945" size={140} active={isOnline} />
          </View>
        )}

        {/* Top Floating GPS Status Pill */}
        <View style={styles.gpsFloatPill}>
          <View
            style={[
              styles.gpsDot,
              {
                backgroundColor: activeIssue
                  ? t.colors.danger
                  : isOnline
                    ? '#22C55E'
                    : '#94A3B8',
              },
            ]}
          />
          <Text style={styles.gpsFloatText}>
            {activeIssue
              ? `ALERT: ${activeIssue}`
              : isOnline
                ? 'GPS Aktif · Radar Purworejo Kota'
                : 'GPS Nonaktif (Mode Offline)'}
          </Text>
        </View>

        {/* Floating Red SOS Chip */}
        <Pressable style={styles.sosFloatBtn} onPress={onOpenEmergency}>
          <Ionicons name="warning" size={14} color={t.colors.danger} />
          <Text style={styles.sosFloatText}>Lapor Kendala</Text>
        </Pressable>
      </View>

      <View style={styles.bodyPad}>
        {/* Overlapping Today's Performance 3-Col Card */}
        <View style={styles.perfCard}>
          <View style={styles.perfCol}>
            <Text style={styles.perfLabel}>Order Hari Ini</Text>
            <Text style={styles.perfVal}>{todayTrips}</Text>
          </View>
          <View style={styles.perfDiv} />
          <View style={styles.perfCol}>
            <Text style={styles.perfLabel}>Pendapatan</Text>
            <Text style={[styles.perfVal, { color: t.colors.emeraldDark }]}>
              {formatRp(todayEarnRp)}
            </Text>
          </View>
          <View style={styles.perfDiv} />
          <View style={styles.perfCol}>
            <Text style={styles.perfLabel}>Deposit COD</Text>
            <Text style={styles.perfVal}>{formatRp(depositCodRp)}</Text>
            <View style={styles.safeMiniPill}>
              <Text style={styles.safeMiniText}>
                {depositCodRp >= 10000 ? 'Aman' : 'Top-Up!'}
              </Text>
            </View>
          </View>
        </View>

        {/* 90% Ongkir Status Strip */}
        <View style={styles.stripCard}>
          <Ionicons name="flash" size={17} color={t.colors.amber} />
          <Text style={styles.stripText}>
            90% Ongkir Milik Driver · Auto-Offer {isOnline ? 'Aktif' : 'Standby'}
          </Text>
        </View>

        {/* Action Cards for Sandbox Flow */}
        {hasActiveJob ? (
          <Pressable style={styles.emeraldBigBtn} onPress={onOpenActiveOrder}>
            <MaterialCommunityIcons name="motorbike" size={20} color="#FFFFFF" />
            <Text style={styles.emeraldBigBtnText}>Lanjutkan Order Aktif · PURO-0046 →</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.goldBigBtn, !isOnline && { opacity: 0.55 }]}
            onPress={() => {
              if (!isOnline) {
                Alert.alert('Mode Offline', 'Aktifkan saklar ONLINE di pojok kanan atas dulu.');
                return;
              }
              onSimulateOffer();
            }}
          >
            <Ionicons name="notifications-outline" size={19} color={t.colors.forestInk} />
            <Text style={styles.goldBigBtnText}>Simulasi Tawaran Order Masuk (30 dtk)</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 2: OVERLAY TAWARAN ORDER AUTO-OFFER 30 DETIK (Stitch TawaranOrder.html)
 * ============================================================================ */
export function AutoOfferOverlayScreen({
  onAccept,
  onReject,
}: {
  onAccept: () => void;
  onReject: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [secs, setSecs] = useState(24);

  useEffect(() => {
    const id = setInterval(() => {
      setSecs((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (secs === 0) onReject();
  }, [onReject, secs]);

  const progressPct = `${Math.round((secs / 30) * 100)}%` as `${number}%`;

  return (
    <View style={styles.root}>
      {/* Urgent Dark Top Header with Gold Timer */}
      <View style={[styles.offerHeader, { paddingTop: Math.max(insets.top, 14) + 10 }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.offerTitle}>Tawaran Auto-Offer</Text>
            <Text style={styles.offerSub}>Konfirmasi sebelum waktu habis</Text>
          </View>
          <View style={styles.timerBox}>
            <Text style={styles.timerNum}>{secs}</Text>
            <Text style={styles.timerUnit}>dtk</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: progressPct }]} />
        </View>

        <View style={styles.offerBadgesRow}>
          <View style={styles.pillEmerald}>
            <Text style={styles.pillEmeraldText}>PUROFOOD</Text>
          </View>
          <View style={styles.pillGold}>
            <Text style={styles.pillGoldText}>COD Rp38.000</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        {/* Huge Net Earnings Hero Block */}
        <View style={styles.earningsHero}>
          <Text style={styles.earningsLabel}>ESTIMASI ONGKIR BERSIH (90%)</Text>
          <Text style={styles.earningsVal}>Rp10.800</Text>
          <View style={styles.distBadge}>
            <Ionicons name="navigate" size={13} color={t.colors.emeraldDark} />
            <Text style={styles.distBadgeText}>Total Jarak 3.4 km</Text>
          </View>
        </View>

        {/* Route Card */}
        <View style={styles.card}>
          <View style={styles.routeStop}>
            <View style={[styles.stopDot, { backgroundColor: t.colors.emerald }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stopMeta}>Jemput (0.6 km)</Text>
              <Text style={styles.stopTitle}>Warung Bu Siti</Text>
              <Text style={styles.stopAddr}>Jl. Brigjen Katamso No. 21</Text>
            </View>
          </View>

          <View style={styles.routeConnector} />

          <View style={styles.routeStop}>
            <View style={[styles.stopDot, { backgroundColor: t.colors.purple }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stopMeta}>Antar (2.8 km)</Text>
              <Text style={styles.stopTitle}>Bagus Santoso</Text>
              <Text style={styles.stopAddr}>Jl. Tentara Pelajar No. 9, Winong</Text>
            </View>
          </View>
        </View>

        {/* Items Preview */}
        <View style={styles.itemPreviewBar}>
          <Ionicons name="receipt-outline" size={17} color={t.colors.forestInk} />
          <Text style={styles.itemPreviewText}>
            2× Nasi Goreng Kampung, 2× Dawet Ireng Purworejo
          </Text>
        </View>
      </ScrollView>

      {/* Huge Bottom Dual CTA */}
      <View style={[styles.offerFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable style={styles.rejectOfferBtn} onPress={onReject}>
          <Text style={styles.rejectOfferText}>Tolak</Text>
        </Pressable>
        <Pressable style={styles.acceptOfferBtn} onPress={onAccept}>
          <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
          <Text style={styles.acceptOfferText}>TERIMA ORDER</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 3: ORDER AKTIF STEPPER + KONFIRMASI COD (Stitch OrderAktif.html)
 * ============================================================================ */
export function ActiveOrderScreen({
  onBack,
  onOpenEmergency,
  onOpenChat,
  onCompleteOrder,
}: {
  onBack: () => void;
  onOpenEmergency: () => void;
  onOpenChat: () => void;
  onCompleteOrder: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(2); // 1: Pickup, 2: Tiba Tujuan, 3: Selesai

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Order Aktif · PURO-0046</Text>
        <Pressable style={styles.kendalaBtn} onPress={onOpenEmergency}>
          <Ionicons name="shield-outline" size={15} color={t.colors.danger} />
          <Text style={styles.kendalaText}>Kendala</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.bodyPad, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Route Map Preview + Google Maps Deep Link */}
        <View style={styles.miniMapCard}>
          <Svg width="100%" height={140} viewBox="0 0 360 140">
            <Rect x="0" y="0" width="360" height="140" fill="#ECF4EE" />
            <Line x1="0" y1="70" x2="360" y2="70" stroke="#FFFFFF" strokeWidth="10" />
            <Line x1="120" y1="0" x2="120" y2="140" stroke="#FFFFFF" strokeWidth="9" />
            <Line x1="250" y1="0" x2="250" y2="140" stroke="#FFFFFF" strokeWidth="9" />
            <Path
              d="M 80 70 L 250 70 L 250 112"
              stroke={t.colors.emerald}
              strokeWidth="4.5"
              fill="none"
            />
            <Circle cx="80" cy="70" r="8" fill={t.colors.emerald} stroke="#FFFFFF" strokeWidth="2.5" />
            <Circle cx="250" cy="112" r="8" fill={t.colors.purple} stroke="#FFFFFF" strokeWidth="2.5" />
          </Svg>
          <Pressable
            style={styles.navMapsBtn}
            onPress={() =>
              Alert.alert('Navigasi Eksternal', 'Membuka Google Maps menuju Jl. Tentara Pelajar No. 9...')
            }
          >
            <Ionicons name="navigate" size={15} color="#FFFFFF" />
            <Text style={styles.navMapsText}>Buka Navigasi Google Maps ↗</Text>
          </Pressable>
        </View>

        {/* 4-Step Visual Driver Checklist */}
        <View style={styles.card}>
          {(
            [
              [1, '1. Menuju Pickup', true],
              [2, '2. Foto Bukti Pickup', step >= 2],
              [3, '3. Tiba di Tujuan', step >= 2],
              [4, '4. Foto Serah Terima & Selesai', step >= 3],
            ] as const
          ).map(([num, label, done]) => (
            <View key={String(num)} style={styles.checkStepRow}>
              <View
                style={[
                  styles.checkStepCircle,
                  done ? { backgroundColor: t.colors.emerald } : { backgroundColor: t.colors.bg },
                ]}
              >
                <Text style={[styles.checkStepNum, done && { color: '#FFFFFF' }]}>
                  {done ? '✓' : num}
                </Text>
              </View>
              <Text style={[styles.checkStepLabel, done && { color: t.colors.forestInk }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>

        {/* Prominent Gold COD Collection Card */}
        <View style={styles.codBanner}>
          <Text style={styles.codEyebrow}>TAGIH UANG TUNAI (COD) KE PEMBELI</Text>
          <Text style={styles.codAmount}>Rp38.000</Text>
          <Text style={styles.codNote}>
            Potongan platform 10% + biaya layanan otomatis dipotong dari Deposit COD.
          </Text>
        </View>

        {/* Buyer Contact Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.mutedTiny}>Pembeli</Text>
              <Text style={styles.cardTitle}>Bagus Santoso</Text>
              <Text style={styles.mutedSmall}>Jl. Tentara Pelajar No. 9, Winong</Text>
            </View>
            <View style={styles.contactBtns}>
              <Pressable style={styles.chatRoundBtn} onPress={onOpenChat}>
                <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable
                style={styles.callRoundBtn}
                onPress={() => Alert.alert('Hubungi Pembeli', 'Menghubungi Bagus Santoso...')}
              >
                <Ionicons name="call" size={18} color={t.colors.emeraldDark} />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          style={styles.emeraldBigBtn}
          onPress={() => {
            if (step < 2) {
              setStep(2);
            } else {
              setStep(3);
              onCompleteOrder();
            }
          }}
        >
          <Ionicons name="camera" size={20} color="#FFFFFF" />
          <Text style={styles.emeraldBigBtnText}>
            {step < 2 ? 'Ambil Foto Bukti Pickup' : 'Ambil Foto Bukti & Selesaikan'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 16: CHAT PEMBELI & BUKTI ANTAR (Stitch ChatBuktiOrder.html)
 * ============================================================================ */
const DRIVER_QUICK = ['Sudah dekat pagar hijau', 'Mohon ditunggu 5 menit', 'Pesanan sudah sampai'] as const;

export function DriverChatProofScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<DriverChatMsg[]>(INITIAL_DRIVER_CHAT_MSGS);
  const [draft, setDraft] = useState('');

  const send = (text: string, isProofPhoto = false) => {
    const clean = text.trim();
    if (!clean) return;
    setMsgs((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        sender: 'DRIVER',
        text: clean,
        time: 'Baru saja',
        read: true,
        isProofPhoto,
      },
    ]);
    setDraft('');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.cardTitle}>Bagus Santoso</Text>
          <Text style={styles.mutedTiny}>PURO-0046 · COD Rp38.000</Text>
        </View>
        <Pressable
          style={styles.callRoundBtn}
          onPress={() => Alert.alert('Telepon Pembeli', 'Menghubungi Bagus Santoso...')}
        >
          <Ionicons name="call" size={18} color={t.colors.emeraldDark} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        {msgs.map((m) => {
          const isDriver = m.sender === 'DRIVER';
          return (
            <View
              key={m.id}
              style={{
                flexDirection: 'row',
                justifyContent: isDriver ? 'flex-end' : 'flex-start',
              }}
            >
              <View style={[styles.bubble, isDriver ? styles.bubbleMe : styles.bubbleOther]}>
                {m.isProofPhoto && (
                  <View style={styles.proofChip}>
                    <Ionicons name="camera" size={14} color={t.colors.emeraldDark} />
                    <Text style={styles.proofChipText}>Foto Bukti Pengantaran Terlampir</Text>
                  </View>
                )}
                <Text style={[styles.bubbleText, isDriver && { color: '#FFFFFF' }]}>{m.text}</Text>
                <Text style={[styles.bubbleTime, isDriver && { color: '#D1FADF' }]}>{m.time}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.chatFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickScroll}
        >
          {DRIVER_QUICK.map((q) => (
            <Pressable key={q} style={styles.quickChip} onPress={() => send(q)}>
              <Text style={styles.quickChipText}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.composerRow}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => send('Foto bukti serah terima paket telah diunggah.', true)}
          >
            <Ionicons name="camera-outline" size={20} color={t.colors.emeraldDark} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Kirim pesan ke pembeli..."
            placeholderTextColor={t.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => send(draft)}>
            <Ionicons name="send" size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.bg },
  darkHeader: {
    backgroundColor: t.colors.forestInk,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  driverAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: t.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInitials: {
    fontSize: 16,
    fontWeight: '900',
    color: t.colors.forestInk,
  },
  nameStarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  starPill: {
    backgroundColor: 'rgba(245,184,46,0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: t.radius.full,
  },
  starPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.gold,
  },
  vehicleSub: {
    fontSize: 11.5,
    color: '#CBD5E1',
    marginTop: 1,
  },
  onlineToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: t.radius.full,
  },
  onlineBtnOn: { backgroundColor: t.colors.emerald },
  onlineBtnOff: { backgroundColor: '#334155' },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineToggleText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  mapContainer: { position: 'relative' },
  gpsFloatPill: {
    position: 'absolute',
    top: 12,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: t.radius.full,
    ...t.shadow.md,
  },
  gpsDot: { width: 8, height: 8, borderRadius: 4 },
  gpsFloatText: { fontSize: 11.5, fontWeight: '800', color: t.colors.forestInk },
  sosFloatBtn: {
    position: 'absolute',
    bottom: 24,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: t.colors.danger,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: t.radius.full,
    ...t.shadow.md,
  },
  sosFloatText: { fontSize: 11.5, fontWeight: '800', color: t.colors.danger },
  bodyPad: { padding: 16, gap: 14 },
  perfCard: {
    marginTop: -28,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    ...t.shadow.md,
  },
  perfCol: { flex: 1, alignItems: 'center', gap: 3 },
  perfDiv: { width: 1, backgroundColor: t.colors.border },
  perfLabel: { fontSize: 11, fontWeight: '600', color: t.colors.textMuted },
  perfVal: {
    fontSize: 16,
    fontWeight: '900',
    color: t.colors.forestInk,
    fontVariant: ['tabular-nums'],
  },
  safeMiniPill: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: t.radius.full,
  },
  safeMiniText: { fontSize: 10, fontWeight: '800', color: t.colors.emeraldDark },
  stripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.colors.goldSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: t.radius.lg,
    padding: 12,
  },
  stripText: { fontSize: 12.5, fontWeight: '800', color: t.colors.forestInk },
  emeraldBigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 15,
    ...t.shadow.md,
  },
  emeraldBigBtnText: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  goldBigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: t.colors.gold,
    borderRadius: t.radius.full,
    paddingVertical: 15,
    ...t.shadow.md,
  },
  goldBigBtnText: { fontSize: 14.5, fontWeight: '900', color: t.colors.forestInk },
  offerHeader: {
    backgroundColor: t.colors.forestInk,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: t.radius.hero,
    borderBottomRightRadius: t.radius.hero,
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  offerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  offerSub: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  timerBox: {
    backgroundColor: t.colors.gold,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignItems: 'center',
  },
  timerNum: {
    fontSize: 22,
    fontWeight: '900',
    color: t.colors.forestInk,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
  timerUnit: { fontSize: 10, fontWeight: '800', color: t.colors.forestInk },
  progressTrack: {
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: t.colors.gold },
  offerBadgesRow: { flexDirection: 'row', gap: 8 },
  pillEmerald: {
    backgroundColor: t.colors.emerald,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  pillEmeraldText: { fontSize: 11, fontWeight: '900', color: '#FFFFFF' },
  pillGold: {
    backgroundColor: t.colors.goldSoft,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  pillGoldText: { fontSize: 11, fontWeight: '900', color: t.colors.amber },
  earningsHero: {
    backgroundColor: t.colors.emeraldSoft,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderRadius: t.radius.xxl,
    padding: 18,
    alignItems: 'center',
    gap: 5,
  },
  earningsLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: t.colors.emeraldDark,
    letterSpacing: 0.4,
  },
  earningsVal: {
    fontSize: 34,
    fontWeight: '900',
    color: t.colors.emeraldDark,
    fontVariant: ['tabular-nums'],
  },
  distBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  distBadgeText: { fontSize: 12, fontWeight: '800', color: t.colors.emeraldDark },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    gap: 11,
    ...t.shadow.sm,
  },
  routeStop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stopDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  stopMeta: { fontSize: 11.5, fontWeight: '700', color: t.colors.textMuted },
  stopTitle: { fontSize: 15, fontWeight: '800', color: t.colors.forestInk },
  stopAddr: { fontSize: 12.5, color: t.colors.textSecondary },
  routeConnector: {
    width: 2,
    height: 14,
    backgroundColor: t.colors.border,
    marginLeft: 5,
  },
  itemPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 12,
  },
  itemPreviewText: { flex: 1, fontSize: 13, fontWeight: '700', color: t.colors.forestInk },
  offerFooter: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  rejectOfferBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: t.colors.border,
    borderRadius: t.radius.full,
    paddingVertical: 15,
    alignItems: 'center',
  },
  rejectOfferText: { fontSize: 14.5, fontWeight: '800', color: t.colors.textSecondary },
  acceptOfferBtn: {
    flex: 2.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 15,
  },
  acceptOfferText: { fontSize: 15.5, fontWeight: '900', color: '#FFFFFF' },
  topBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: t.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 15.5, fontWeight: '800', color: t.colors.forestInk },
  kendalaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: t.colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: t.radius.full,
  },
  kendalaText: { fontSize: 11.5, fontWeight: '800', color: t.colors.danger },
  miniMapCard: {
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  navMapsBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: t.colors.forestInk,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: t.radius.full,
  },
  navMapsText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  checkStepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkStepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkStepNum: { fontSize: 12, fontWeight: '900', color: t.colors.textMuted },
  checkStepLabel: { fontSize: 13.5, fontWeight: '700', color: t.colors.textMuted },
  codBanner: {
    backgroundColor: t.colors.goldSoft,
    borderWidth: 1.5,
    borderColor: t.colors.gold,
    borderRadius: t.radius.xl,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  codEyebrow: { fontSize: 11.5, fontWeight: '900', color: t.colors.amber, letterSpacing: 0.4 },
  codAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: t.colors.forestInk,
    fontVariant: ['tabular-nums'],
  },
  codNote: {
    fontSize: 11.5,
    color: t.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  cardTitle: { fontSize: 14.5, fontWeight: '800', color: t.colors.forestInk },
  mutedTiny: { fontSize: 11, fontWeight: '600', color: t.colors.textMuted },
  mutedSmall: { fontSize: 12, color: t.colors.textMuted },
  contactBtns: { flexDirection: 'row', gap: 8 },
  chatRoundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callRoundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  bubble: { maxWidth: '82%', borderRadius: 18, padding: 12, gap: 5 },
  bubbleMe: { backgroundColor: t.colors.emeraldDark, borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: t.colors.border,
    borderBottomLeftRadius: 4,
  },
  proofChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  proofChipText: { fontSize: 11, fontWeight: '800', color: t.colors.emeraldDark },
  bubbleText: { fontSize: 13.5, color: t.colors.forestInk, lineHeight: 19 },
  bubbleTime: { fontSize: 10.5, color: t.colors.textMuted, textAlign: 'right' },
  chatFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    paddingTop: 8,
    gap: 8,
  },
  quickScroll: { paddingHorizontal: 14, gap: 8 },
  quickChip: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: t.radius.full,
  },
  quickChipText: { fontSize: 12, fontWeight: '700', color: t.colors.emeraldDark },
  composerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  composerInput: {
    flex: 1,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radius.full,
    paddingHorizontal: 14,
    height: 40,
    fontSize: 13.5,
    color: t.colors.forestInk,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
