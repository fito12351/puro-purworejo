import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EMERGENCY_REASONS, type TripRecord } from '../data/driverData';
import { SoftyFadeIn, SoftyPressable } from '../components/SoftyMotion';
import { driverTheme as t, formatRp } from '../theme';

/* ============================================================================
 * SCREEN 5: PROMINENT DISCLOSURE GPS PLAY STORE (Stitch IzinLokasi.html)
 * ============================================================================ */
export function GpsDisclosureScreen({
  onAccept,
  onSkip,
}: {
  onAccept: () => void;
  onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.padBody,
        { paddingTop: Math.max(insets.top, 16) + 16, paddingBottom: 32 },
      ]}
    >
      <View style={styles.disclosureCard}>
        <View style={styles.gpsCircle}>
          <Ionicons name="navigate" size={40} color={t.colors.emeraldDark} />
        </View>
        <View style={styles.greenPill}>
          <Text style={styles.greenPillText}>Izin Lokasi GPS · Wajib Play Store</Text>
        </View>
        <Text style={styles.heroTitle}>Izinkan Lokasi Latar Belakang</Text>
        <Text style={styles.heroSub}>
          PuroDriver mengumpulkan data lokasi di latar belakang saat kamu mengaktifkan mode ONLINE
          agar sistem bisa menawarkan order terdekat dan pembeli dapat memantau pengantaran secara
          real-time, bahkan saat aplikasi diminimalkan.
        </Text>

        <View style={styles.reassuranceBox}>
          <View style={styles.reassuranceRow}>
            <Ionicons name="checkmark-circle" size={18} color={t.colors.emeraldDark} />
            <Text style={styles.reassuranceText}>Hanya aktif saat mode ONLINE</Text>
          </View>
          <View style={styles.reassuranceRow}>
            <Ionicons name="pause-circle" size={18} color={t.colors.amber} />
            <Text style={styles.reassuranceText}>Otomatis berhenti saat OFFLINE</Text>
          </View>
        </View>

        <Pressable style={styles.emeraldFullBtn} onPress={onAccept}>
          <Text style={styles.whiteBtnText}>Saya Mengerti &amp; Izinkan</Text>
        </Pressable>

        <Pressable style={styles.ghostCenterBtn} onPress={onSkip}>
          <Text style={styles.mutedBold}>Nanti Saja</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 9: IZIN APLIKASI DRIVER (Stitch IzinAplikasi.html)
 * ============================================================================ */
export function AppPermissionsScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [notif, setNotif] = useState(true);
  const [gps, setGps] = useState(true);
  const [cam, setCam] = useState(true);
  const [battery, setBattery] = useState(true);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Izin Aplikasi Driver</Text>
        <View style={styles.greenPill}>
          <Text style={styles.greenPillText}>4 Izin</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.padBody}>
        <Text style={styles.mutedSmall}>
          Aktifkan izin berikut agar tawaran order masuk berdering tepat waktu dan GPS tetap akurat
          saat berkendara.
        </Text>

        <View style={styles.card}>
          {(
            [
              ['Notifikasi & Suara Order', 'Alarm Auto-Offer 30 detik meski layar terkunci', notif, setNotif],
              ['Lokasi Sepanjang Waktu', 'Mencari order terdekat saat mode ONLINE', gps, setGps],
              ['Kamera Bukti Antar & KYC', 'Foto bukti serah terima & dokumen mitra', cam, setCam],
              ['Bebas Optimasi Baterai', 'Agar koneksi radar GPS tidak terputus di jalan', battery, setBattery],
            ] as const
          ).map(([title, sub, val, setter]) => (
            <View key={title} style={styles.permRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{title}</Text>
                <Text style={styles.mutedSmall}>{sub}</Text>
              </View>
              <Switch
                value={val}
                onValueChange={setter}
                trackColor={{ false: t.colors.border, true: t.colors.emerald }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 10: LOGIN DRIVER (Stitch LoginDriver.html)
 * ============================================================================ */
export function LoginDriverScreen({
  onLoginEmail,
  onOpenRegister,
  loading,
  error,
}: {
  onLoginEmail: (email: string, password: string) => Promise<void>;
  onOpenRegister: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={[styles.darkHero, { paddingTop: Math.max(insets.top, 14) + 12 }]}>
        <View style={styles.rowBetween}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <MaterialCommunityIcons name="motorbike" size={22} color={t.colors.forestInk} />
            </View>
            <View>
              <Text style={styles.brandTitle}>PuroDriver</Text>
              <Text style={styles.brandSub}>Mitra Kurir Purworejo · Production</Text>
            </View>
          </View>
          <View style={styles.goldTag}>
            <Text style={styles.goldTagText}>90% Ongkir</Text>
          </View>
        </View>
        <Text style={styles.darkHeroTitle}>Masuk ke Akun Driver</Text>
        <Text style={styles.darkHeroSub}>
          Masuk dengan akun driver terdaftar untuk mengaktifkan radar pengantaran Purworejo.
        </Text>
      </View>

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
            <Text style={styles.fieldLabel}>Email Driver</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="driver@email.com"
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
            style={[styles.emeraldFullBtn, loading && { opacity: 0.7 }]}
            disabled={loading}
            onPress={() => void onLoginEmail(email.trim(), password)}
          >
            <Text style={styles.whiteBtnText}>
              {loading ? 'Menghubungkan Server...' : 'Masuk Radar Driver'}
            </Text>
          </SoftyPressable>

          <SoftyPressable style={styles.registerCardBtn} onPress={onOpenRegister}>
            <Ionicons name="person-add-outline" size={18} color={t.colors.emeraldDark} />
            <Text style={styles.registerCardText}>Daftar Jadi Mitra Baru</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
          </SoftyPressable>
        </View>
      </SoftyFadeIn>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREENS 6, 11, 12: WIZARD DAFTAR DRIVER 3 LANGKAH
 * (DaftarDataDiri.html + DaftarDriver.html + DaftarRekening.html)
 * ============================================================================ */
export function DriverRegisterWizardScreen({
  onBack,
  onSubmitted,
}: {
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [district, setDistrict] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [plate, setPlate] = useState('');
  const [bank, setBank] = useState<'BRI' | 'BCA' | 'Mandiri' | 'BNI'>('BRI');
  const [accNum, setAccNum] = useState('');

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => (step > 1 ? setStep((step - 1) as 1 | 2) : onBack())}
        >
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.topTitle}>Daftar PuroDriver</Text>
          <Text style={styles.mutedTiny}>Langkah {step} / 3</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.stepperBar}>
        {[
          [1, '1. Data & Motor'],
          [2, '2. Upload KYC'],
          [3, '3. Rekening'],
        ].map(([num, lbl]) => {
          const active = step === num;
          const done = step > (num as number);
          return (
            <View
              key={String(num)}
              style={[
                styles.stepPill,
                active && { backgroundColor: t.colors.forestInk },
                done && { backgroundColor: t.colors.emerald },
              ]}
            >
              <Text style={[styles.stepPillText, (active || done) && { color: '#FFFFFF' }]}>
                {lbl}
              </Text>
            </View>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Identitas Calon Mitra &amp; Motor</Text>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nama Lengkap (Sesuai KTP)</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nama lengkap sesuai KTP"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>NIK KTP (16 Digit)</Text>
              <TextInput
                value={nik}
                onChangeText={setNik}
                placeholder="3306xxxxxxxxxxxx"
                placeholderTextColor={t.colors.textMuted}
                keyboardType="number-pad"
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Kecamatan Domisili (Purworejo)</Text>
              <TextInput
                value={district}
                onChangeText={setDistrict}
                placeholder="Contoh: Purworejo / Kutoarjo / Bayan"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Merk &amp; Tipe Sepeda Motor</Text>
              <TextInput
                value={vehicle}
                onChangeText={setVehicle}
                placeholder="Contoh: Honda Beat / Yamaha Mio"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Plat Nomor</Text>
              <TextInput
                value={plate}
                onChangeText={setPlate}
                placeholder="Contoh: AA 1234 XX"
                placeholderTextColor={t.colors.textMuted}
                style={styles.fieldInput}
              />
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <View style={styles.lockBanner}>
              <Ionicons name="lock-closed" size={15} color={t.colors.emeraldDark} />
              <Text style={styles.lockBannerText}>
                Disimpan di bucket privat terenkripsi (bukan URL publik)
              </Text>
            </View>
            {[
              ['Foto KTP', 'Foto KTP asli terbaca jelas tanpa pantulan', false],
              ['Selfie Memegang KTP', 'Wajah & NIK terbaca jelas tanpa pantulan', false],
              ['Foto SIM C Aktif', 'Masih berlaku & sisi kartu utuh', false],
              ['Foto STNK', 'Lembar depan & pajak tahunan terlihat jelas', false],
              ['Foto Motor (Plat Nomor Terlihat)', 'Tampak depan penuh dengan plat AA', false],
            ].map(([title, sub, uploaded]) => (
              <Pressable
                key={String(title)}
                style={styles.kycRow}
                onPress={() => Alert.alert(String(title), 'Dokumen dipilih untuk diunggah privat.')}
              >
                <Ionicons name="camera-outline" size={20} color={t.colors.emeraldDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{title}</Text>
                  <Text style={styles.mutedSmall}>{sub}</Text>
                </View>
                <Ionicons
                  name={uploaded ? 'checkmark-circle' : 'cloud-upload-outline'}
                  size={20}
                  color={uploaded ? t.colors.emeraldDark : t.colors.textMuted}
                />
              </Pressable>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rekening Pencairan Saldo</Text>
            <Text style={styles.mutedSmall}>
              Nama rekening wajib sama dengan nama KTP pendaftar.
            </Text>
            <View style={styles.bankGrid}>
              {(['BRI', 'BCA', 'Mandiri', 'BNI'] as const).map((b) => (
                <Pressable
                  key={b}
                  onPress={() => setBank(b)}
                  style={[styles.bankChip, bank === b && styles.bankChipActive]}
                >
                  <Text style={[styles.bankChipText, bank === b && { color: '#FFFFFF' }]}>{b}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nomor Rekening ({bank})</Text>
              <TextInput
                value={accNum}
                onChangeText={setAccNum}
                placeholder="Nomor rekening pencairan"
                placeholderTextColor={t.colors.textMuted}
                keyboardType="number-pad"
                style={styles.fieldInput}
              />
            </View>

            <View style={styles.matchBox}>
              <View>
                <Text style={styles.mutedTiny}>Pemilik Rekening</Text>
                <Text style={styles.itemTitle}>
                  {(fullName.trim() || 'SESUAI NAMA KTP').toUpperCase()}
                </Text>
              </View>
              <View style={styles.greenPill}>
                <Text style={styles.greenPillText}>Cocok KTP</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          style={styles.emeraldFullBtn}
          onPress={() => {
            if (step < 3) setStep((step + 1) as 2 | 3);
            else onSubmitted();
          }}
        >
          <Text style={styles.whiteBtnText}>
            {step === 1
              ? 'Lanjut ke Upload Identitas →'
              : step === 2
                ? 'Lanjut ke Rekening Bank →'
                : 'Selesaikan Pendaftaran'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 18: STATUS VERIFIKASI PENDAFTARAN (Stitch StatusVerifikasi.html)
 * ============================================================================ */
export function DriverVerificationStatusScreen({
  driverName = 'Calon Mitra Driver',
  driverVehicle = 'Kendaraan Terdaftar',
  bankLabel = 'Rekening Pencairan',
  onEnterRadar,
}: {
  driverName?: string;
  driverVehicle?: string;
  bankLabel?: string;
  onEnterRadar: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.padBody, { paddingTop: Math.max(insets.top, 16) + 12 }]}
    >
      <View style={styles.disclosureCard}>
        <View style={[styles.gpsCircle, { backgroundColor: t.colors.goldSoft }]}>
          <Ionicons name="hourglass-outline" size={36} color={t.colors.amber} />
        </View>
        <View style={styles.goldTag}>
          <Text style={styles.goldTagText}>Ditinjau · Maks 1×24 jam</Text>
        </View>
        <Text style={styles.heroTitle}>Pendaftaran Diterima</Text>
        <Text style={styles.heroSub}>
          Tim Verifikasi Purworejo sedang memeriksa dokumen Anda. Notifikasi aktif dikirim via
          WhatsApp &amp; aplikasi.
        </Text>

        <View style={styles.reassuranceBox}>
          {[
            [`${driverName} · ${driverVehicle}`, 'Lengkap'],
            ['5 Dokumen Identitas (KTP, SIM C, STNK)', 'Diperiksa'],
            [bankLabel, 'Tercatat'],
          ].map(([lbl, st]) => (
            <View key={lbl} style={styles.rowBetween}>
              <Text style={styles.reassuranceText}>{lbl}</Text>
              <Text style={styles.greenMini}>{st}</Text>
            </View>
          ))}
        </View>

        <Pressable style={styles.emeraldFullBtn} onPress={onEnterRadar}>
          <Text style={styles.whiteBtnText}>Masuk ke Radar (Simulasi Disetujui)</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 7 & 17: PROFIL DRIVER & RIWAYAT PERJALANAN
 * (ProfilDriver.html & RiwayatPerjalanan.html)
 * ============================================================================ */
export function DriverProfileScreen({
  driverName = 'Mitra PuroDriver',
  driverVehicle = 'Motor Terdaftar',
  driverPlate = 'AA',
  driverRating = 4.9,
  trips,
  onOpenAllTrips,
  onOpenEmergency,
  onOpenPermissions,
  onOpenPrivacy,
  onOpenDeleteAccount,
  onOpenLoginDemo,
}: {
  driverName?: string;
  driverVehicle?: string;
  driverPlate?: string;
  driverRating?: number;
  trips: TripRecord[];
  onOpenAllTrips: () => void;
  onOpenEmergency: () => void;
  onOpenPermissions: () => void;
  onOpenPrivacy: () => void;
  onOpenDeleteAccount: () => void;
  onOpenLoginDemo: () => void;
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
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.darkHero, { paddingTop: Math.max(insets.top, 14) + 10 }]}>
        <View style={styles.brandRow}>
          <View style={styles.profileBigAvatar}>
            <Text style={styles.profileBigInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandTitle}>{driverName}</Text>
            <Text style={styles.brandSub}>
              ★ {driverRating.toFixed(2)} · {trips.length} Antar · Mitra Aktif Purworejo
            </Text>
          </View>
        </View>

        <View style={styles.vehicleCard}>
          <MaterialCommunityIcons name="motorbike" size={20} color={t.colors.gold} />
          <View style={{ flex: 1 }}>
            <Text style={styles.vehicleTitle}>{driverVehicle} · {driverPlate}</Text>
            <Text style={styles.brandSub}>Kendaraan Utama Terdaftar</Text>
          </View>
          <View style={styles.greenPill}>
            <Text style={styles.greenPillText}>Aktif</Text>
          </View>
        </View>
      </View>

      <View style={styles.padBody}>
        {/* Recent Trips */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Riwayat Perjalanan</Text>
            <Pressable onPress={onOpenAllTrips}>
              <Text style={styles.greenLink}>Lihat Selengkapnya →</Text>
            </Pressable>
          </View>
          {trips.length === 0 ? (
            <Text style={styles.mutedSmall}>
              Belum ada riwayat perjalanan selesai. Aktifkan saklar ONLINE di Beranda untuk mulai
              menerima order.
            </Text>
          ) : (
            trips.slice(0, 3).map((tr) => (
              <View key={tr.id} style={styles.tripRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.mutedTiny}>
                    {tr.service} · {tr.timeLabel}
                  </Text>
                  <Text style={styles.itemTitle}>{tr.route}</Text>
                  <Text style={styles.mutedSmall}>{tr.meta}</Text>
                </View>
                <Text style={styles.tripEarn}>+{formatRp(tr.netEarningRp)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Quick Links */}
        <View style={styles.card}>
          <Pressable style={styles.menuLinkRow} onPress={onOpenEmergency}>
            <Ionicons name="warning-outline" size={19} color={t.colors.danger} />
            <Text style={styles.menuLinkText}>Pusat Bantuan &amp; Lapor Darurat</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.menuLinkRow} onPress={onOpenPermissions}>
            <Ionicons name="options-outline" size={19} color={t.colors.emeraldDark} />
            <Text style={styles.menuLinkText}>Izin GPS, Notifikasi &amp; Baterai</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.menuLinkRow} onPress={onOpenPrivacy}>
            <Ionicons name="shield-checkmark-outline" size={19} color={t.colors.purple} />
            <Text style={styles.menuLinkText}>Kebijakan Privasi Mitra</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.menuLinkRow} onPress={onOpenLoginDemo}>
            <Ionicons name="log-out-outline" size={19} color={t.colors.textSecondary} />
            <Text style={styles.menuLinkText}>Keluar / Logout (Offline GPS)</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.textMuted} />
          </Pressable>
          <View style={styles.divider} />
          <Pressable style={styles.menuLinkRow} onPress={onOpenDeleteAccount}>
            <Ionicons name="trash-outline" size={19} color={t.colors.danger} />
            <Text style={[styles.menuLinkText, { color: t.colors.danger }]}>Hapus Akun Mitra</Text>
            <Ionicons name="chevron-forward" size={17} color={t.colors.danger} />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

export function TripHistoryScreen({
  trips,
  onBack,
}: {
  trips: TripRecord[];
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<'Semua' | 'PuroFood' | 'PuroKirim' | 'PuroMart'>('Semua');
  const filtered = useMemo(
    () => (filter === 'Semua' ? trips : trips.filter((x) => x.service === filter)),
    [filter, trips],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Riwayat Perjalanan</Text>
        <View style={styles.greenPill}>
          <Text style={styles.greenPillText}>{trips.length} Antar</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.padBody}>
        <View style={styles.filterRow}>
          {(['Semua', 'PuroFood', 'PuroKirim', 'PuroMart'] as const).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterPill, filter === f && styles.filterPillActive]}
            >
              <Text style={[styles.filterPillText, filter === f && { color: '#FFFFFF' }]}>{f}</Text>
            </Pressable>
          ))}
        </View>

        {filtered.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 24 }]}>
            <Text style={styles.itemTitle}>Belum ada perjalanan di kategori ini</Text>
            <Text style={[styles.mutedSmall, { textAlign: 'center' }]}>
              Riwayat order yang selesai akan tercatat otomatis di sini.
            </Text>
          </View>
        )}
        {filtered.map((tr) => (
          <View key={tr.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.greenPill}>
                <Text style={styles.greenPillText}>{tr.service}</Text>
              </View>
              <Text style={styles.mutedTiny}>{tr.timeLabel}</Text>
            </View>
            <Text style={styles.itemTitle}>{tr.route}</Text>
            <View style={styles.rowBetween}>
              <Text style={styles.mutedSmall}>{tr.meta}</Text>
              <Text style={styles.tripEarn}>+{formatRp(tr.netEarningRp)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 8: BANTUAN DARURAT DRIVER (Stitch PusatBantuan.html)
 * ============================================================================ */
export function DriverEmergencySupportScreen({
  activeOrderCode,
  activeOrderRoute,
  onBack,
  onSendEmergencyAlert,
}: {
  activeOrderCode?: string;
  activeOrderRoute?: string;
  onBack: () => void;
  onSendEmergencyAlert: (reason: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string>(EMERGENCY_REASONS[0].label);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Bantuan Darurat Driver</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody}>
        <View style={styles.urgentBanner}>
          <Ionicons name="warning" size={20} color={t.colors.danger} />
          <Text style={styles.urgentBannerText}>
            Prioritas respon Admin Dispatch Purworejo &lt; 2 menit saat order aktif bermasalah.
          </Text>
        </View>

        {activeOrderCode && (
          <View style={styles.card}>
            <Text style={styles.mutedTiny}>Order Aktif Terpilih</Text>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={2}>
                {activeOrderRoute || 'Pengantaran Aktif Purworejo'}
              </Text>
              <View style={styles.goldTag}>
                <Text style={styles.goldTagText}>{activeOrderCode}</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pilih Kendala Cepat (1 Ketuk)</Text>
          {EMERGENCY_REASONS.map((r) => {
            const active = selected === r.label;
            return (
              <Pressable
                key={r.id}
                onPress={() => setSelected(r.label)}
                style={[styles.reasonRow, active && styles.reasonRowActive]}
              >
                <Ionicons
                  name={r.icon}
                  size={18}
                  color={active ? t.colors.danger : t.colors.textSecondary}
                />
                <Text style={[styles.itemTitle, { flex: 1 }]}>{r.label}</Text>
                <Ionicons
                  name={active ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={active ? t.colors.danger : t.colors.border}
                />
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={styles.dangerFullBtn}
          onPress={() => onSendEmergencyAlert(selected)}
        >
          <Ionicons name="notifications" size={18} color="#FFFFFF" />
          <Text style={styles.whiteBtnText}>Kirim Alert Darurat ke Admin Dispatch</Text>
        </Pressable>

        <Pressable
          style={styles.waBtn}
          onPress={() => Alert.alert('WA / Telepon Darurat', 'Menghubungi Hotline Dispatch Purworejo...')}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          <Text style={styles.whiteBtnText}>WA / Telepon CS Darurat</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 19 & 20: KEBIJAKAN PRIVASI & HAPUS AKUN MITRA
 * (KebijakanPrivasi.html & HapusAkun.html)
 * ============================================================================ */
export function DriverPrivacyScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Kebijakan Privasi Mitra</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody}>
        <View style={styles.card}>
          <Text style={styles.mutedTiny}>Diperbarui Desember 2026 · Puro Purworejo</Text>
          <Text style={styles.cardTitle}>1. Data Lokasi (GPS) Latar Belakang</Text>
          <Text style={styles.mutedSmall}>
            Lokasi dikumpulkan hanya saat saklar status ONLINE aktif untuk mencocokkan order
            terdekat dan menampilkan posisi pengantaran kepada pembeli. Pelacakan berhenti otomatis
            saat OFFLINE.
          </Text>
          <Text style={styles.cardTitle}>2. Keamanan Dokumen Identitas (KYC)</Text>
          <Text style={styles.mutedSmall}>
            Foto KTP, SIM C, STNK, dan kendaraan disimpan terenkripsi di server privat Puro dan
            diakses melalui Presigned URL terbatas oleh admin verifikasi.
          </Text>
          <Text style={styles.cardTitle}>3. Hak Penghapusan Akun</Text>
          <Text style={styles.mutedSmall}>
            Mitra dapat mengajukan penghapusan akun &amp; anonimisasi data pribadi kapan saja
            setelah seluruh saldo diselesaikan.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

export function DriverDeleteAccountScreen({
  availableRp,
  onBack,
  onConfirmDelete,
}: {
  availableRp: number;
  onBack: () => void;
  onConfirmDelete: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('Sudah tidak aktif menjadi mitra kurir');

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Hapus Akun Mitra</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody}>
        {availableRp > 0 && (
          <View style={styles.urgentBanner}>
            <Ionicons name="warning" size={20} color={t.colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: t.colors.danger }]}>
                Saldo Masih Tersedia: {formatRp(availableRp)}
              </Text>
              <Text style={styles.mutedSmall}>
                Tarik seluruh saldo terlebih dahulu sebelum menghapus akun agar dana tidak tertahan.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pilih Alasan Penghapusan</Text>
          {[
            'Sudah tidak aktif menjadi mitra kurir',
            'Ingin mendaftar ulang dengan nomor baru',
            'Kendala teknis atau alasan lainnya',
          ].map((r) => (
            <Pressable
              key={r}
              onPress={() => setReason(r)}
              style={[styles.reasonRow, reason === r && styles.reasonRowActive]}
            >
              <Text style={[styles.itemTitle, { flex: 1 }]}>{r}</Text>
              <Ionicons
                name={reason === r ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={reason === r ? t.colors.danger : t.colors.border}
              />
            </Pressable>
          ))}
        </View>

        <Pressable
          style={[styles.dangerFullBtn, availableRp > 0 && { opacity: 0.45 }]}
          disabled={availableRp > 0}
          onPress={() =>
            Alert.alert(
              'Konfirmasi Hapus Akun Permanen',
              'Data pribadi Anda akan dianonimkan permanen dan tidak bisa dikembalikan. Lanjutkan?',
              [
                { text: 'Batal', style: 'cancel' },
                { text: 'Hapus Akun', style: 'destructive', onPress: onConfirmDelete },
              ],
            )
          }
        >
          <Text style={styles.whiteBtnText}>Hapus Akun Permanen</Text>
        </Pressable>

        <Pressable style={styles.ghostCenterBtn} onPress={onBack}>
          <Text style={styles.mutedBold}>Batalkan &amp; Kembali</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.bg },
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
  topTitle: { fontSize: 16, fontWeight: '800', color: t.colors.forestInk },
  padBody: { padding: 16, gap: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  disclosureCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xxl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    ...t.shadow.md,
  },
  gpsCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: t.colors.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenPill: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  greenPillText: { fontSize: 11, fontWeight: '800', color: t.colors.emeraldDark },
  goldTag: {
    backgroundColor: t.colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  goldTagText: { fontSize: 11, fontWeight: '800', color: t.colors.amber },
  heroTitle: { fontSize: 21, fontWeight: '900', color: t.colors.forestInk, textAlign: 'center' },
  heroSub: { fontSize: 13, color: t.colors.textSecondary, textAlign: 'center', lineHeight: 19 },
  reassuranceBox: {
    width: '100%',
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.lg,
    padding: 13,
    gap: 10,
  },
  reassuranceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reassuranceText: { fontSize: 12.5, fontWeight: '700', color: t.colors.forestInk },
  greenMini: { fontSize: 11.5, fontWeight: '800', color: t.colors.emeraldDark },
  emeraldFullBtn: {
    width: '100%',
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerFullBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.danger,
    borderRadius: t.radius.full,
    paddingVertical: 14,
  },
  waBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.whatsapp,
    borderRadius: t.radius.full,
    paddingVertical: 13,
  },
  whiteBtnText: { fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  ghostCenterBtn: { paddingVertical: 8, alignItems: 'center' },
  mutedBold: { fontSize: 13.5, fontWeight: '700', color: t.colors.textMuted },
  mutedSmall: { fontSize: 12, color: t.colors.textMuted, lineHeight: 17 },
  mutedTiny: { fontSize: 11, fontWeight: '600', color: t.colors.textMuted },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 15,
    gap: 12,
    ...t.shadow.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: t.colors.forestInk },
  itemTitle: { fontSize: 13.5, fontWeight: '800', color: t.colors.forestInk },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  darkHero: {
    backgroundColor: t.colors.forestInk,
    paddingHorizontal: 16,
    paddingBottom: 22,
    borderBottomLeftRadius: t.radius.hero,
    borderBottomRightRadius: t.radius.hero,
    gap: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: t.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  brandSub: { fontSize: 12, color: '#CBD5E1' },
  darkHeroTitle: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: 4 },
  darkHeroSub: { fontSize: 12.5, color: '#CBD5E1', lineHeight: 18 },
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
  googleBtnText: { fontSize: 14, fontWeight: '800', color: t.colors.forestInk },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 12.5, fontWeight: '700', color: t.colors.textSecondary },
  fieldInput: {
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: t.colors.forestInk,
  },
  phoneInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  prefix: { fontSize: 14, fontWeight: '800', color: t.colors.forestInk },
  inputFlex: { flex: 1, fontSize: 14, color: t.colors.forestInk },
  registerCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: t.colors.emeraldSoft,
    padding: 13,
    borderRadius: t.radius.lg,
  },
  registerCardText: { flex: 1, fontSize: 13.5, fontWeight: '800', color: t.colors.emeraldDark },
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
    alignItems: 'center',
  },
  stepPillText: { fontSize: 10.5, fontWeight: '800', color: t.colors.textMuted },
  lockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: t.colors.emeraldSoft,
    padding: 10,
    borderRadius: 10,
  },
  lockBannerText: { flex: 1, fontSize: 11.5, fontWeight: '700', color: t.colors.emeraldDark },
  kycRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 11,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: t.colors.border,
    backgroundColor: t.colors.bg,
  },
  bankGrid: { flexDirection: 'row', gap: 8 },
  bankChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.bg,
    alignItems: 'center',
  },
  bankChipActive: { backgroundColor: t.colors.forestInk, borderColor: t.colors.forestInk },
  bankChipText: { fontSize: 13, fontWeight: '800', color: t.colors.forestInk },
  matchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: t.colors.emeraldSoft,
    padding: 12,
    borderRadius: t.radius.md,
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
  profileBigAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: t.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBigInitials: { fontSize: 20, fontWeight: '900', color: t.colors.forestInk },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: t.radius.lg,
    padding: 12,
  },
  vehicleTitle: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  greenLink: { fontSize: 12.5, fontWeight: '800', color: t.colors.emeraldDark },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.borderLight,
  },
  tripEarn: { fontSize: 14, fontWeight: '900', color: t.colors.emeraldDark, fontVariant: ['tabular-nums'] },
  menuLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 4 },
  menuLinkText: { flex: 1, fontSize: 13.5, fontWeight: '700', color: t.colors.forestInk },
  divider: { height: 1, backgroundColor: t.colors.borderLight },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: t.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  filterPillActive: { backgroundColor: t.colors.forestInk, borderColor: t.colors.forestInk },
  filterPillText: { fontSize: 12.5, fontWeight: '700', color: t.colors.text },
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: t.colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: t.radius.lg,
    padding: 12,
  },
  urgentBannerText: { flex: 1, fontSize: 12.5, fontWeight: '800', color: t.colors.danger },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.bg,
  },
  reasonRowActive: {
    borderColor: t.colors.danger,
    backgroundColor: '#FFF5F6',
  },
});
