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
  Switch,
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
  estimateRoadDistanceMeters,
  PURWOREJO_CENTER,
  reverseGeocodePurworejo,
  type GeofenceCheckDto,
  type LatLng,
} from '@puro/shared';
import { LeafletMapView } from '../components/LeafletMapView';
import { pickChatPhotoWithPrompt, type PickedChatPhoto } from '../utils/pickChatPhoto';
import {
  PROMO_VOUCHERS,
  type BuyerNotification,
  type ChatMessage,
  type PromoVoucher,
  type SavedAddress,
} from '../data/sandboxData';
import { theme } from '../theme';

/* ============================================================================
 * SCREEN 12: PROFIL & ALAMAT (Stitch Profil.html)
 * ============================================================================ */
export function ProfileScreen({
  userName,
  userPhone,
  addresses,
  selectedAddressId,
  waVerified,
  onSelectAddress,
  onOpenAddAddress,
  onOpenVoucher,
  onOpenSupport,
  onOpenLegal,
  onOpenDeleteAccount,
  onOpenWaVerify,
  onOpenOnboardingDemo,
  onLogout,
}: {
  userName?: string;
  userPhone?: string | null;
  addresses: SavedAddress[];
  selectedAddressId: string;
  waVerified: boolean;
  onSelectAddress: (addr: SavedAddress) => void;
  onOpenAddAddress: () => void;
  onOpenVoucher: () => void;
  onOpenSupport: () => void;
  onOpenLegal: (tab: 'PRIVACY' | 'TERMS') => void;
  onOpenDeleteAccount: () => void;
  onOpenWaVerify: () => void;
  onOpenOnboardingDemo: () => void;
  onLogout: () => void;
}) {
  const insets = useSafeAreaInsets();
  const displayName = userName?.trim() || 'Pengguna Puro';
  const displayPhone = userPhone?.trim() || 'Belum verifikasi WA';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('') || 'PP';

  const iconForAddr = (ic: SavedAddress['icon']): keyof typeof Ionicons.glyphMap => {
    if (ic === 'home') return 'home-outline';
    if (ic === 'park') return 'leaf-outline';
    if (ic === 'work') return 'briefcase-outline';
    return 'location-outline';
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Curved Emerald Profile Header */}
      <LinearGradient
        colors={[theme.colors.primaryDeep, theme.colors.primary, theme.colors.primaryMid]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.profileHero, { paddingTop: Math.max(insets.top, 14) + 12 }]}
      >
        <View style={styles.profileRow}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profilePhone}>{displayPhone}</Text>
            <Pressable
              style={[
                styles.waStatusPill,
                !waVerified && { backgroundColor: theme.colors.accentSoft },
              ]}
              onPress={onOpenWaVerify}
            >
              <Ionicons
                name={waVerified ? 'checkmark-circle' : 'alert-circle'}
                size={13}
                color={waVerified ? theme.colors.primaryDark : theme.colors.accentAmber}
              />
              <Text
                style={[
                  styles.waStatusText,
                  !waVerified && { color: theme.colors.accentAmber },
                ]}
              >
                {waVerified ? 'WA Terverifikasi' : 'Verifikasi WA Rp0 (Aktifkan COD)'}
              </Text>
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.bodyPad}>
        {/* Saved Addresses Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Alamat Tersimpan</Text>
            <Pressable onPress={onOpenAddAddress}>
              <Text style={styles.linkGreen}>+ Tambah</Text>
            </Pressable>
          </View>

          {addresses.map((addr) => {
            const active = addr.id === selectedAddressId;
            return (
              <Pressable
                key={addr.id}
                style={[styles.addrRow, active && styles.addrRowActive]}
                onPress={() => onSelectAddress(addr)}
              >
                <View style={styles.addrIconBox}>
                  <Ionicons
                    name={iconForAddr(addr.icon)}
                    size={17}
                    color={active ? theme.colors.primaryDark : theme.colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  <Text style={styles.addrSub} numberOfLines={1}>
                    {addr.address}
                  </Text>
                </View>
                <Ionicons
                  name={active ? 'checkmark-circle' : 'chevron-forward'}
                  size={18}
                  color={active ? theme.colors.primaryDark : theme.colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>

        {/* Menu Links Card */}
        <View style={styles.card}>
          <Pressable style={styles.menuRow} onPress={onOpenVoucher}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons name="ticket-outline" size={18} color={theme.colors.accentAmber} />
            </View>
            <Text style={styles.menuLabel}>Voucher Saya</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable style={styles.menuRow} onPress={onOpenSupport}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="headset-outline" size={18} color={theme.colors.primaryDark} />
            </View>
            <Text style={styles.menuLabel}>Pusat Bantuan CS</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable style={styles.menuRow} onPress={() => onOpenLegal('PRIVACY')}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.secondarySoft }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.secondary} />
            </View>
            <Text style={styles.menuLabel}>Kebijakan Privasi</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable style={styles.menuRow} onPress={() => onOpenLegal('TERMS')}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.bg }]}>
              <Ionicons name="document-text-outline" size={18} color={theme.colors.textSecondary} />
            </View>
            <Text style={styles.menuLabel}>Syarat &amp; Ketentuan</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable style={styles.menuRow} onPress={onOpenOnboardingDemo}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.infoLight }]}>
              <Ionicons name="sparkles-outline" size={18} color={theme.colors.info} />
            </View>
            <Text style={styles.menuLabel}>Preview Alur Onboarding &amp; Izin</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>
        </View>

        {/* Logout & Delete Account Compliance */}
        <View style={styles.card}>
          <Pressable style={styles.menuRow} onPress={onLogout}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.bg }]}>
              <Ionicons name="log-out-outline" size={18} color={theme.colors.textSecondary} />
            </View>
            <Text style={styles.menuLabel}>Logout</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable style={styles.menuRow} onPress={onOpenDeleteAccount}>
            <View style={[styles.menuIconBox, { backgroundColor: theme.colors.dangerLight }]}>
              <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
            </View>
            <Text style={[styles.menuLabel, { color: theme.colors.danger }]}>Hapus Akun</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.danger} />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 15: VOUCHER & PROMO SAYA (Stitch Voucher.html)
 * ============================================================================ */
const VOUCHER_CATS = ['Semua', 'Ongkir', 'Makanan', 'PuroKirim'] as const;

export function VoucherScreen({
  selectedCode,
  onBack,
  onApplyVoucher,
}: {
  selectedCode?: string;
  onBack: () => void;
  onApplyVoucher: (voucher: PromoVoucher) => void;
}) {
  const insets = useSafeAreaInsets();
  const [promoInput, setPromoInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cat, setCat] = useState<string>('Semua');

  const filtered = useMemo(
    () => (cat === 'Semua' ? PROMO_VOUCHERS : PROMO_VOUCHERS.filter((v) => v.category === cat)),
    [cat],
  );

  const handleApplyInput = () => {
    const code = promoInput.trim().toUpperCase();
    const match = PROMO_VOUCHERS.find((v) => v.code === code);
    if (match) {
      setStatusMsg(`Kode ${match.code} berhasil ditambahkan ke daftar voucher Anda.`);
      onApplyVoucher(match);
    } else {
      setStatusMsg('Kode tidak ditemukan. Coba PUROHEMAT, PUROHEMAT20, atau ONGKIR5K.');
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Voucher &amp; Promo Saya</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Punya Kode Promo Puro?</Text>
          <View style={styles.promoInputRow}>
            <TextInput
              value={promoInput}
              onChangeText={setPromoInput}
              placeholder="Contoh: PUROHEMAT20"
              placeholderTextColor={theme.colors.textMuted}
              autoCapitalize="characters"
              style={styles.promoInput}
            />
            <Pressable style={styles.applyBtn} onPress={handleApplyInput}>
              <Text style={styles.applyBtnText}>Terapkan</Text>
            </Pressable>
          </View>
          {statusMsg && <Text style={styles.promoStatus}>{statusMsg}</Text>}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {VOUCHER_CATS.map((c) => {
            const active = cat === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCat(c)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {c === 'Semua' ? `Semua (${PROMO_VOUCHERS.length})` : c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {filtered.map((v) => {
          const isSelected = selectedCode === v.code;
          return (
            <View
              key={v.code}
              style={[styles.voucherCard, isSelected && { borderColor: theme.colors.primary }]}
            >
              <View style={styles.voucherHead}>
                <View style={styles.voucherCodePill}>
                  <Ionicons name="ticket" size={13} color={theme.colors.primaryDark} />
                  <Text style={styles.voucherCodeText}>{v.code}</Text>
                </View>
                <Text style={styles.voucherBadgeText}>{v.badgeText}</Text>
              </View>
              <Text style={styles.voucherTitle}>{v.title}</Text>
              <Text style={styles.voucherSub}>{v.subtitle}</Text>
              <View style={styles.voucherFooter}>
                <Text style={styles.voucherMin}>Min. Rp{v.minOrderRp.toLocaleString('id-ID')}</Text>
                <Pressable
                  style={[styles.useBtn, isSelected && { backgroundColor: theme.colors.primarySoft }]}
                  onPress={() => onApplyVoucher(v)}
                >
                  <Text
                    style={[
                      styles.useBtnText,
                      isSelected && { color: theme.colors.primaryDark },
                    ]}
                  >
                    {isSelected ? 'Dipakai ✓' : 'Pakai'}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 16: TAMBAH & ATUR ALAMAT (Stitch TambahAlamat.html)
 * ============================================================================ */
const ADDR_LABELS = ['Rumah', 'Kantor', 'Kost', 'Lainnya'] as const;

export function AddAddressScreen({
  onBack,
  onSaveAddress,
  onCheckGeofence,
}: {
  onBack: () => void;
  onSaveAddress: (addr: SavedAddress) => void;
  onCheckGeofence?: (lat: number, lng: number) => Promise<GeofenceCheckDto>;
}) {
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState<string>('Rumah');
  const [pin, setPin] = useState<LatLng>({ lat: -7.7139, lng: 110.0085 });
  const [fullAddress, setFullAddress] = useState('');
  const [district, setDistrict] = useState('Kec. Purworejo');
  const [notes, setNotes] = useState('');
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [locLoading, setLocLoading] = useState(false);
  const [geofence, setGeofence] = useState<GeofenceCheckDto>(() =>
    checkPurworejoGeofenceLocal({ lat: -7.7146, lng: 110.0079 }),
  );

  const inspectPin = useCallback(
    async (lat: number, lng: number) => {
      setPin({ lat, lng });
      setLocLoading(true);
      try {
        const [geo, rev] = await Promise.all([
          onCheckGeofence
            ? onCheckGeofence(lat, lng).catch(() => checkPurworejoGeofenceLocal({ lat, lng }))
            : Promise.resolve(checkPurworejoGeofenceLocal({ lat, lng })),
          reverseGeocodePurworejo(lat, lng),
        ]);
        setGeofence(geo);
        setFullAddress(rev.address);
        setDistrict(geo.zoneName || rev.district);
      } finally {
        setLocLoading(false);
      }
    },
    [onCheckGeofence],
  );

  useEffect(() => {
    if (!onCheckGeofence) return;
    void onCheckGeofence(pin.lat, pin.lng)
      .then((res) => setGeofence(res))
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUseCurrentGps = async () => {
    setLocLoading(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert(
          'Izin Lokasi Dibutuhkan',
          'Aktifkan izin lokasi di pengaturan HP agar Puro bisa mengunci titik GPS rumah kamu.',
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await inspectPin(pos.coords.latitude, pos.coords.longitude);
    } catch {
      Alert.alert('GPS Belum Siap', 'Pastikan layanan lokasi HP aktif lalu coba lagi.');
    } finally {
      setLocLoading(false);
    }
  };

  const handleSave = () => {
    if (!fullAddress.trim()) {
      Alert.alert('Alamat Belum Diisi', 'Isi alamat lengkap atau ketuk Lokasi Saat Ini pada peta.');
      return;
    }
    const distMeters = estimateRoadDistanceMeters(PURWOREJO_CENTER, pin);
    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}`,
      label,
      icon: label === 'Rumah' ? 'home' : label === 'Kantor' ? 'work' : 'pin',
      recipient: recipient.trim() || 'Penerima',
      phone: phone.trim(),
      address: fullAddress.trim(),
      district: district || 'Kec. Purworejo',
      detail: notes.trim(),
      distanceKm: Number(Math.max(0.6, distMeters / 1000).toFixed(1)),
      lat: pin.lat,
      lng: pin.lng,
      isDefault,
    };
    onSaveAddress(newAddr);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Tambah Alamat Baru</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.bodyPad, { paddingBottom: 108 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Interactive Purworejo Leaflet OSM Pin Map Card */}
        <View style={styles.mapPinCard}>
          <LeafletMapView
            height={210}
            center={pin}
            zoom={15}
            markers={[
              {
                id: 'addr-pin',
                lat: pin.lat,
                lng: pin.lng,
                label: 'Geser / Tap Pin',
                role: 'pin',
                draggable: true,
                pulse: true,
              },
            ]}
            showWave1Zones
            interactivePin
            fitToBounds={false}
            onPinMove={(lat, lng) => void inspectPin(lat, lng)}
          />

          <View
            style={[
              styles.mapPinTopLeft,
              !geofence.allowedDelivery && { backgroundColor: '#FEF6D8', borderColor: '#B45309' },
            ]}
          >
            <Ionicons
              name={geofence.allowedDelivery ? 'checkmark-circle' : 'alert-circle'}
              size={13}
              color={geofence.allowedDelivery ? theme.colors.primaryDark : '#B45309'}
            />
            <Text
              style={[
                styles.mapPinTopText,
                !geofence.allowedDelivery && { color: '#92400E' },
              ]}
            >
              {geofence.allowedDelivery
                ? `${geofence.zoneName} · Wave 1 Aktif`
                : geofence.inPurworejo
                  ? 'Luar Zona Antar (Self-Pickup)'
                  : 'Di Luar Kab. Purworejo'}
            </Text>
          </View>

          <Pressable
            style={styles.gpsBtnFloat}
            onPress={() => void handleUseCurrentGps()}
            disabled={locLoading}
          >
            {locLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primaryDark} />
            ) : (
              <Ionicons name="locate" size={14} color={theme.colors.primaryDark} />
            )}
            <Text style={styles.gpsBtnText}>
              {locLoading ? 'Mencari GPS...' : 'Lokasi Saat Ini'}
            </Text>
          </Pressable>
        </View>

        <Text style={{ fontSize: 11.5, color: theme.colors.textMuted, fontWeight: '600', marginTop: -6 }}>
          Ketuk atau geser pin di peta OSM Purworejo ({pin.lat.toFixed(4)}, {pin.lng.toFixed(4)})
        </Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Label Alamat</Text>
          <View style={styles.chipRow}>
            {ADDR_LABELS.map((l) => {
              const active = label === l;
              return (
                <Pressable
                  key={l}
                  onPress={() => setLabel(l)}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {l}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Alamat Lengkap</Text>
            <TextInput
              value={fullAddress}
              onChangeText={setFullAddress}
              placeholder="Contoh: Jl. Ahmad Yani No. 14, Kec. Purworejo"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              style={[styles.fieldInput, { minHeight: 62, textAlignVertical: 'top' }]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Patokan / Catatan Driver</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Contoh: Depan masjid / pagar hijau"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.fieldInput}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nama Penerima</Text>
            <TextInput
              value={recipient}
              onChangeText={setRecipient}
              placeholder="Nama penerima paket/pesanan"
              placeholderTextColor={theme.colors.textMuted}
              style={styles.fieldInput}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>No. WhatsApp</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="08xxxxxxxxxx"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="phone-pad"
              style={styles.fieldInput}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Jadikan sebagai alamat utama</Text>
            <Switch
              value={isDefault}
              onValueChange={setIsDefault}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable style={styles.primaryPillBtn} onPress={handleSave}>
          <Text style={styles.primaryPillText}>Simpan Alamat</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 17: NOTIFIKASI & STATUS PEMBAYARAN (Stitch Notifikasi.html)
 * ============================================================================ */
const NOTIF_FILTERS = ['Semua', 'Pesanan', 'Promo', 'Info Akun'] as const;

export function NotificationsScreen({
  notifications,
  onBack,
  onMarkAllRead,
  onAction,
}: {
  notifications: BuyerNotification[];
  onBack: () => void;
  onMarkAllRead: () => void;
  onAction: (target: 'TRACKING' | 'VOUCHER' | 'ORDERS') => void;
}) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<string>('Semua');

  const list = useMemo(
    () =>
      filter === 'Semua'
        ? notifications
        : notifications.filter((n) => n.category === filter),
    [filter, notifications],
  );

  const iconForNotif = (ic: BuyerNotification['icon']): keyof typeof Ionicons.glyphMap => {
    if (ic === 'check') return 'checkmark-circle';
    if (ic === 'driver') return 'bicycle';
    if (ic === 'promo') return 'pricetag';
    if (ic === 'parcel') return 'cube';
    return 'shield-checkmark';
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Notifikasi</Text>
        <Pressable onPress={onMarkAllRead}>
          <Text style={styles.linkGreen}>Tandai dibaca</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {NOTIF_FILTERS.map((f) => {
            const active = filter === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {list.map((n) => (
          <View
            key={n.id}
            style={[styles.notifCard, n.unread && styles.notifCardUnread]}
          >
            <View style={styles.notifIconBox}>
              <Ionicons name={iconForNotif(n.icon)} size={20} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.notifHeadRow}>
                <Text style={styles.notifTitle}>{n.title}</Text>
                <Text style={styles.notifTime}>{n.time}</Text>
              </View>
              <Text style={styles.notifBody}>{n.body}</Text>
              {n.ctaLabel && n.targetRoute && (
                <Pressable
                  style={styles.notifCtaBtn}
                  onPress={() => onAction(n.targetRoute!)}
                >
                  <Text style={styles.notifCtaText}>{n.ctaLabel} →</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 13: PUSAT BANTUAN & CS (Stitch PusatBantuan.html)
 * ============================================================================ */
export function SupportScreen({
  onOpenLiveChatCs,
}: {
  onOpenLiveChatCs: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [faqQuery, setFaqQuery] = useState('');

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.supportHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.supportTitle}>Pusat Bantuan Puro</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={theme.colors.textMuted} />
          <TextInput
            value={faqQuery}
            onChangeText={setFaqQuery}
            placeholder="Cari bantuan pesanan, QRIS, Self-Pickup..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.searchInput}
          />
        </View>
      </View>

      <View style={styles.bodyPad}>
        <Text style={styles.sectionTitle}>Topik Bantuan Cepat</Text>
        <View style={styles.topicGrid}>
          {[
            { label: 'Pesanan Bermasalah', icon: 'receipt-outline' as const, tint: '#E8F6EE', color: theme.colors.primaryDark },
            { label: 'Pembayaran & Refund', icon: 'card-outline' as const, tint: '#FEF7E0', color: theme.colors.accentAmber },
            { label: 'Self-Pickup', icon: 'storefront-outline' as const, tint: '#F3ECFC', color: theme.colors.secondary },
          ]
            .filter((topic) =>
              !faqQuery.trim()
                ? true
                : topic.label.toLowerCase().includes(faqQuery.trim().toLowerCase()),
            )
            .map((t) => (
            <Pressable key={t.label} style={styles.topicCard} onPress={onOpenLiveChatCs}>
              <View style={[styles.topicIcon, { backgroundColor: t.tint }]}>
                <Ionicons name={t.icon} size={20} color={t.color} />
              </View>
              <Text style={styles.topicLabel}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Layanan Bantuan</Text>
        <Pressable style={styles.ticketCard} onPress={onOpenLiveChatCs}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.ticketCode}>CS Puro Purworejo</Text>
            <View style={styles.ticketBadge}>
              <Text style={styles.ticketBadgeText}>Siap Membantu</Text>
            </View>
          </View>
          <Text style={styles.ticketDesc}>
            Ada kendala pesanan, pembayaran QRIS, atau Self-Pickup? Mulai chat untuk terhubung
            langsung dengan tim CS Puro Purworejo.
          </Text>
        </Pressable>

        <Pressable style={styles.primaryPillBtn} onPress={onOpenLiveChatCs}>
          <Ionicons name="chatbubbles" size={18} color="#FFFFFF" />
          <Text style={styles.primaryPillText}>Live Chat CS In-App</Text>
        </Pressable>

        <Pressable
          style={styles.waPillBtn}
          onPress={() =>
            Alert.alert('WhatsApp CS Resmi', 'Membuka WhatsApp CS Puro Purworejo...')
          }
        >
          <Ionicons name="logo-whatsapp" size={19} color="#FFFFFF" />
          <Text style={styles.primaryPillText}>Hubungi WhatsApp CS Resmi</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 18: LIVE CHAT CS IN-APP (Stitch LiveChatCS.html)
 * ============================================================================ */
const CS_QUICK_REPLIES = ['Cek status refund', 'Terima kasih infonya', 'Masalah selesai'] as const;

export function LiveChatCsScreen({
  onBack,
  onFetchCsMessages,
  onSendCsMessage,
  onUploadPhoto,
}: {
  onBack: () => void;
  onFetchCsMessages?: () => Promise<{ ticketCode: string; messages: ChatMessage[] } | null>;
  onSendCsMessage?: (text: string, imageUrl?: string) => Promise<void>;
  onUploadPhoto?: (photo: PickedChatPhoto) => Promise<string>;
}) {
  const insets = useSafeAreaInsets();
  const [ticketCode, setTicketCode] = useState('BARU');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!onFetchCsMessages) return;
    let alive = true;
    const sync = () => {
      void onFetchCsMessages()
        .then((res) => {
          if (!alive || !res) return;
          setTicketCode(res.ticketCode);
          if (res.messages.length > 0) setMessages(res.messages);
        })
        .catch(() => {});
    };
    sync();
    const id = setInterval(sync, 6_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [onFetchCsMessages]);

  const sendMsg = (text: string, imageUrl?: string) => {
    const clean = text.trim();
    if (!clean && !imageUrl) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'USER', text: clean, imageUrl, time: 'Baru saja', read: true },
    ]);
    setDraft('');
    if (onSendCsMessage) {
      void onSendCsMessage(clean, imageUrl)
        .then(() =>
          onFetchCsMessages?.().then((res) => {
            if (res) {
              setTicketCode(res.ticketCode);
              if (res.messages.length > 0) setMessages(res.messages);
            }
          }),
        )
        .catch(() => {
          Alert.alert('Gagal Mengirim', 'Periksa koneksi internet Anda lalu coba lagi.');
        });
    }
  };

  const handleAttachPhoto = async () => {
    if (uploadingPhoto || !onUploadPhoto) return;
    const picked = await pickChatPhotoWithPrompt('Lampirkan Foto Bukti CS');
    if (!picked) return;
    setUploadingPhoto(true);
    try {
      const uploadedUrl = await onUploadPhoto(picked);
      sendMsg(draft.trim() || 'Lampiran foto bukti pesanan', uploadedUrl);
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
          <Text style={styles.csHeaderName}>CS Puro Purworejo</Text>
          <Text style={styles.csHeaderSub}>Online · Layanan Bantuan</Text>
        </View>
        <View style={styles.ticketChip}>
          <Text style={styles.ticketChipText}>{ticketCode}</Text>
        </View>
      </View>

      <View style={styles.csTicketBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.csBannerTitle}>
            {ticketCode === 'BARU' ? 'Mulai Percakapan Baru' : `Tiket ${ticketCode}`}
          </Text>
          <Text style={styles.csBannerSub}>Tim CS Puro Purworejo</Text>
        </View>
        <View style={styles.ticketBadge}>
          <Text style={styles.ticketBadgeText}>Aktif</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.chatBody} showsVerticalScrollIndicator={false}>
        {messages.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 20 }]}>
            <Text style={{ fontSize: 13, color: theme.colors.textMuted, textAlign: 'center' }}>
              Belum ada pesan. Tulis kendala atau pertanyaan Anda di bawah untuk membuat tiket CS.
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
                    <Image
                      source={{ uri: m.imageUrl }}
                      style={{ width: 210, height: 150, borderRadius: 12, marginBottom: 6 }}
                      resizeMode="cover"
                    />
                  </Pressable>
                ) : null}
                {m.text ? (
                  <Text style={[styles.bubbleText, isUser && { color: '#FFFFFF' }]}>{m.text}</Text>
                ) : null}
                {m.refundCard && (
                  <View style={styles.refundBox}>
                    <Ionicons name="card-outline" size={16} color={theme.colors.primaryDark} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.refundTitle}>{m.refundCard.title}</Text>
                      <Text style={styles.refundSub}>{m.refundCard.subtitle}</Text>
                    </View>
                  </View>
                )}
                <Text style={[styles.bubbleTime, isUser && { color: '#D1FADF' }]}>{m.time}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.chatFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickReplyRow}
        >
          {CS_QUICK_REPLIES.map((qr) => (
            <Pressable key={qr} style={styles.quickReplyChip} onPress={() => sendMsg(qr)}>
              <Text style={styles.quickReplyText}>{qr}</Text>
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
              <ActivityIndicator size="small" color={theme.colors.primaryDark} />
            ) : (
              <Ionicons name="camera-outline" size={20} color={theme.colors.textSecondary} />
            )}
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Tulis pesan untuk CS Puro..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => sendMsg(draft)}>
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
 * SCREEN 19: PRIVASI, KETENTUAN & HAPUS AKUN (Stitch LegalHapusAkun.html)
 * ============================================================================ */
export function LegalAccountScreen({
  initialTab = 'PRIVACY',
  onBack,
  onAccountDeleted,
}: {
  initialTab?: 'PRIVACY' | 'TERMS' | 'DELETE';
  onBack: () => void;
  onAccountDeleted: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'PRIVACY' | 'TERMS' | 'DELETE'>(initialTab);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Privasi &amp; Ketentuan</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.legalTabs}>
        {(
          [
            ['PRIVACY', 'Privasi'],
            ['TERMS', 'Ketentuan'],
            ['DELETE', 'Hapus Akun'],
          ] as const
        ).map(([k, label]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[
                styles.legalTabBtn,
                active && (k === 'DELETE' ? styles.legalTabDanger : styles.legalTabActive),
              ]}
            >
              <Text
                style={[
                  styles.legalTabText,
                  active && { color: '#FFFFFF' },
                  !active && k === 'DELETE' && { color: theme.colors.danger },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.bodyPad} showsVerticalScrollIndicator={false}>
        {tab === 'PRIVACY' && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Kebijakan Privasi Puro</Text>
              <View style={styles.uuBadge}>
                <Text style={styles.uuBadgeText}>UU PDP RI</Text>
              </View>
            </View>
            <Text style={styles.legalParagraph}>
              Puro melindungi data pribadi warga Purworejo. Kami hanya mengumpulkan data yang
              diperlukan untuk memproses pesanan dan pengiriman:
            </Text>
            <Text style={styles.legalBullet}>
              • Identitas &amp; WhatsApp: Nama, email, dan nomor WhatsApp terverifikasi untuk
              keamanan akun dan notifikasi pesanan.
            </Text>
            <Text style={styles.legalBullet}>
              • Lokasi &amp; Alamat: Titik peta pengantaran di area Purworejo hanya dibagikan ke
              driver saat pesanan aktif (tanpa pelacakan latar belakang di app Pembeli).
            </Text>
            <Text style={styles.legalBullet}>
              • Pembayaran Aman: Transaksi QRIS, E-Wallet, dan VA diproses melalui gerbang
              pembayaran berlisensi Bank Indonesia.
            </Text>
          </View>
        )}

        {tab === 'TERMS' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Syarat &amp; Ketentuan Layanan</Text>
            <Text style={styles.legalBullet}>
              1. Pesanan yang sudah diterima oleh UMKM (status Diterima / Disiapkan) tidak dapat
              dibatalkan sepihak oleh pembeli.
            </Text>
            <Text style={styles.legalBullet}>
              2. Metode COD dibatasi maksimal Rp50.000 dengan akun WA terverifikasi. Pembatalan
              fiktif COD sebanyak 2× otomatis menonaktifkan akses COD.
            </Text>
            <Text style={styles.legalBullet}>
              3. Biaya di luar harga menu dan ongkir ditampilkan transparan sebagai Biaya Layanan
              Aplikasi sesuai ketentuan Bank Indonesia.
            </Text>
          </View>
        )}

        {tab === 'DELETE' && (
          <View style={[styles.card, { borderColor: '#FECDD3' }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.danger }]}>
              Permintaan Hapus Akun Permanen
            </Text>
            <Text style={styles.legalParagraph}>
              Sesuai kebijakan Google Play Store &amp; UU PDP RI, penghapusan akun akan
              menghapus/menganonimkan seluruh data pribadi (nama, email, nomor WA, dan alamat
              tersimpan). Catatan transaksi keuangan yang sudah selesai tetap disimpan secara
              anonim untuk keperluan audit akuntansi.
            </Text>

            <Pressable
              style={styles.checkRow}
              onPress={() => setConfirmDelete((v) => !v)}
            >
              <Ionicons
                name={confirmDelete ? 'checkbox' : 'square-outline'}
                size={20}
                color={confirmDelete ? theme.colors.danger : theme.colors.textMuted}
              />
              <Text style={styles.legalBullet}>
                Saya paham akun akan dinonaktifkan permanen dan tidak ada pesanan aktif.
              </Text>
            </Pressable>

            <Pressable
              disabled={!confirmDelete}
              style={[styles.dangerPillBtn, !confirmDelete && { opacity: 0.45 }]}
              onPress={() =>
                Alert.alert(
                  'Konfirmasi Hapus Akun Permanen',
                  'Data pribadi Anda akan dihapus/dianonimkan permanen. Lanjutkan?',
                  [
                    { text: 'Batal', style: 'cancel' },
                    { text: 'Hapus Akun', style: 'destructive', onPress: onAccountDeleted },
                  ],
                )
              }
            >
              <Ionicons name="trash-outline" size={17} color="#FFFFFF" />
              <Text style={styles.primaryPillText}>Ajukan Penghapusan Akun</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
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
  profileHero: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: theme.radius.hero,
    borderBottomRightRadius: theme.radius.hero,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  profileInitials: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.primaryDark,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  profilePhone: {
    fontSize: 13,
    color: '#D1FADF',
    fontWeight: '600',
  },
  waStatusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginTop: 2,
  },
  waStatusText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  bodyPad: {
    padding: 16,
    gap: 14,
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  linkGreen: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    backgroundColor: theme.colors.bg,
  },
  addrRowActive: {
    borderColor: theme.colors.primary,
    backgroundColor: '#F4FBF7',
  },
  addrIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  addrSub: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  rowDivider: {
    height: 1,
    backgroundColor: theme.colors.borderLight,
  },
  promoInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  promoInput: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  applyBtn: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  promoStatus: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  chipScroll: {
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterPillActive: {
    backgroundColor: theme.colors.primaryDark,
    borderColor: theme.colors.primaryDark,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  voucherCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 7,
    ...theme.shadow.sm,
  },
  voucherHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voucherCodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  voucherCodeText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.primaryDark,
  },
  voucherBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.accentAmber,
  },
  voucherTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  voucherSub: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    lineHeight: 17,
  },
  voucherFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  voucherMin: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  useBtn: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  useBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mapPinCard: {
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  mapPinTopLeft: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    ...theme.shadow.sm,
  },
  mapPinTopText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  gpsBtnFloat: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    ...theme.shadow.sm,
  },
  gpsBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  fieldInput: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  switchLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    ...theme.shadow.md,
  },
  waPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.whatsapp,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    ...theme.shadow.md,
  },
  dangerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.danger,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
  },
  primaryPillText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 13,
  },
  notifCardUnread: {
    backgroundColor: '#F4FBF7',
    borderColor: '#BBF7D0',
  },
  notifIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  notifTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  notifTime: {
    fontSize: 11,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  notifBody: {
    fontSize: 12.5,
    color: theme.colors.textSecondary,
    lineHeight: 17,
  },
  notifCtaBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  notifCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  supportHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 11,
  },
  supportTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingHorizontal: 14,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  topicGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  topicCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    alignItems: 'center',
    gap: 8,
    ...theme.shadow.sm,
  },
  topicIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 8,
    ...theme.shadow.sm,
  },
  ticketCode: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ticketBadge: {
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  ticketBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.accentAmber,
  },
  ticketDesc: {
    fontSize: 12.5,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  csHeaderName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  csHeaderSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.primaryDark,
  },
  ticketChip: {
    backgroundColor: theme.colors.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  ticketChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  csTicketBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  csBannerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  csBannerSub: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
  },
  chatBody: {
    padding: 16,
    gap: 10,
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
    maxWidth: '84%',
    borderRadius: 18,
    padding: 12,
    gap: 7,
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
  bubbleText: {
    fontSize: 13.5,
    color: theme.colors.ink,
    lineHeight: 19,
  },
  bubbleTime: {
    fontSize: 10.5,
    color: theme.colors.textMuted,
    textAlign: 'right',
  },
  refundBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.primarySoft,
    padding: 9,
    borderRadius: 12,
  },
  refundTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  refundSub: {
    fontSize: 11,
    color: theme.colors.textSecondary,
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
  legalTabs: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  legalTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
  },
  legalTabActive: {
    backgroundColor: theme.colors.primaryDark,
  },
  legalTabDanger: {
    backgroundColor: theme.colors.danger,
  },
  legalTabText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.text,
  },
  uuBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  uuBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  legalParagraph: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 19,
  },
  legalBullet: {
    fontSize: 12.5,
    color: theme.colors.text,
    lineHeight: 18,
    flex: 1,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 4,
  },
});
