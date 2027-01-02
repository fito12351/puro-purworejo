import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  checkPurworejoGeofenceLocal,
  PURWOREJO_CENTER,
  reverseGeocodePurworejo,
  type GeofenceCheckDto,
  type LatLng,
} from '@puro/shared';
import { MerchantPinMap } from '../components/MerchantPinMap';
import { pickChatPhotoWithPrompt, type PickedChatPhoto } from '../utils/pickChatPhoto';
import {
  type MerchantChatMessage,
  type MerchantNotification,
} from '../data/merchantData';
import { SoftyFadeIn, SoftyPressable } from '../components/SoftyMotion';
import { formatRp, merchantTheme as t } from '../theme';

/* ============================================================================
 * SCREEN 10: LOGIN / MASUK MITRA (Stitch LoginMitra.html)
 * ============================================================================ */
export function LoginMitraScreen({
  onLoginEmail,
  onOpenRegister,
  onOpenSupport,
  loading,
  error,
}: {
  onLoginEmail: (email: string, password: string) => Promise<void>;
  onOpenRegister: () => void;
  onOpenSupport: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 36 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[t.colors.purpleDark, t.colors.purple]}
        style={[styles.loginHero, { paddingTop: Math.max(insets.top, 14) + 10 }]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <Ionicons name="storefront" size={20} color={t.colors.purple} />
            </View>
            <View>
              <Text style={styles.brandTitle}>PuroMitra</Text>
              <Text style={styles.brandSub}>UMKM Purworejo · Production</Text>
            </View>
          </View>
          <SoftyPressable style={styles.helpGhostPill} onPress={onOpenSupport}>
            <Ionicons name="help-circle-outline" size={16} color="#FFFFFF" />
            <Text style={styles.helpGhostText}>Bantuan</Text>
          </SoftyPressable>
        </View>

        <Text style={styles.loginHeadline}>Kelola Warung Lebih Mudah</Text>
        <Text style={styles.loginSub}>
          Terima pesanan PuroFood &amp; PuroMart serta pantau omzet harian real-time dari satu aplikasi.
        </Text>
      </LinearGradient>

      <SoftyFadeIn delay={70} style={styles.padBody}>
        <View style={styles.card}>
          {error ? (
            <View
              style={{
                backgroundColor: '#FFF1F2',
                borderColor: '#E11D48',
                borderWidth: 1,
                borderRadius: 12,
                padding: 10,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: '#9F1239', fontSize: 12.5, fontWeight: '700' }}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Mitra UMKM</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="mitra@email.com"
              placeholderTextColor={t.colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.fieldInput}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kata Sandi</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Masukkan kata sandi"
              placeholderTextColor={t.colors.textMuted}
              secureTextEntry
              style={styles.fieldInput}
            />
          </View>

          <SoftyPressable
            style={[styles.purpleFullBtn, loading && { opacity: 0.7 }]}
            disabled={loading}
            onPress={() => void onLoginEmail(email.trim(), password)}
          >
            <Text style={styles.btnWhiteText}>
              {loading ? 'Menghubungkan Server...' : 'Masuk Dashboard Warung →'}
            </Text>
          </SoftyPressable>

          <View style={styles.registerPrompt}>
            <Text style={styles.mutedSmall}>Belum jadi Mitra Puro?</Text>
            <Pressable onPress={onOpenRegister}>
              <Text style={styles.purpleLink}>Daftar Warung</Text>
            </Pressable>
          </View>
        </View>
      </SoftyFadeIn>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 5: PENDAFTARAN UMKM 3 LANGKAH (Stitch PendaftaranUMKM.html)
 * ============================================================================ */
export function RegisterUmkmScreen({
  onBack,
  onSubmitted,
  onCheckGeofence,
}: {
  onBack: () => void;
  onSubmitted: () => void;
  onCheckGeofence?: (lat: number, lng: number) => Promise<GeofenceCheckDto>;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [storeName, setStoreName] = useState('');
  const [serviceCat, setServiceCat] = useState<'FOOD' | 'MART'>('FOOD');
  const [storePin, setStorePin] = useState<LatLng>(PURWOREJO_CENTER);
  const [geoCheck, setGeoCheck] = useState<GeofenceCheckDto>(() =>
    checkPurworejoGeofenceLocal(PURWOREJO_CENTER),
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [address, setAddress] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankOwner, setBankOwner] = useState('');

  const inspectStorePin = useCallback(
    async (lat: number, lng: number) => {
      setStorePin({ lat, lng });
      setGpsLoading(true);
      try {
        const [geo, rev] = await Promise.all([
          onCheckGeofence
            ? onCheckGeofence(lat, lng).catch(() => checkPurworejoGeofenceLocal({ lat, lng }))
            : Promise.resolve(checkPurworejoGeofenceLocal({ lat, lng })),
          reverseGeocodePurworejo(lat, lng),
        ]);
        setGeoCheck(geo);
        setAddress(rev.address);
      } finally {
        setGpsLoading(false);
      }
    },
    [onCheckGeofence],
  );

  const handleLocateStore = async () => {
    setGpsLoading(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert('Izin Lokasi Dibutuhkan', 'Izinkan akses lokasi agar titik warung otomatis terkunci.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await inspectStorePin(pos.coords.latitude, pos.coords.longitude);
    } catch {
      Alert.alert('GPS Belum Siap', 'Pastikan GPS HP aktif lalu coba lagi.');
    } finally {
      setGpsLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => (step > 1 ? setStep((step - 1) as 1 | 2) : onBack())}
        >
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.topTitle}>Daftar Mitra Puro</Text>
          <Text style={styles.mutedTiny}>Langkah {step} dari 3 · Purworejo</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      {/* Stepper Strip */}
      <View style={styles.stepperBar}>
        {[
          [1, '1. Data Toko & Peta'],
          [2, '2. Foto KTP & Warung'],
          [3, '3. Rekening'],
        ].map(([num, lbl]) => {
          const active = step === num;
          const done = step > (num as number);
          return (
            <View
              key={String(num)}
              style={[
                styles.stepPill,
                active && styles.stepPillActive,
                done && styles.stepPillDone,
              ]}
            >
              <Text
                style={[
                  styles.stepPillText,
                  (active || done) && { color: '#FFFFFF' },
                ]}
              >
                {lbl}
              </Text>
            </View>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 108 }]}
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nama Warung / Toko</Text>
              <TextInput
                value={storeName}
                onChangeText={setStoreName}
                placeholder="Contoh: Warung Soto Alun-Alun"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Kategori Layanan Puro</Text>
              <View style={styles.serviceCatRow}>
                <Pressable
                  style={[styles.serviceCatCard, serviceCat === 'FOOD' && styles.serviceCatActive]}
                  onPress={() => setServiceCat('FOOD')}
                >
                  <Ionicons name="restaurant" size={18} color={t.colors.emeraldDark} />
                  <Text style={styles.serviceCatLabel}>Kuliner / PuroFood</Text>
                </Pressable>
                <Pressable
                  style={[styles.serviceCatCard, serviceCat === 'MART' && styles.serviceCatActive]}
                  onPress={() => setServiceCat('MART')}
                >
                  <Ionicons name="storefront" size={18} color={t.colors.purple} />
                  <Text style={styles.serviceCatLabel}>Toko / PuroMart</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.rowBetween}>
              <Text style={styles.fieldLabel}>Titik Lokasi Warung</Text>
              <View
                style={[
                  styles.zoneOkPill,
                  !geoCheck.allowedDelivery && { backgroundColor: '#FEF6D8' },
                ]}
              >
                <Ionicons
                  name={geoCheck.allowedDelivery ? 'checkmark-circle' : 'alert-circle'}
                  size={12}
                  color={geoCheck.allowedDelivery ? t.colors.emeraldDark : '#B45309'}
                />
                <Text
                  style={[
                    styles.zoneOkText,
                    !geoCheck.allowedDelivery && { color: '#92400E' },
                  ]}
                >
                  {geoCheck.allowedDelivery
                    ? `${geoCheck.zoneName} · Wave 1`
                    : 'Di Luar Zona Wave 1'}
                </Text>
              </View>
            </View>

            <View style={[styles.mapFrame, { position: 'relative' }]}>
              <MerchantPinMap
                height={186}
                center={storePin}
                zoom={15}
                showWave1Zones
                interactivePin
                showZoomControl={false}
                markers={[
                  {
                    id: 'store-pin',
                    lat: storePin.lat,
                    lng: storePin.lng,
                    label: storeName.slice(0, 18) || 'Lokasi Warung',
                    role: 'merchant',
                    draggable: true,
                    pulse: true,
                  },
                ]}
                onPinMove={(lat, lng) => void inspectStorePin(lat, lng)}
              />
              <Pressable
                onPress={() => void handleLocateStore()}
                disabled={gpsLoading}
                style={{
                  position: 'absolute',
                  bottom: 10,
                  right: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: '#FFFFFF',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: 2,
                  borderColor: '#172620',
                }}
              >
                {gpsLoading ? (
                  <ActivityIndicator size="small" color={t.colors.purple} />
                ) : (
                  <Ionicons name="locate" size={14} color={t.colors.purple} />
                )}
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#172620' }}>
                  {gpsLoading ? 'Mencari...' : 'GPS Warung'}
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder="Alamat lengkap warung di Kab. Purworejo"
              placeholderTextColor={t.colors.textMuted}
              multiline
              style={[styles.fieldInput, { minHeight: 54 }]}
            />
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dokumen Verifikasi KYC (Privat)</Text>
            <Text style={styles.mutedSmall}>
              Foto KTP disimpan di bucket privat terenkripsi dan tidak pernah dipublikasikan.
            </Text>

            <Pressable
              style={styles.uploadBox}
              onPress={() => Alert.alert('Upload KTP', 'Foto KTP Pemilik berhasil dipilih.')}
            >
              <Ionicons name="card-outline" size={24} color={t.colors.purple} />
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>Foto KTP Pemilik</Text>
                <Text style={styles.mutedSmall}>Ketuk untuk unggah foto KTP yang jelas</Text>
              </View>
              <Ionicons name="cloud-upload-outline" size={20} color={t.colors.purple} />
            </Pressable>

            <Pressable
              style={styles.uploadBox}
              onPress={() => Alert.alert('Upload Foto Warung', 'Foto tampak depan dipilih.')}
            >
              <Ionicons name="camera-outline" size={24} color={t.colors.emeraldDark} />
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>Foto Tampak Depan Warung</Text>
                <Text style={styles.mutedSmall}>Memudahkan kurir &amp; pembeli mengenali toko</Text>
              </View>
              <Ionicons name="cloud-upload-outline" size={20} color={t.colors.emeraldDark} />
            </Pressable>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rekening Pencairan Dana</Text>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nama Bank</Text>
              <TextInput
                value={bankName}
                onChangeText={setBankName}
                placeholder="Contoh: BRI / BNI / BPD Jateng"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nomor Rekening</Text>
              <TextInput
                value={bankAcc}
                onChangeText={setBankAcc}
                placeholder="Nomor rekening pencairan"
                placeholderTextColor={t.colors.textMuted}
                keyboardType="number-pad"
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nama Pemilik Rekening</Text>
              <TextInput
                value={bankOwner}
                onChangeText={setBankOwner}
                placeholder="Sesuai buku tabungan & KTP"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          style={styles.purpleFullBtn}
          onPress={() => {
            if (step < 3) setStep((step + 1) as 2 | 3);
            else onSubmitted();
          }}
        >
          <Text style={styles.btnWhiteText}>
            {step < 3 ? `Lanjut ke Langkah ${step + 1} →` : 'Kirim Pendaftaran Mitra'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 6: STATUS VERIFIKASI MITRA (Stitch StatusVerifikasi.html)
 * ============================================================================ */
export function VerificationStatusScreen({
  storeName = 'toko Anda',
  onEnterDashboard,
}: {
  storeName?: string;
  onEnterDashboard: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.padBody,
        { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: 36 },
      ]}
    >
      <View style={styles.verifyHeroCard}>
        <View style={styles.verifyIconWrap}>
          <Ionicons name="hourglass-outline" size={34} color={t.colors.amber} />
        </View>
        <View style={styles.pendingTag}>
          <Text style={styles.pendingTagText}>PENDING VERIFICATION</Text>
        </View>
        <Text style={styles.verifyTitle}>Sedang Diverifikasi Admin Puro</Text>
        <Text style={styles.verifySub}>
          Tim lokal Purworejo sedang memeriksa kelengkapan data {storeName} agar toko siap tampil
          di aplikasi Puro.
        </Text>

        <View style={styles.checkList}>
          {[
            ['Data Toko Lengkap', 'Nama usaha & titik peta terverifikasi', true],
            ['Dokumen KTP & Foto Diterima', 'Tersimpan aman & terenkripsi privat', true],
            ['Review Tim Purworejo (Maks 1×24 jam)', 'Notifikasi aktif otomatis setelah disetujui', false],
          ].map(([title, sub, done]) => (
            <View key={String(title)} style={styles.checkItem}>
              <Ionicons
                name={done ? 'checkmark-circle' : 'time-outline'}
                size={20}
                color={done ? t.colors.emeraldDark : t.colors.amber}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>{title}</Text>
                <Text style={styles.mutedSmall}>{sub}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          style={styles.waBtn}
          onPress={() => Alert.alert('WhatsApp Admin', 'Membuka WhatsApp Admin Mitra Purworejo...')}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          <Text style={styles.btnWhiteText}>Tanya Progres via WA Admin</Text>
        </Pressable>

        <Pressable style={styles.purpleOutlineBtn} onPress={onEnterDashboard}>
          <Text style={styles.purpleLink}>Lanjut ke Dashboard (Simulasi Disetujui)</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 9: PUSAT BANTUAN & CS MITRA (Stitch PusatBantuan.html)
 * ============================================================================ */
export function SupportMitraScreen({
  onOpenLiveChat,
  onOpenOnboardingDemo,
}: {
  onOpenLiveChat: () => void;
  onOpenOnboardingDemo: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.simpleHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.pageTitle}>Bantuan PuroMitra</Text>
        <Text style={styles.pageSub}>Pusat Dukungan UMKM Purworejo</Text>
      </View>

      <View style={styles.padBody}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pilih Topik Bantuan</Text>
          {(
            [
              ['Order Bermasalah', 'Driver telat, batal, atau salah menu', 'receipt-outline'],
              ['Jadwal Kliring & Withdraw', 'Cek status pencairan H+1 s/d H+2', 'wallet-outline'],
              ['Ubah Rekening / Data Toko', 'Ganti bank pencairan atau alamat warung', 'storefront-outline'],
            ] as const
          ).map(([title, sub, icon]) => (
            <Pressable key={title} style={styles.topicRow} onPress={onOpenLiveChat}>
              <View style={styles.topicIcon}>
                <Ionicons name={icon} size={18} color={t.colors.purple} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>{title}</Text>
                <Text style={styles.mutedSmall}>{sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.ticketCard} onPress={onOpenLiveChat}>
          <View style={styles.rowBetween}>
            <Text style={styles.uploadTitle}>CS Mitra Puro Purworejo</Text>
            <View style={styles.pendingTag}>
              <Text style={styles.pendingTagText}>Siap Membantu</Text>
            </View>
          </View>
          <Text style={styles.mutedSmall}>
            Butuh bantuan terkait pesanan, pencairan saldo, atau data toko? Mulai Live Chat untuk
            terhubung dengan admin Purworejo.
          </Text>
        </Pressable>

        <Pressable style={styles.purpleFullBtn} onPress={onOpenLiveChat}>
          <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
          <Text style={styles.btnWhiteText}>Live Chat CS In-App</Text>
        </Pressable>

        <Pressable
          style={styles.waBtn}
          onPress={() => Alert.alert('WhatsApp CS Mitra', 'Menghubungi CS Mitra Resmi Purworejo...')}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          <Text style={styles.btnWhiteText}>Hubungi CS Mitra Resmi</Text>
        </Pressable>

        <Pressable style={styles.purpleOutlineBtn} onPress={onOpenOnboardingDemo}>
          <Text style={styles.purpleLink}>Preview Alur Login &amp; Pendaftaran UMKM</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 12: NOTIFIKASI TOKO (Stitch NotifikasiToko.html)
 * ============================================================================ */
export function NotificationsMitraScreen({
  notifications,
  onBack,
  onMarkAllRead,
}: {
  notifications: MerchantNotification[];
  onBack: () => void;
  onMarkAllRead: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<'Semua' | 'Pesanan' | 'Keuangan'>('Semua');

  const list = useMemo(
    () => (filter === 'Semua' ? notifications : notifications.filter((n) => n.category === filter)),
    [filter, notifications],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Notifikasi Toko</Text>
        <Pressable onPress={onMarkAllRead}>
          <Text style={styles.purpleLink}>Tandai Dibaca</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.filterRow}>
          {(['Semua', 'Pesanan', 'Keuangan'] as const).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterPill, filter === f && styles.filterPillActive]}
            >
              <Text style={[styles.filterPillText, filter === f && styles.filterPillTextActive]}>
                {f === 'Semua' ? `Semua (${notifications.length})` : f}
              </Text>
            </Pressable>
          ))}
        </View>

        {list.map((n) => (
          <View key={n.id} style={[styles.notifCard, n.unread && styles.notifUnread]}>
            <View style={styles.topicIcon}>
              <Ionicons
                name={
                  n.icon === 'order'
                    ? 'receipt'
                    : n.icon === 'pickup'
                      ? 'shield-checkmark'
                      : n.icon === 'wallet'
                        ? 'wallet'
                        : 'megaphone'
                }
                size={18}
                color={t.colors.purple}
              />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.uploadTitle}>{n.title}</Text>
                <Text style={styles.mutedTiny}>{n.time}</Text>
              </View>
              <Text style={styles.mutedSmall}>{n.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 13: CHAT PEMBELI & LIVE CS (Stitch ChatMitra.html)
 * ============================================================================ */
const QUICK_REPLIES = ['Sudah siap diambil', 'Mohon tunggu 5 menit', 'Terima kasih'] as const;

export function ChatMitraScreen({
  mode,
  orderCode,
  customerName,
  orderSummary,
  orderAmountRp,
  onBack,
  onStartCall,
  onFetchMessages,
  onSendMessage,
  onUploadPhoto,
}: {
  mode: 'BUYER' | 'CS';
  orderCode?: string;
  customerName?: string;
  orderSummary?: string;
  orderAmountRp?: number;
  onBack: () => void;
  onStartCall?: () => void;
  onFetchMessages?: () => Promise<MerchantChatMessage[]>;
  onSendMessage?: (text: string, imageUrl?: string) => Promise<void>;
  onUploadPhoto?: (photo: PickedChatPhoto) => Promise<string>;
}) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<MerchantChatMessage[]>([]);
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

  const sendMsg = (txt: string, imageUrl?: string) => {
    const clean = txt.trim();
    if (!clean && !imageUrl) return;
    setMessages((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, sender: 'MERCHANT', text: clean, imageUrl, time: 'Baru saja', read: true },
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
    const picked = await pickChatPhotoWithPrompt(
      mode === 'BUYER' ? 'Kirim Foto Pesanan' : 'Lampirkan Foto Bukti CS',
    );
    if (!picked) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await onUploadPhoto(picked);
      sendMsg(draft.trim() || (mode === 'BUYER' ? 'Foto pesanan terlampir' : 'Lampiran foto bukti mitra'), uploadedUrl);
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
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.uploadTitle}>
            {mode === 'BUYER' ? (customerName || 'Pembeli Puro') : 'CS PuroMitra · Nisa'}
          </Text>
          <Text style={styles.mutedTiny}>
            {mode === 'BUYER' ? `${orderCode || 'Order Aktif'}` : 'Online · Live Support'}
          </Text>
        </View>
        <Pressable
          style={styles.iconBtn}
          onPress={() => {
            if (onStartCall) {
              onStartCall();
            } else {
              Alert.alert('Telepon', 'Panggilan suara tersedia pada ruang chat pesanan aktif.');
            }
          }}
        >
          <Ionicons name="call-outline" size={18} color={t.colors.purple} />
        </Pressable>
      </View>

      {mode === 'BUYER' && (
        <View style={styles.orderMiniStrip}>
          <Ionicons name="bag-handle-outline" size={15} color={t.colors.purple} />
          <Text style={styles.orderMiniText} numberOfLines={1}>
            {orderSummary || 'Pesanan UMKM Puro'}
          </Text>
          <Text style={styles.orderMiniPrice}>{formatRp(orderAmountRp ?? 0)}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.chatBody} showsVerticalScrollIndicator={false}>
        {messages.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 20 }]}>
            <Text style={[styles.mutedSmall, { textAlign: 'center' }]}>
              {mode === 'BUYER'
                ? 'Belum ada pesan pada pesanan ini. Kirim pesan singkat ke pembeli di bawah.'
                : 'Belum ada pesan. Tulis kendala atau pertanyaan Anda untuk membuat tiket CS Mitra.'}
            </Text>
          </View>
        )}
        {messages.map((m) => {
          const isMe = m.sender === 'MERCHANT';
          return (
            <View
              key={m.id}
              style={[styles.bubbleWrap, isMe ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}
            >
              <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                {m.imageUrl ? (
                  <Pressable onPress={() => setPreviewPhotoUrl(m.imageUrl ?? null)}>
                    <Image
                      source={{ uri: m.imageUrl }}
                      style={{ width: 210, height: 150, borderRadius: 12, marginBottom: 6 }}
                      resizeMode="cover"
                    />
                  </Pressable>
                ) : null}
                {m.text ? (
                  <Text style={[styles.bubbleText, isMe && { color: '#FFFFFF' }]}>{m.text}</Text>
                ) : null}
                <Text style={[styles.bubbleTime, isMe && { color: '#E9D8FD' }]}>{m.time}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.chatFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickReplyScroll}
        >
          {QUICK_REPLIES.map((q) => (
            <Pressable key={q} style={styles.quickReplyChip} onPress={() => sendMsg(q)}>
              <Text style={styles.quickReplyText}>{q}</Text>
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
              <ActivityIndicator size="small" color={t.colors.purple} />
            ) : (
              <Ionicons name="camera-outline" size={20} color={t.colors.purple} />
            )}
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Ketik pesan..."
            placeholderTextColor={t.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => sendMsg(draft)}>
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
  root: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  simpleHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: t.colors.ink,
  },
  pageSub: {
    fontSize: 12,
    color: t.colors.textMuted,
    marginTop: 2,
  },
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
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: t.colors.ink,
  },
  padBody: {
    padding: 16,
    gap: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loginHero: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: t.radius.hero,
    borderBottomRightRadius: t.radius.hero,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  brandSub: {
    fontSize: 11.5,
    color: '#E9D8FD',
    fontWeight: '600',
  },
  helpGhostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: t.radius.full,
  },
  helpGhostText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loginHeadline: {
    fontSize: 23,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
  },
  loginSub: {
    fontSize: 13,
    color: '#E9D8FD',
    lineHeight: 19,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 15,
    gap: 12,
    ...t.shadow.sm,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: t.colors.ink,
  },
  mutedSmall: {
    fontSize: 12,
    color: t.colors.textMuted,
    lineHeight: 17,
  },
  mutedTiny: {
    fontSize: 11,
    color: t.colors.textMuted,
    fontWeight: '600',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderWidth: 1.5,
    borderColor: t.colors.border,
    borderRadius: t.radius.full,
    paddingVertical: 12,
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: t.colors.ink,
  },
  segTabs: {
    flexDirection: 'row',
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.full,
    padding: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: t.radius.full,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: t.colors.purple,
  },
  segText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: t.colors.textSecondary,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: t.colors.textSecondary,
  },
  fieldInput: {
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: t.colors.ink,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  prefix: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  inputFlex: {
    flex: 1,
    fontSize: 14,
    color: t.colors.ink,
  },
  sendCodeChip: {
    backgroundColor: t.colors.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: t.radius.full,
  },
  sendCodeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: t.colors.purple,
  },
  purpleFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.purple,
    borderRadius: t.radius.full,
    paddingVertical: 14,
  },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.whatsapp,
    borderRadius: t.radius.full,
    paddingVertical: 13,
  },
  purpleOutlineBtn: {
    borderWidth: 1.5,
    borderColor: t.colors.purple,
    borderRadius: t.radius.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnWhiteText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  purpleLink: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.purple,
  },
  registerPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  stepperBar: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  stepPill: {
    flex: 1,
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.full,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: t.colors.purple,
  },
  stepPillDone: {
    backgroundColor: t.colors.emerald,
  },
  stepPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: t.colors.textMuted,
  },
  serviceCatRow: {
    flexDirection: 'row',
    gap: 10,
  },
  serviceCatCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.bg,
  },
  serviceCatActive: {
    borderColor: t.colors.purple,
    backgroundColor: t.colors.purpleSoft,
  },
  serviceCatLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: t.colors.ink,
  },
  zoneOkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  zoneOkText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.emeraldDark,
  },
  mapFrame: {
    borderRadius: t.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.colors.purple,
    backgroundColor: t.colors.purpleSoft,
    borderRadius: t.radius.lg,
    padding: 13,
  },
  uploadTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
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
  verifyHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xxl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    ...t.shadow.md,
  },
  verifyIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: t.colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingTag: {
    backgroundColor: t.colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  pendingTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.amber,
  },
  verifyTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: t.colors.ink,
    textAlign: 'center',
  },
  verifySub: {
    fontSize: 13,
    color: t.colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  checkList: {
    width: '100%',
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.lg,
    padding: 13,
    gap: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 6,
  },
  topicIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: t.colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: t.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  filterPillActive: {
    backgroundColor: t.colors.purple,
    borderColor: t.colors.purple,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: t.colors.text,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 13,
  },
  notifUnread: {
    backgroundColor: '#FAF7FF',
    borderColor: '#DDD6FE',
  },
  orderMiniStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.colors.purpleSoft,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  orderMiniText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: t.colors.ink,
  },
  orderMiniPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.purple,
  },
  chatBody: {
    padding: 16,
    gap: 10,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    padding: 12,
    gap: 4,
  },
  bubbleMe: {
    backgroundColor: t.colors.purple,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: t.colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 13.5,
    color: t.colors.ink,
    lineHeight: 19,
  },
  bubbleTime: {
    fontSize: 10.5,
    color: t.colors.textMuted,
    textAlign: 'right',
  },
  chatFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    paddingTop: 8,
    gap: 8,
  },
  quickReplyScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  quickReplyChip: {
    backgroundColor: t.colors.purpleSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: t.radius.full,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '700',
    color: t.colors.purple,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radius.full,
    paddingHorizontal: 14,
    height: 40,
    fontSize: 13.5,
    color: t.colors.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
