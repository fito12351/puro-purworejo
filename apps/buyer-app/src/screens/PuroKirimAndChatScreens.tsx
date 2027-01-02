import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  calculateOrderBreakdown,
  checkPurworejoGeofenceLocal,
  fetchOsrmRoute,
  reverseGeocodePurworejo,
  type GeofenceCheckDto,
  type LatLng,
  type RouteGeometryDto,
} from '@puro/shared';
import { LeafletMapView } from '../components/LeafletMapView';
import { pickChatPhotoWithPrompt, type PickedChatPhoto } from '../utils/pickChatPhoto';
import {
  type ChatMessage,
  type OrderHistoryEntry,
} from '../data/sandboxData';
import { formatRp, theme } from '../theme';

/* ============================================================================
 * SCREEN 8: PUROKIRIM · KURIR INSTAN (Stitch PuroKirim.html)
 * ============================================================================ */
const PKG_CATS = ['Makanan', 'Dokumen', 'Pakaian', 'Barang UMKM'] as const;
const WEIGHT_OPTS = ['≤ 5 kg', '5–10 kg', '10–20 kg'] as const;

export function PuroKirimScreen({
  onBack,
  onCreateParcelOrder,
  onCheckGeofence,
  onGetRoute,
}: {
  onBack: () => void;
  onCreateParcelOrder: (summary: {
    pickup: string;
    dropoff: string;
    pickupCoord: LatLng;
    dropoffCoord: LatLng;
    pkgType: string;
    totalRp: number;
  }) => void;
  onCheckGeofence?: (lat: number, lng: number) => Promise<GeofenceCheckDto>;
  onGetRoute?: (pickup: LatLng, dropoff: LatLng) => Promise<RouteGeometryDto>;
}) {
  const insets = useSafeAreaInsets();
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [pickupCoord, setPickupCoord] = useState<LatLng>({ lat: -7.7139, lng: 110.0085 });
  const [dropoffCoord, setDropoffCoord] = useState<LatLng>({ lat: -7.7248, lng: 109.9112 });
  const [activePinMode, setActivePinMode] = useState<'PICKUP' | 'DROPOFF'>('DROPOFF');
  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([
    [-7.7139, 110.0085],
    [-7.7248, 109.9112],
  ]);
  const [etaMins, setEtaMins] = useState(18);
  const [geoCheck, setGeoCheck] = useState<GeofenceCheckDto>(() =>
    checkPurworejoGeofenceLocal({ lat: -7.7248, lng: 109.9112 }),
  );
  const [gpsBusy, setGpsBusy] = useState(false);
  const [senderInfo, setSenderInfo] = useState('');
  const [receiverInfo, setReceiverInfo] = useState('');
  const [pkgCat, setPkgCat] = useState<string>('Makanan');
  const [weight, setWeight] = useState<string>('≤ 5 kg');
  const [distanceKm, setDistanceKm] = useState(10.5);
  const [distanceExceeded, setDistanceExceeded] = useState(false);

  useEffect(() => {
    let alive = true;
    const loader = onGetRoute
      ? onGetRoute(pickupCoord, dropoffCoord).catch(() => fetchOsrmRoute(pickupCoord, dropoffCoord))
      : fetchOsrmRoute(pickupCoord, dropoffCoord);
    void loader.then((route) => {
      if (!alive) return;
      setRouteCoords(route.coordinates);
      const rawKm = Number(Math.max(0.5, route.distanceMeters / 1000).toFixed(1));
      setDistanceExceeded(route.distanceMeters > 12_000);
      setDistanceKm(rawKm);
      setEtaMins(Math.max(5, Math.round(route.durationSeconds / 60)));
    });
    return () => {
      alive = false;
    };
  }, [pickupCoord, dropoffCoord, onGetRoute]);

  const applyPinSelection = useCallback(
    async (lat: number, lng: number, target: 'PICKUP' | 'DROPOFF') => {
      if (target === 'PICKUP') {
        setPickupCoord({ lat, lng });
      } else {
        setDropoffCoord({ lat, lng });
      }
      setGpsBusy(true);
      try {
        const [rev, geo] = await Promise.all([
          reverseGeocodePurworejo(lat, lng),
          onCheckGeofence
            ? onCheckGeofence(lat, lng).catch(() => checkPurworejoGeofenceLocal({ lat, lng }))
            : Promise.resolve(checkPurworejoGeofenceLocal({ lat, lng })),
        ]);
        if (target === 'PICKUP') {
          setPickup(rev.address);
        } else {
          setDropoff(rev.address);
        }
        setGeoCheck(geo);
      } finally {
        setGpsBusy(false);
      }
    },
    [onCheckGeofence],
  );

  const handleUseMyGps = async () => {
    setGpsBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert('Izin Lokasi Dibutuhkan', 'Izinkan akses lokasi agar titik jemput otomatis terkunci.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await applyPinSelection(pos.coords.latitude, pos.coords.longitude, activePinMode);
    } catch {
      Alert.alert('GPS Tidak Tersedia', 'Pastikan GPS perangkat aktif lalu coba lagi.');
    } finally {
      setGpsBusy(false);
    }
  };

  const breakdown = calculateOrderBreakdown({
    serviceType: 'PURO_KIRIM',
    fulfillmentType: 'DELIVERY',
    itemsSubtotalRp: 0,
    distanceMeters: Math.min(12_000, Math.round(distanceKm * 1000)),
  });
  const canSubmitParcel = geoCheck.allowedDelivery && !distanceExceeded;

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>PuroKirim · Kurir Instan</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Gold Info Banner */}
        <View style={styles.goldBanner}>
          <View style={styles.goldBannerIcon}>
            <MaterialCommunityIcons name="truck-fast" size={20} color={theme.colors.accentAmber} />
          </View>
          <Text style={styles.goldBannerText}>
            Kirim Paket Cepat Se-Purworejo · Maks 12 km &amp; 20 kg
          </Text>
        </View>

        {/* Interactive Pin Mode Toggle + Real GPS Button */}
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setActivePinMode('PICKUP')}
            style={[styles.chip, activePinMode === 'PICKUP' && styles.chipActive]}
          >
            <Text style={[styles.chipText, activePinMode === 'PICKUP' && styles.chipTextActive]}>
              Set Pin Jemput
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActivePinMode('DROPOFF')}
            style={[styles.chip, activePinMode === 'DROPOFF' && styles.chipActivePurple]}
          >
            <Text style={[styles.chipText, activePinMode === 'DROPOFF' && styles.chipTextActive]}>
              Set Pin Tujuan
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleUseMyGps()}
            style={styles.chip}
            disabled={gpsBusy}
          >
            {gpsBusy ? (
              <ActivityIndicator size="small" color={theme.colors.primaryDark} />
            ) : (
              <Text style={[styles.chipText, { color: theme.colors.primaryDark }]}>GPS Saya</Text>
            )}
          </Pressable>
        </View>

        {/* Real Leaflet OSM + OSRM Route Map Card */}
        <View style={styles.mapCard}>
          <LeafletMapView
            height={196}
            center={activePinMode === 'PICKUP' ? pickupCoord : dropoffCoord}
            zoom={13}
            markers={[
              {
                id: 'pickup',
                lat: pickupCoord.lat,
                lng: pickupCoord.lng,
                label: 'Jemput',
                role: 'pickup',
                draggable: activePinMode === 'PICKUP',
              },
              {
                id: 'dropoff',
                lat: dropoffCoord.lat,
                lng: dropoffCoord.lng,
                label: 'Tujuan',
                role: 'dropoff',
                draggable: activePinMode === 'DROPOFF',
              },
            ]}
            routeCoords={routeCoords}
            routeColor="#1F8A5B"
            showWave1Zones
            interactivePin
            fitToBounds
            showZoomControl={false}
            onPinMove={(lat, lng, markerId) => {
              const target = markerId === 'pickup' ? 'PICKUP' : markerId === 'dropoff' ? 'DROPOFF' : activePinMode;
              void applyPinSelection(lat, lng, target);
            }}
          />
          <View style={styles.routeEtaPill}>
            <Text style={styles.routeEtaText}>
              {distanceKm} km · ~{etaMins} mnt · {geoCheck.allowedDelivery ? 'Wave 1' : 'Luar Zona'}
            </Text>
          </View>
        </View>

        {/* Dual Pickup / Dropoff Card */}
        <View style={styles.card}>
          <View style={styles.pointRow}>
            <View style={[styles.pointDot, { backgroundColor: theme.colors.primary }]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.pointLabel}>Titik Jemput</Text>
              <TextInput
                value={pickup}
                onChangeText={setPickup}
                style={styles.pointInput}
                placeholder="Alamat jemput..."
              />
            </View>
          </View>

          <View style={styles.pointDivider} />

          <View style={styles.pointRow}>
            <View style={[styles.pointDot, { backgroundColor: theme.colors.secondary }]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.pointLabel}>Titik Tujuan (Kab. Purworejo)</Text>
              <TextInput
                value={dropoff}
                onChangeText={setDropoff}
                style={styles.pointInput}
                placeholder="Alamat penerima..."
              />
            </View>
          </View>

          {(!geoCheck.allowedDelivery || distanceExceeded) && (
            <Text style={{ fontSize: 12, color: theme.colors.danger, fontWeight: '700' }}>
              {distanceExceeded
                ? `Jarak rute (${distanceKm} km) melebihi batas maksimal 12 km PuroKirim.`
                : 'Titik tujuan berada di luar zona antar aktif Wave 1 Purworejo.'}
            </Text>
          )}
        </View>

        {/* Sender & Receiver Contacts */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kontak Pengirim &amp; Penerima</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Pengirim (Nama &amp; No. HP)</Text>
            <TextInput
              value={senderInfo}
              onChangeText={setSenderInfo}
              placeholder="Contoh: Nama Pengirim · 08xxxxxxxxxx"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.fieldInput}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Penerima (Nama &amp; No. HP)</Text>
            <TextInput
              value={receiverInfo}
              onChangeText={setReceiverInfo}
              placeholder="Contoh: Nama Penerima · 08xxxxxxxxxx"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.fieldInput}
            />
          </View>
        </View>

        {/* Parcel Category & Weight */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kategori Paket</Text>
          <View style={styles.chipRow}>
            {PKG_CATS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setPkgCat(c)}
                style={[styles.chip, pkgCat === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, pkgCat === c && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.cardTitle, { marginTop: 4 }]}>Perkiraan Berat</Text>
          <View style={styles.chipRow}>
            {WEIGHT_OPTS.map((w) => (
              <Pressable
                key={w}
                onPress={() => setWeight(w)}
                style={[styles.chip, weight === w && styles.chipActivePurple]}
              >
                <Text style={[styles.chipText, weight === w && styles.chipTextActive]}>{w}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Price Summary */}
        <View style={styles.card}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Ongkir ({distanceKm} km)</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.deliveryFeeRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya Layanan Aplikasi</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.buyerPlatformFeeRp)}</Text>
          </View>
          <View style={styles.totalDivider} />
          <View style={styles.kvRow}>
            <Text style={styles.totalLabel}>Total Ongkir</Text>
            <Text style={styles.totalVal}>{formatRp(breakdown.grandTotalRp)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          disabled={!canSubmitParcel}
          style={[styles.primaryPillBtn, !canSubmitParcel && { opacity: 0.45 }]}
          onPress={() => {
            if (!pickup.trim() || !dropoff.trim()) {
              Alert.alert('Alamat Belum Lengkap', 'Isi atau pilih titik jemput dan titik tujuan di peta terlebih dahulu.');
              return;
            }
            onCreateParcelOrder({
              pickup: pickup.trim(),
              dropoff: dropoff.trim(),
              pickupCoord,
              dropoffCoord,
              pkgType: `${pkgCat} (${weight})`,
              totalRp: breakdown.grandTotalRp,
            });
          }}
        >
          <Text style={styles.primaryPillText}>
            Cari Driver Sekarang · {formatRp(breakdown.grandTotalRp)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 10: IN-APP CHAT REALTIME (Stitch InAppChat.html)
 * ============================================================================ */
const DRIVER_QUICK_REPLIES = ['Sudah dekat?', 'Titip di pagar ya', 'Terima kasih'] as const;

export function InAppChatScreen({
  orderCode,
  driverName = 'Driver Puro',
  onBack,
  onStartCall,
  onFetchMessages,
  onSendMessage,
  onUploadPhoto,
}: {
  orderCode: string;
  driverName?: string;
  onBack: () => void;
  onStartCall?: () => void;
  onFetchMessages?: () => Promise<ChatMessage[]>;
  onSendMessage?: (text: string, imageUrl?: string) => Promise<void>;
  onUploadPhoto?: (photo: PickedChatPhoto) => Promise<string>;
}) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!onFetchMessages) return;
    let alive = true;
    const sync = () => {
      void onFetchMessages()
        .then((live) => {
          if (alive && live.length > 0) setMessages(live);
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

  const sendText = (text: string, imageUrl?: string) => {
    const clean = text.trim();
    if (!clean && !imageUrl) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        sender: 'USER',
        text: clean,
        imageUrl,
        time: 'Baru saja',
        read: true,
      },
    ]);
    setDraft('');
    if (onSendMessage) {
      void onSendMessage(clean, imageUrl)
        .then(() => onFetchMessages?.().then((live) => live.length > 0 && setMessages(live)))
        .catch(() => {
          Alert.alert('Gagal Mengirim', 'Periksa koneksi internet Anda lalu coba lagi.');
        });
    }
  };

  const handleAttachPhoto = async () => {
    if (uploadingPhoto || !onUploadPhoto) return;
    const picked = await pickChatPhotoWithPrompt('Kirim Foto Patokan / Lokasi');
    if (!picked) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await onUploadPhoto(picked);
      sendText(draft.trim() || 'Foto patokan terlampir', uploadedUrl);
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
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.chatHeaderName}>{driverName} · Driver Puro</Text>
          <Text style={styles.chatHeaderCode}>{orderCode} · Online</Text>
        </View>
        <Pressable
          style={styles.callPillBtn}
          onPress={() => {
            if (onStartCall) {
              onStartCall();
            } else {
              Alert.alert('Telepon Driver', `Menghubungi ${driverName}...`);
            }
          }}
        >
          <Ionicons name="call" size={17} color={theme.colors.primaryDark} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.chatBody}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.chatDateBadge}>
          <Text style={styles.chatDateText}>Chat Order · {orderCode}</Text>
        </View>

        {messages.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 20 }]}>
            <Text style={{ fontSize: 13, color: theme.colors.textMuted, textAlign: 'center' }}>
              Belum ada pesan. Kirim pesan singkat atau patokan rumah untuk driver di bawah.
            </Text>
          </View>
        )}

        {messages.map((m) => {
          const isUser = m.sender === 'USER';
          return (
            <View
              key={m.id}
              style={[styles.bubbleWrap, isUser ? styles.bubbleWrapUser : styles.bubbleWrapAgent]}
            >
              <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAgent]}>
                {m.imageUrl ? (
                  <Pressable onPress={() => setPreviewPhotoUrl(m.imageUrl ?? null)}>
                    <Image source={{ uri: m.imageUrl }} style={styles.bubbleImg} resizeMode="cover" />
                  </Pressable>
                ) : null}
                {m.text ? (
                  <Text style={[styles.bubbleText, isUser && { color: '#FFFFFF' }]}>{m.text}</Text>
                ) : null}
                <View style={styles.bubbleMetaRow}>
                  <Text style={[styles.bubbleTime, isUser && { color: '#D1FADF' }]}>
                    {m.time}
                  </Text>
                  {isUser && m.read && (
                    <Ionicons name="checkmark-done" size={13} color="#D1FADF" />
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Quick Replies + Composer */}
      <View style={[styles.chatFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickReplyRow}
        >
          {DRIVER_QUICK_REPLIES.map((qr) => (
            <Pressable key={qr} style={styles.quickReplyChip} onPress={() => sendText(qr)}>
              <Text style={styles.quickReplyText}>{qr}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.composerRow}>
          <Pressable
            style={styles.cameraBtn}
            disabled={uploadingPhoto}
            onPress={() => void handleAttachPhoto()}
          >
            {uploadingPhoto ? (
              <ActivityIndicator size="small" color={theme.colors.primaryDark} />
            ) : (
              <Ionicons name="camera-outline" size={20} color={theme.colors.textSecondary} />
            )}
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Tulis pesan untuk driver..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => sendText(draft)}>
            <Ionicons name="send" size={17} color="#FFFFFF" />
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

/* ============================================================================
 * SCREEN 11: RIWAYAT ORDER & MODAL RATING (Stitch RiwayatOrder.html)
 * ============================================================================ */
const COMPLIMENTS = ['Rasa Mantap', 'Driver Ramah', 'Cepat', 'Porsi Pas'] as const;

export function OrdersHistoryScreen({
  activeOrder,
  history,
  onOpenTracking,
  onReorder,
  onSubmitRating,
}: {
  activeOrder: {
    code: string;
    merchantName: string;
    itemsSummary: string;
    totalRp: number;
  } | null;
  history: OrderHistoryEntry[];
  onOpenTracking: () => void;
  onReorder: (merchantId: string) => void;
  onSubmitRating: (orderId: string, merchantStars: number, driverStars: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'ACTIVE' | 'DONE'>(activeOrder ? 'ACTIVE' : 'DONE');
  const [ratingTarget, setRatingTarget] = useState<OrderHistoryEntry | null>(null);
  const [merchantStars, setMerchantStars] = useState(5);
  const [driverStars, setDriverStars] = useState(5);
  const [tags, setTags] = useState<string[]>(['Rasa Mantap', 'Driver Ramah']);

  const doneHistory = history.filter((h) => h.status === 'COMPLETED');

  const toggleTag = (t: string) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  return (
    <View style={styles.root}>
      <View style={[styles.ordersHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.ordersTitle}>Pesanan Saya</Text>
        <View style={styles.segTabs}>
          <Pressable
            style={[styles.segBtn, tab === 'ACTIVE' && styles.segBtnActive]}
            onPress={() => setTab('ACTIVE')}
          >
            <Text style={[styles.segText, tab === 'ACTIVE' && styles.segTextActive]}>
              Aktif ({activeOrder ? 1 : 0})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segBtn, tab === 'DONE' && styles.segBtnActive]}
            onPress={() => setTab('DONE')}
          >
            <Text style={[styles.segText, tab === 'DONE' && styles.segTextActive]}>
              Selesai ({doneHistory.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'ACTIVE' ? (
          activeOrder ? (
            <Pressable style={styles.activeOrderCard} onPress={onOpenTracking}>
              <View style={styles.histTopRow}>
                <Text style={styles.histCode}>Aktif · {activeOrder.code}</Text>
                <View style={styles.badgeActive}>
                  <Text style={styles.badgeActiveText}>Diproses</Text>
                </View>
              </View>
              <Text style={styles.histMerchant}>{activeOrder.merchantName}</Text>
              <Text style={styles.histItems}>{activeOrder.itemsSummary}</Text>
              <View style={styles.histBottomRow}>
                <Text style={styles.histPrice}>{formatRp(activeOrder.totalRp)}</Text>
                <View style={styles.trackMiniBtn}>
                  <Text style={styles.trackMiniBtnText}>Lacak Live →</Text>
                </View>
              </View>
            </Pressable>
          ) : (
            <View style={[styles.card, { alignItems: 'center', paddingVertical: 28, gap: 6 }]}>
              <Ionicons name="receipt-outline" size={30} color={theme.colors.textMuted} />
              <Text style={styles.histMerchant}>Belum ada pesanan aktif</Text>
              <Text style={[styles.histItems, { textAlign: 'center' }]}>
                Pesanan kuliner, sembako, atau PuroKirim yang sedang berjalan akan muncul di sini.
              </Text>
            </View>
          )
        ) : doneHistory.length === 0 ? (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 28, gap: 6 }]}>
            <Ionicons name="checkmark-done-circle-outline" size={30} color={theme.colors.textMuted} />
            <Text style={styles.histMerchant}>Belum ada riwayat pesanan</Text>
            <Text style={[styles.histItems, { textAlign: 'center' }]}>
              Riwayat transaksi yang telah selesai akan tercatat otomatis di sini.
            </Text>
          </View>
        ) : (
          doneHistory.map((item) => (
            <View key={item.id} style={styles.histCard}>
              <View style={styles.histTopRow}>
                <Text style={styles.histCode}>
                  {item.dateLabel} · {item.code}
                </Text>
                <View style={styles.badgeDone}>
                  <Text style={styles.badgeDoneText}>Selesai</Text>
                </View>
              </View>

              <View style={styles.histMainRow}>
                <Image source={{ uri: item.imageUrl }} style={styles.histThumb} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.histMerchant}>{item.merchantName}</Text>
                  <Text style={styles.histItems} numberOfLines={2}>
                    {item.itemsSummary}
                  </Text>
                  <Text style={styles.histPrice}>{formatRp(item.totalRp)}</Text>
                </View>
              </View>

              <View style={styles.histActionsRow}>
                {!item.rated ? (
                  <Pressable
                    style={styles.rateOutlineBtn}
                    onPress={() => {
                      setRatingTarget(item);
                      setMerchantStars(5);
                      setDriverStars(5);
                    }}
                  >
                    <Ionicons name="star-outline" size={14} color={theme.colors.accentAmber} />
                    <Text style={styles.rateOutlineText}>Beri Ulasan</Text>
                  </Pressable>
                ) : (
                  <View style={styles.ratedBadge}>
                    <Ionicons name="star" size={13} color={theme.colors.accent} />
                    <Text style={styles.ratedBadgeText}>Sudah Diulas</Text>
                  </View>
                )}

                <Pressable
                  style={styles.reorderBtn}
                  onPress={() => onReorder(item.merchantId)}
                >
                  <Text style={styles.reorderText}>Pesan Lagi</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Rating Modal — Separate Toko & Driver Stars per PRD & Stitch */}
      <Modal
        visible={ratingTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setRatingTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bagaimana pesananmu?</Text>
              <Pressable onPress={() => setRatingTarget(null)}>
                <Ionicons name="close" size={22} color={theme.colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.ratingBlock}>
              <Text style={styles.ratingBlockLabel}>
                Penilaian Toko ({ratingTarget?.merchantName})
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setMerchantStars(s)}>
                    <Ionicons
                      name={s <= merchantStars ? 'star' : 'star-outline'}
                      size={32}
                      color={theme.colors.accent}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.ratingBlock}>
              <Text style={styles.ratingBlockLabel}>
                Penilaian Driver ({ratingTarget?.driverName})
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setDriverStars(s)}>
                    <Ionicons
                      name={s <= driverStars ? 'star' : 'star-outline'}
                      size={32}
                      color={theme.colors.accent}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.chipRow}>
              {COMPLIMENTS.map((c) => {
                const active = tags.includes(c);
                return (
                  <Pressable
                    key={c}
                    onPress={() => toggleTag(c)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={styles.primaryPillBtn}
              onPress={() => {
                if (ratingTarget) {
                  onSubmitRating(ratingTarget.id, merchantStars, driverStars);
                }
                setRatingTarget(null);
              }}
            >
              <Text style={styles.primaryPillText}>Kirim Ulasan</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  topBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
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
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  scrollBody: {
    padding: 16,
    gap: 14,
    paddingBottom: 112,
  },
  goldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: theme.radius.lg,
    padding: 12,
  },
  goldBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  mapCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  routeEtaPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: theme.colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  routeEtaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 11,
    ...theme.shadow.sm,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pointDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  pointLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  pointInput: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
    backgroundColor: theme.colors.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pointDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  fieldInput: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primaryDark,
    borderColor: theme.colors.primaryDark,
  },
  chipActivePurple: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.secondary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kvLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  kvVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  totalDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  totalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  primaryPillBtn: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  primaryPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  chatHeaderName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  chatHeaderCode: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.primaryDark,
  },
  callPillBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBody: {
    padding: 16,
    gap: 10,
    paddingBottom: 24,
  },
  chatDateBadge: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginBottom: 4,
  },
  chatDateText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleWrapUser: {
    justifyContent: 'flex-end',
  },
  bubbleWrapAgent: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  bubbleUser: {
    backgroundColor: theme.colors.primaryDark,
    borderBottomRightRadius: 4,
  },
  bubbleAgent: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleImg: {
    width: 210,
    height: 125,
    borderRadius: 12,
  },
  bubbleText: {
    fontSize: 13.5,
    color: theme.colors.ink,
    lineHeight: 19,
  },
  bubbleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  bubbleTime: {
    fontSize: 10.5,
    color: theme.colors.textMuted,
  },
  chatFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 8,
    gap: 8,
  },
  quickReplyRow: {
    paddingHorizontal: 14,
    gap: 8,
  },
  quickReplyChip: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  cameraBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingHorizontal: 14,
    height: 40,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ordersHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  ordersTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  segTabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.full,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: theme.colors.primaryDark,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  activeOrderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    padding: 15,
    gap: 8,
    ...theme.shadow.md,
  },
  histCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 11,
    ...theme.shadow.sm,
  },
  histTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  histCode: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  badgeActive: {
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  badgeActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.accentAmber,
  },
  badgeDone: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  badgeDoneText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  histMainRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  histThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  histMerchant: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  histItems: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
  },
  histPrice: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  histBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  trackMiniBtn: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  trackMiniBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  histActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    paddingTop: 10,
  },
  rateOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  rateOutlineText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ratedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  reorderBtn: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  reorderText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: theme.radius.xxl,
    borderTopRightRadius: theme.radius.xxl,
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  ratingBlock: {
    gap: 8,
    alignItems: 'center',
  },
  ratingBlockLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.text,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
