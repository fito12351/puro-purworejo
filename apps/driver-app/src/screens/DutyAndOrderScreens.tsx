import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buildGoogleMapsNavigationUrl,
  fetchOsrmRoute,
  PURWOREJO_CENTER,
  type ApiOrderDto,
  type LatLng,
} from '@puro/shared';
import { DriverLeafletMap } from '../components/DriverLeafletMap';
import { pickChatPhotoWithPrompt, type PickedChatPhoto } from '../utils/pickChatPhoto';
import { SoftyPressable, SoftyPulseDot, SoftyRadarRings } from '../components/SoftyMotion';
import { type DriverChatMsg } from '../data/driverData';
import { driverTheme as t, formatRp } from '../theme';

/* ============================================================================
 * SCREEN 1: BERANDA RADAR & SAKLAR ONLINE/OFFLINE (Stitch BerandaRadar.html)
 * ============================================================================ */
export function RadarHomeScreen({
  isOnline,
  driverName = 'Mitra PuroDriver',
  driverVehicle = 'Honda Beat',
  driverPlate = 'AA',
  driverRating = 4.9,
  activeOrderCode,
  availableOrderCount = 0,
  todayTrips,
  todayEarnRp,
  depositCodRp,
  hasActiveJob,
  activeIssue,
  driverCoord = PURWOREJO_CENTER,
  gpsMode = 'idle',
  onToggleOnline,
  onSimulateOffer,
  onOpenActiveOrder,
  onOpenEmergency,
}: {
  isOnline: boolean;
  driverName?: string;
  driverVehicle?: string;
  driverPlate?: string;
  driverRating?: number;
  activeOrderCode?: string;
  availableOrderCount?: number;
  todayTrips: number;
  todayEarnRp: number;
  depositCodRp: number;
  hasActiveJob: boolean;
  activeIssue: string | null;
  driverCoord?: LatLng;
  gpsMode?: 'idle' | 'foreground' | 'background' | 'denied';
  onToggleOnline: () => void;
  onSimulateOffer: () => void;
  onOpenActiveOrder: () => void;
  onOpenEmergency: () => void;
}) {
  const insets = useSafeAreaInsets();
  const initials = driverName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'PD';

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
            <Text style={styles.driverInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameStarRow}>
              <Text style={styles.driverName} numberOfLines={1}>{driverName}</Text>
              <View style={styles.starPill}>
                <Text style={styles.starPillText}>★ {driverRating.toFixed(2)}</Text>
              </View>
            </View>
            <Text style={styles.vehicleSub}>{driverVehicle} · {driverPlate}</Text>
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

      {/* Purworejo Live Leaflet OSM Radar Map Card */}
      <View style={styles.mapContainer}>
        <DriverLeafletMap
          height={252}
          center={driverCoord}
          zoom={14}
          showWave1Zones
          fitToBounds={false}
          showZoomControl={false}
          markers={[
            {
              id: 'driver-self',
              lat: driverCoord.lat,
              lng: driverCoord.lng,
              label: activeIssue ? 'Kendala!' : isOnline ? 'Kamu (Online)' : 'Offline',
              role: activeIssue ? 'issue' : 'driver',
              pulse: isOnline,
            },
            ...(isOnline
              ? [
                  {
                    id: 'hotspot-alun',
                    lat: -7.7139,
                    lng: 110.0085,
                    label: 'Alun-Alun Ramai',
                    role: 'pin' as const,
                  },
                ]
              : []),
          ]}
        />

        {/* Live Animated Radar Pulse Overlay when ONLINE */}
        {isOnline && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 56,
              alignSelf: 'center',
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
                ? `GPS ${gpsMode === 'background' ? 'BG+FG' : 'Aktif'} · ${driverCoord.lat.toFixed(4)}, ${driverCoord.lng.toFixed(4)}`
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

        {/* Action Cards for Active Job or Live Available Offer */}
        {hasActiveJob ? (
          <Pressable style={styles.emeraldBigBtn} onPress={onOpenActiveOrder}>
            <MaterialCommunityIcons name="motorbike" size={20} color="#FFFFFF" />
            <Text style={styles.emeraldBigBtnText}>
              Lanjutkan Order Aktif · {activeOrderCode ?? 'Aktif'} →
            </Text>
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
            <Text style={styles.goldBigBtnText}>
              {availableOrderCount > 0
                ? `Lihat Tawaran Order Masuk (${availableOrderCount})`
                : 'Cek Tawaran Order Terdekat (30 dtk)'}
            </Text>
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
  offerOrder,
  onAccept,
  onReject,
}: {
  offerOrder?: ApiOrderDto | null;
  onAccept: () => void;
  onReject: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [secs, setSecs] = useState(30);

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

  if (!offerOrder) {
    return (
      <View style={styles.root}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <Pressable style={styles.iconBtn} onPress={onReject}>
            <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
          </Pressable>
          <Text style={styles.topTitle}>Tawaran Auto-Offer</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }}>
          <Ionicons name="notifications-off-outline" size={38} color={t.colors.textMuted} />
          <Text style={styles.cardTitle}>Tawaran order sudah tidak tersedia</Text>
          <Pressable style={styles.emeraldBigBtn} onPress={onReject}>
            <Text style={styles.emeraldBigBtnText}>Kembali ke Radar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const serviceBadge =
    offerOrder.serviceType === 'PURO_KIRIM'
      ? 'PUROKIRIM'
      : offerOrder.serviceType === 'PURO_MART'
        ? 'PUROMART'
        : 'PUROFOOD';
  const paymentBadge =
    offerOrder.paymentMethod === 'COD'
      ? `COD ${formatRp(offerOrder.breakdown.grandTotalRp)}`
      : `Non-Tunai ${formatRp(offerOrder.breakdown.grandTotalRp)}`;
  const distKm = (Math.max(500, offerOrder.distanceMeters) / 1000).toFixed(1);

  return (
    <View style={styles.root}>
      {/* Urgent Dark Top Header with Gold Timer */}
      <View style={[styles.offerHeader, { paddingTop: Math.max(insets.top, 14) + 10 }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.offerTitle}>Tawaran Auto-Offer</Text>
            <Text style={styles.offerSub}>
              {offerOrder.code} · Konfirmasi sebelum waktu habis
            </Text>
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
            <Text style={styles.pillEmeraldText}>{serviceBadge}</Text>
          </View>
          <View style={styles.pillGold}>
            <Text style={styles.pillGoldText}>{paymentBadge}</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        {/* Huge Net Earnings Hero Block */}
        <View style={styles.earningsHero}>
          <Text style={styles.earningsLabel}>ESTIMASI ONGKIR BERSIH (90%)</Text>
          <Text style={styles.earningsVal}>
            {formatRp(offerOrder.breakdown.driverNetEarningRp)}
          </Text>
          <View style={styles.distBadge}>
            <Ionicons name="navigate" size={13} color={t.colors.emeraldDark} />
            <Text style={styles.distBadgeText}>Total Jarak {distKm} km</Text>
          </View>
        </View>

        {/* Route Card */}
        <View style={styles.card}>
          <View style={styles.routeStop}>
            <View style={[styles.stopDot, { backgroundColor: t.colors.emerald }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stopMeta}>Titik Jemput</Text>
              <Text style={styles.stopTitle}>{offerOrder.merchantName}</Text>
              <Text style={styles.stopAddr}>{offerOrder.pickupAddress}</Text>
            </View>
          </View>

          <View style={styles.routeConnector} />

          <View style={styles.routeStop}>
            <View style={[styles.stopDot, { backgroundColor: t.colors.purple }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stopMeta}>Titik Antar</Text>
              <Text style={styles.stopTitle}>{offerOrder.buyerName}</Text>
              <Text style={styles.stopAddr}>{offerOrder.dropoffAddress}</Text>
            </View>
          </View>
        </View>

        {/* Items Preview */}
        <View style={styles.itemPreviewBar}>
          <Ionicons name="receipt-outline" size={17} color={t.colors.forestInk} />
          <Text style={styles.itemPreviewText}>{offerOrder.itemsSummary}</Text>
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
  activeOrder,
  driverCoord = PURWOREJO_CENTER,
  onBack,
  onOpenEmergency,
  onOpenChat,
  onStartCall,
  onUpdateStep,
  onCompleteOrder,
}: {
  activeOrder?: ApiOrderDto | null;
  driverCoord?: LatLng;
  onBack: () => void;
  onOpenEmergency: () => void;
  onOpenChat: () => void;
  onStartCall?: () => void;
  onUpdateStep?: (nextStatus: 'DRIVER_AT_PICKUP' | 'ON_DELIVERY') => Promise<void>;
  onCompleteOrder: () => void;
}) {
  const insets = useSafeAreaInsets();
  const initialStep: 1 | 2 | 3 =
    activeOrder?.status === 'ON_DELIVERY'
      ? 2
      : activeOrder?.status === 'COMPLETED'
        ? 3
        : 1;
  const [step, setStep] = useState<1 | 2 | 3>(initialStep); // 1: Menuju Pickup, 2: Sedang Antar, 3: Selesai
  const pickupCoord: LatLng = {
    lat: activeOrder?.pickupLat ?? -7.7118,
    lng: activeOrder?.pickupLng ?? 110.0112,
  };
  const dropoffCoord: LatLng = {
    lat: activeOrder?.dropoffLat ?? -7.7215,
    lng: activeOrder?.dropoffLng ?? 110.0014,
  };
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([
    [pickupCoord.lat, pickupCoord.lng],
    [dropoffCoord.lat, dropoffCoord.lng],
  ]);

  useEffect(() => {
    let alive = true;
    const origin = step <= 1 ? driverCoord : pickupCoord;
    const dest = step <= 1 ? pickupCoord : dropoffCoord;
    void fetchOsrmRoute(origin, dest, { timeoutMs: 3000 }).then((res) => {
      if (alive) setRouteCoords(res.coordinates);
    });
    return () => {
      alive = false;
    };
  }, [step, pickupCoord.lat, pickupCoord.lng, dropoffCoord.lat, dropoffCoord.lng]);

  const handleOpenExternalNavigation = async () => {
    const dest = step <= 1 ? pickupCoord : dropoffCoord;
    const url = buildGoogleMapsNavigationUrl(dest.lat, dest.lng);
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Navigasi', `Buka tujuan: ${url}`);
      }
    } catch {
      Alert.alert('Gagal Membuka Google Maps', 'Pastikan aplikasi Google Maps atau browser tersedia.');
    }
  };

  const orderCode = activeOrder?.code ?? 'ORDER-AKTIF';
  const isCod = (activeOrder?.paymentMethod ?? 'COD') === 'COD';
  const codAmountRp = activeOrder?.breakdown.grandTotalRp ?? 0;
  const buyerName = activeOrder?.buyerName ?? 'Pembeli Puro';
  const dropoffAddr = activeOrder?.dropoffAddress ?? 'Kabupaten Purworejo';
  const merchantName = activeOrder?.merchantName ?? 'Mitra UMKM';

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Order Aktif · {orderCode}</Text>
        <Pressable style={styles.kendalaBtn} onPress={onOpenEmergency}>
          <Ionicons name="shield-outline" size={15} color={t.colors.danger} />
          <Text style={styles.kendalaText}>Kendala</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.bodyPad, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Real Leaflet OSM + OSRM Route Preview + Real Google Maps Deep Link */}
        <View style={styles.miniMapCard}>
          <DriverLeafletMap
            height={186}
            center={driverCoord}
            zoom={14}
            markers={[
              { id: 'drv', lat: driverCoord.lat, lng: driverCoord.lng, label: 'Kamu', role: 'driver', pulse: true },
              { id: 'pk', lat: pickupCoord.lat, lng: pickupCoord.lng, label: merchantName.slice(0, 16), role: 'merchant' },
              { id: 'dp', lat: dropoffCoord.lat, lng: dropoffCoord.lng, label: buyerName.slice(0, 16), role: 'dropoff' },
            ]}
            routeCoords={routeCoords}
            routeColor="#1F8A5B"
            showWave1Zones
            fitToBounds
            showZoomControl={false}
          />
          <Pressable
            style={styles.navMapsBtn}
            onPress={() => void handleOpenExternalNavigation()}
          >
            <Ionicons name="navigate" size={15} color="#FFFFFF" />
            <Text style={styles.navMapsText}>
              {step <= 1 ? 'Navigasi ke Lokasi Jemput ↗' : 'Buka Navigasi Google Maps ↗'}
            </Text>
          </Pressable>
        </View>

        {/* 4-Step Visual Driver Checklist */}
        <View style={styles.card}>
          {(
            [
              [1, '1. Menuju Pickup', true],
              [2, '2. Konfirmasi Pickup', step >= 2],
              [3, '3. Menuju Lokasi Pembeli', step >= 2],
              [4, '4. Serah Terima & Selesai', step >= 3],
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

        {/* Prominent Gold COD Collection Card — ONLY for COD orders */}
        {isCod && (
          <View style={styles.codBanner}>
            <Text style={styles.codEyebrow}>TAGIH UANG TUNAI (COD) KE PEMBELI</Text>
            <Text style={styles.codAmount}>{formatRp(codAmountRp)}</Text>
            <Text style={styles.codNote}>
              Potongan platform 10% + biaya layanan otomatis dipotong dari Deposit COD.
            </Text>
          </View>
        )}

        {/* Buyer Contact Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.mutedTiny}>Pembeli</Text>
              <Text style={styles.cardTitle}>{buyerName}</Text>
              <Text style={styles.mutedSmall}>{dropoffAddr}</Text>
            </View>
            <View style={styles.contactBtns}>
              <Pressable style={styles.chatRoundBtn} onPress={onOpenChat}>
                <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable
                style={styles.callRoundBtn}
                onPress={() => {
                  if (onStartCall) {
                    onStartCall();
                  } else {
                    Alert.alert('Hubungi Pembeli', `Menghubungi ${buyerName}...`);
                  }
                }}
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
              void (async () => {
                if (onUpdateStep) {
                  await onUpdateStep('ON_DELIVERY');
                }
                setStep(2);
              })();
            } else {
              setStep(3);
              onCompleteOrder();
            }
          }}
        >
          <Ionicons name="camera" size={20} color="#FFFFFF" />
          <Text style={styles.emeraldBigBtnText}>
            {step < 2 ? 'Konfirmasi Pickup & Mulai Antar' : 'Selesaikan Pengantaran'}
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

export function DriverChatProofScreen({
  orderCode = 'Order Aktif',
  buyerName = 'Pembeli Puro',
  paymentSummary = 'Pengantaran Puro',
  onBack,
  onStartCall,
  onFetchMessages,
  onSendMessage,
  onUploadPhoto,
}: {
  orderCode?: string;
  buyerName?: string;
  paymentSummary?: string;
  onBack: () => void;
  onStartCall?: () => void;
  onFetchMessages?: () => Promise<DriverChatMsg[]>;
  onSendMessage?: (text: string, imageUrl?: string) => Promise<void>;
  onUploadPhoto?: (photo: PickedChatPhoto) => Promise<string>;
}) {
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<DriverChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!onFetchMessages) return;
    let alive = true;
    const sync = () => {
      void onFetchMessages()
        .then((live) => {
          if (alive && live.length > 0) setMsgs(live);
        })
        .catch(() => {});
    };
    sync();
    const id = setInterval(sync, 5_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [onFetchMessages]);

  const send = (text: string, imageUrl?: string) => {
    const clean = text.trim();
    if (!clean && !imageUrl) return;
    setMsgs((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        sender: 'DRIVER',
        text: clean,
        imageUrl,
        time: 'Baru saja',
        read: true,
        isProofPhoto: Boolean(imageUrl),
      },
    ]);
    setDraft('');
    if (onSendMessage) {
      void onSendMessage(clean, imageUrl)
        .then(() => onFetchMessages?.().then((live) => live.length > 0 && setMsgs(live)))
        .catch(() => {
          Alert.alert('Gagal Mengirim', 'Periksa koneksi internet Anda lalu coba lagi.');
        });
    }
  };

  const handleAttachPhoto = async () => {
    if (uploadingPhoto || !onUploadPhoto) return;
    const picked = await pickChatPhotoWithPrompt('Kirim Foto Bukti Pengantaran');
    if (!picked) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await onUploadPhoto(picked);
      send(draft.trim() || 'Foto bukti serah terima paket terlampir.', uploadedUrl);
    } catch (err) {
      Alert.alert('Gagal Mengunggah Foto', (err as Error).message || 'Silakan coba lagi.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.cardTitle}>{buyerName}</Text>
          <Text style={styles.mutedTiny}>{orderCode} · {paymentSummary}</Text>
        </View>
        <Pressable
          style={styles.callRoundBtn}
          onPress={() => {
            if (onStartCall) {
              onStartCall();
            } else {
              Alert.alert('Telepon Pembeli', `Menghubungi ${buyerName}...`);
            }
          }}
        >
          <Ionicons name="call" size={18} color={t.colors.emeraldDark} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        {msgs.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 20 }]}>
            <Text style={[styles.mutedSmall, { textAlign: 'center' }]}>
              Belum ada pesan pada order ini. Kirim pesan singkat atau foto bukti pengantaran di
              bawah.
            </Text>
          </View>
        )}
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
                {m.imageUrl ? (
                  <Pressable onPress={() => setPreviewPhotoUrl(m.imageUrl ?? null)}>
                    <Image
                      source={{ uri: m.imageUrl }}
                      style={{ width: 210, height: 150, borderRadius: 12, marginBottom: 6 }}
                      resizeMode="cover"
                    />
                  </Pressable>
                ) : m.isProofPhoto ? (
                  <View style={styles.proofChip}>
                    <Ionicons name="camera" size={14} color={t.colors.emeraldDark} />
                    <Text style={styles.proofChipText}>Foto Bukti Pengantaran Terlampir</Text>
                  </View>
                ) : null}
                {m.text ? (
                  <Text style={[styles.bubbleText, isDriver && { color: '#FFFFFF' }]}>{m.text}</Text>
                ) : null}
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
            disabled={uploadingPhoto}
            onPress={() => void handleAttachPhoto()}
          >
            {uploadingPhoto ? (
              <ActivityIndicator size="small" color={t.colors.emeraldDark} />
            ) : (
              <Ionicons name="camera-outline" size={20} color={t.colors.emeraldDark} />
            )}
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

      <Modal
        visible={previewPhotoUrl !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPhotoUrl(null)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.9)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onPress={() => setPreviewPhotoUrl(null)}
        >
          {previewPhotoUrl ? (
            <Image
              source={{ uri: previewPhotoUrl }}
              style={{ width: '100%', height: '78%', borderRadius: 16 }}
              resizeMode="contain"
            />
          ) : null}
          <Text style={{ color: '#FFFFFF', fontWeight: '700', marginTop: 14 }}>
            Ketuk di mana saja untuk menutup
          </Text>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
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
