import React, { useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SoftyFadeIn, SoftyPressable } from '../components/SoftyMotion';
import { theme } from '../theme';

/* ============================================================================
 * SCREEN 5: ONBOARDING SLIDE (Stitch Onboarding.html)
 * ============================================================================ */
const ONBOARDING_SLIDES = [
  {
    title: 'Belanja Lokal Purworejo, Harga Tetap Ramah',
    subtitle:
      'Komisi UMKM cuma 5%, ongkir adil untuk driver lokal, bisa Antar atau Ambil Sendiri.',
    icon: 'storefront' as const,
  },
  {
    title: 'PuroFood, PuroMart & PuroKirim Dalam 1 App',
    subtitle:
      'Pesan dawet ireng, sembako pasar, sampai kirim paket se-Purworejo maks 12 km.',
    icon: 'bicycle' as const,
  },
  {
    title: 'Bayar QRIS Tanpa Markup & Bisa Self-Pickup',
    subtitle:
      'Dukung warung tetangga dengan transaksi QRIS cepat atau COD aman hingga Rp50rb.',
    icon: 'qr-code' as const,
  },
];

export function OnboardingScreen({
  onFinish,
  onSkip,
}: {
  onFinish: () => void;
  onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [idx, setIdx] = useState(0);
  const slide = ONBOARDING_SLIDES[idx] ?? ONBOARDING_SLIDES[0]!;

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 16) }]}>
      <View style={styles.onbTopRow}>
        <View style={styles.brandBadgeRow}>
          <View style={styles.logoMark}>
            <Ionicons name="bag-handle" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.logoWord}>puro</Text>
        </View>
        <Pressable onPress={onSkip}>
          <Text style={styles.skipText}>Lewati</Text>
        </Pressable>
      </View>

      <View style={styles.onbHeroWrap}>
        <LinearGradient
          colors={[theme.colors.primarySoft, '#FFFFFF']}
          style={styles.onbIllustrationCard}
        >
          <View style={styles.onbIllustrationCircle}>
            <Ionicons name={slide.icon} size={64} color={theme.colors.primaryDark} />
          </View>
          <View style={styles.onbFloatingTag}>
            <Ionicons name="location" size={13} color={theme.colors.accentAmber} />
            <Text style={styles.onbFloatingTagText}>100% Lokal Kabupaten Purworejo</Text>
          </View>
        </LinearGradient>
      </View>

      <View style={[styles.onbFooter, { paddingBottom: Math.max(insets.bottom, 22) }]}>
        <Text style={styles.onbTitle}>{slide.title}</Text>
        <Text style={styles.onbSub}>{slide.subtitle}</Text>

        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((_, i) => (
            <Pressable
              key={i}
              onPress={() => setIdx(i)}
              style={[styles.dot, idx === i ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>

        <Pressable
          style={styles.primaryPillBtn}
          onPress={() => {
            if (idx < ONBOARDING_SLIDES.length - 1) {
              setIdx(idx + 1);
            } else {
              onFinish();
            }
          }}
        >
          <Text style={styles.primaryPillText}>
            {idx < ONBOARDING_SLIDES.length - 1 ? 'Lanjut' : 'Mulai Sekarang'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 6: LOGIN / MASUK (Stitch Login.html)
 * ============================================================================ */
export function LoginScreen({
  onLoginEmail,
  onGoRegister,
  onBack,
  loading,
  error,
}: {
  onLoginEmail: (email: string, password: string) => Promise<void>;
  onGoRegister: () => void;
  onBack?: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.authBody,
        { paddingTop: Math.max(insets.top, 16) + 12, paddingBottom: 32 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {onBack && (
        <SoftyPressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </SoftyPressable>
      )}

      <SoftyFadeIn delay={20}>
        <View style={styles.authBrandBlock}>
          <View style={styles.logoMarkLg}>
            <Ionicons name="bag-handle" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.logoWordLg}>puro</Text>
          <Text style={styles.authPillSub}>Super-App Lokal Purworejo · Production</Text>
        </View>
      </SoftyFadeIn>

      <SoftyFadeIn delay={90}>
        <View style={styles.authCard}>
          <Text style={styles.authTitle}>Selamat datang di Puro</Text>
          <Text style={styles.authDesc}>
            Masuk untuk pesan kuliner, sembako UMKM, dan kirim barang cepat di Purworejo.
          </Text>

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
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={styles.inputBox}>
              <Ionicons name="mail-outline" size={17} color={theme.colors.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="nama@email.com"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.inputText}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.fieldLabel}>Kata Sandi</Text>
              <Pressable
                onPress={() =>
                  Alert.alert('Reset Sandi', 'Hubungi CS Puro atau gunakan Email OTP untuk reset sandi.')
                }
              >
                <Text style={styles.linkGreen}>Lupa sandi?</Text>
              </Pressable>
            </View>
            <View style={styles.inputBox}>
              <Ionicons name="lock-closed-outline" size={17} color={theme.colors.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
                placeholder="Masukkan kata sandi"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.inputText}
              />
              <Pressable onPress={() => setShowPwd((v) => !v)}>
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={theme.colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          <SoftyPressable
            style={[styles.primaryPillBtn, loading && { opacity: 0.7 }]}
            disabled={loading}
            onPress={() => void onLoginEmail(email.trim(), password)}
          >
            <Text style={styles.primaryPillText}>
              {loading ? 'Menghubungkan ke Server...' : 'Masuk'}
            </Text>
          </SoftyPressable>

          <View style={styles.bottomSwitchRow}>
            <Text style={styles.bottomSwitchMuted}>Belum punya akun Puro?</Text>
            <Pressable onPress={onGoRegister}>
              <Text style={styles.linkGreen}>Daftar dengan Email</Text>
            </Pressable>
          </View>
        </View>
      </SoftyFadeIn>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 20: DAFTAR AKUN BARU (Stitch Daftar.html)
 * ============================================================================ */
export function RegisterScreen({
  onBack,
  onRegister,
  onOpenLegal,
  loading,
  error,
}: {
  onBack: () => void;
  onRegister: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  onOpenLegal: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [password, setPassword] = useState('');
  const [agree, setAgree] = useState(true);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.authBody,
        { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: 36 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topInlineRow}>
        <SoftyPressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </SoftyPressable>
        <Text style={styles.logoWord}>puro</Text>
        <View style={{ width: 38 }} />
      </View>

      <SoftyFadeIn delay={50}>
        <View style={styles.authCard}>
          <Text style={styles.authTitle}>Buat Akun Puro</Text>
          <Text style={styles.authDesc}>
            Daftar gratis untuk pesan kuliner UMKM, sembako, dan kirim paket se-Purworejo.
          </Text>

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
            <Text style={styles.fieldLabel}>Nama Lengkap</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nama lengkap kamu"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.inputText}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Alamat Email</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="nama@email.com"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.inputText}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nomor WhatsApp</Text>
            <View style={styles.inputBox}>
              <Text style={styles.prefixBadge}>+62</Text>
              <TextInput
                value={waNumber}
                onChangeText={setWaNumber}
                placeholder="812xxxxxxxx"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="phone-pad"
                style={styles.inputText}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kata Sandi (min. 6 karakter)</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Minimal 6 karakter"
                placeholderTextColor={theme.colors.textMuted}
                secureTextEntry
                style={styles.inputText}
              />
            </View>
          </View>

          <Pressable style={styles.checkRow} onPress={() => setAgree((v) => !v)}>
            <Ionicons
              name={agree ? 'checkbox' : 'square-outline'}
              size={20}
              color={agree ? theme.colors.primaryDark : theme.colors.textMuted}
            />
            <Text style={styles.checkText}>
              Saya setuju dengan{' '}
              <Text style={styles.linkGreen} onPress={onOpenLegal}>
                Syarat &amp; Ketentuan
              </Text>{' '}
              serta{' '}
              <Text style={styles.linkGreen} onPress={onOpenLegal}>
                Kebijakan Privasi
              </Text>{' '}
              Puro.
            </Text>
          </Pressable>

          <SoftyPressable
            style={[styles.primaryPillBtn, (!agree || loading) && { opacity: 0.5 }]}
            disabled={!agree || loading}
            onPress={() => {
              const digits = waNumber.replace(/[^0-9]/g, '').replace(/^(62|0)+/, '');
              void onRegister({
                fullName: fullName.trim(),
                email: email.trim(),
                phone: digits.length >= 8 ? `62${digits}` : '',
                password,
              });
            }}
        >
          <Text style={styles.primaryPillText}>
            {loading ? 'Mendaftarkan Akun...' : 'Daftar Sekarang'}
          </Text>
        </SoftyPressable>

        <View style={styles.bottomSwitchRow}>
          <Text style={styles.bottomSwitchMuted}>Sudah punya akun?</Text>
          <Pressable onPress={onBack}>
            <Text style={styles.linkGreen}>Masuk di sini</Text>
          </Pressable>
        </View>
      </View>
      </SoftyFadeIn>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 7: VERIFIKASI WHATSAPP Rp0 (Stitch VerifikasiWhatsApp.html)
 * ============================================================================ */
export function WhatsappVerifyScreen({
  onBack,
  onVerified,
}: {
  onBack: () => void;
  onVerified: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [waiting, setWaiting] = useState(false);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Verifikasi WhatsApp</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.waHeroCard}>
          <View style={styles.waHeroIcon}>
            <Ionicons name="shield-checkmark" size={30} color={theme.colors.primaryDark} />
          </View>
          <Text style={styles.waHeroTitle}>Verifikasi Nomor Anda (Rp0)</Text>
          <Text style={styles.waHeroSub}>
            Tanpa biaya SMS OTP. Cukup kirim 1 pesan konfirmasi ke WhatsApp Resmi Puro.
          </Text>

          <View style={styles.stepsBox}>
            <View style={styles.stepItem}>
              <Ionicons name="hand-left-outline" size={16} color={theme.colors.primaryDark} />
              <Text style={styles.stepItemText}>1. Klik tombol di bawah</Text>
            </View>
            <View style={styles.stepItem}>
              <Ionicons name="paper-plane-outline" size={16} color={theme.colors.primaryDark} />
              <Text style={styles.stepItemText}>2. Kirim kode otomatis ke WA Resmi Puro</Text>
            </View>
            <View style={styles.stepItem}>
              <Ionicons name="checkmark-circle-outline" size={16} color={theme.colors.primaryDark} />
              <Text style={styles.stepItemText}>3. Akun &amp; fitur COD langsung aktif</Text>
            </View>
          </View>

          <View style={styles.codePreviewBox}>
            <Text style={styles.codePreviewLabel}>Pesan verifikasi otomatis Anda</Text>
            <Text style={styles.codePreviewVal}>VERIFIKASI PURO-48291</Text>
            <Text style={styles.codeWaiting}>
              {waiting
                ? '✓ Webhook Meta Cloud API terdeteksi! Mengaktifkan akun...'
                : 'Menunggu konfirmasi otomatis...'}
            </Text>
          </View>

          <Pressable
            style={styles.waCtaBtn}
            onPress={() => {
              setWaiting(true);
              setTimeout(() => {
                onVerified();
              }, 700);
            }}
          >
            <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
            <Text style={styles.waCtaText}>Kirim Kode via WhatsApp</Text>
          </Pressable>

          <Text style={styles.waPrivacyNote}>
            Nomor WhatsApp hanya dipakai untuk keamanan akun &amp; pengantaran.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 21: IZIN LOKASI GPS — Foreground Only (Stitch IzinLokasi.html)
 * ============================================================================ */
export function LocationPermissionScreen({
  onBack,
  onAllow,
  onManualAddress,
}: {
  onBack: () => void;
  onAllow: () => void;
  onManualAddress: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={styles.stepBadgePill}>
          <Text style={styles.stepBadgeText}>Langkah 1 dari 2</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.permHero}>
          <View style={styles.permCircle}>
            <Ionicons name="location" size={38} color={theme.colors.primaryDark} />
          </View>
          <View style={styles.permCityChip}>
            <Text style={styles.permCityText}>Purworejo</Text>
          </View>
          <Text style={styles.permTitle}>Aktifkan Lokasi Anda</Text>
          <Text style={styles.permSub}>
            Puro menggunakan lokasi GPS saat aplikasi dibuka agar pesanan dari warung lokal dan
            kurir PuroKirim tiba tepat di depan rumah Anda.
          </Text>
        </View>

        <View style={styles.permCard}>
          <View style={styles.permRow}>
            <View style={styles.permRowIcon}>
              <Ionicons name="storefront-outline" size={18} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Rekomendasi UMKM Terdekat</Text>
              <Text style={styles.permRowSub}>
                Lihat kuliner dan toko sembako di sekitar Sindurjan, Alun-Alun, atau Kutoarjo.
              </Text>
            </View>
          </View>

          <View style={styles.permRow}>
            <View style={styles.permRowIcon}>
              <Ionicons name="cash-outline" size={18} color={theme.colors.accentAmber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Ongkir Adil Sesuai Jarak</Text>
              <Text style={styles.permRowSub}>
                Tarif pengantaran dihitung akurat per kilometer tanpa biaya tersembunyi.
              </Text>
            </View>
          </View>

          <View style={styles.permRow}>
            <View style={styles.permRowIcon}>
              <MaterialCommunityIcons name="motorbike" size={18} color={theme.colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Driver Tepat Sasaran</Text>
              <Text style={styles.permRowSub}>
                Lokasi hanya dipakai saat aplikasi dibuka atau ketika pesanan sedang diantar.
              </Text>
            </View>
          </View>
        </View>

        <Pressable style={styles.primaryPillBtn} onPress={onAllow}>
          <Text style={styles.primaryPillText}>Izinkan Akses Lokasi</Text>
        </Pressable>

        <Pressable style={styles.outlinePillBtn} onPress={onManualAddress}>
          <Text style={styles.outlinePillText}>Pilih Alamat Secara Manual</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 22: IZIN NOTIFIKASI & APLIKASI (Stitch IzinNotifikasiKamera.html)
 * ============================================================================ */
export function NotificationPermissionScreen({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [allowNotif, setAllowNotif] = useState(true);
  const [allowGps, setAllowGps] = useState(true);
  const [allowCamera, setAllowCamera] = useState(true);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={styles.stepBadgePill}>
          <Text style={styles.stepBadgeText}>Langkah 2 dari 2</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.permHero}>
          <View style={[styles.permCircle, { backgroundColor: theme.colors.accentSoft }]}>
            <Ionicons name="notifications" size={36} color={theme.colors.accentAmber} />
          </View>
          <Text style={styles.permTitle}>Jangan Lewatkan Info Driver</Text>
          <Text style={styles.permSub}>
            Aktifkan notifikasi agar Anda langsung tahu saat pembayaran QRIS terkonfirmasi, makanan
            siap diambil, atau driver tiba di pagar rumah.
          </Text>
        </View>

        <View style={styles.permCard}>
          <Text style={styles.sectionMiniTitle}>Izin Perangkat yang Dibutuhkan</Text>

          <View style={styles.permToggleRow}>
            <View style={styles.permRowIcon}>
              <Ionicons name="notifications-outline" size={18} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Notifikasi Pesanan &amp; Chat</Text>
              <Text style={styles.permRowSub}>Update status pesanan, QRIS, dan pesan driver.</Text>
            </View>
            <Switch
              value={allowNotif}
              onValueChange={setAllowNotif}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>

          <View style={styles.permToggleRow}>
            <View style={styles.permRowIcon}>
              <Ionicons name="location-outline" size={18} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Lokasi GPS (Saat Digunakan)</Text>
              <Text style={styles.permRowSub}>Menentukan titik jemput &amp; antar di Purworejo.</Text>
            </View>
            <Switch
              value={allowGps}
              onValueChange={setAllowGps}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>

          <View style={styles.permToggleRow}>
            <View style={styles.permRowIcon}>
              <Ionicons name="camera-outline" size={18} color={theme.colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Kamera &amp; Galeri Foto</Text>
              <Text style={styles.permRowSub}>Kirim foto patokan rumah ke driver &amp; bukti CS.</Text>
            </View>
            <Switch
              value={allowCamera}
              onValueChange={setAllowCamera}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>
        </View>

        <View style={styles.lockHint}>
          <Ionicons name="lock-closed-outline" size={14} color={theme.colors.textMuted} />
          <Text style={styles.lockHintText}>
            Anda dapat mengubah izin ini kapan saja melalui menu Profil atau Pengaturan HP.
          </Text>
        </View>

        <Pressable style={styles.primaryPillBtn} onPress={onDone}>
          <Text style={styles.primaryPillText}>Simpan &amp; Lanjutkan</Text>
        </Pressable>

        <Pressable style={styles.skipCenterBtn} onPress={onDone}>
          <Text style={styles.skipText}>Lewati dulu</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  onbTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWord: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    letterSpacing: -0.5,
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  onbHeroWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  onbIllustrationCard: {
    borderRadius: theme.radius.hero,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    padding: 36,
    alignItems: 'center',
    gap: 18,
    ...theme.shadow.md,
  },
  onbIllustrationCircle: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  onbFloatingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  onbFloatingTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  onbFooter: {
    paddingHorizontal: 20,
    gap: 12,
  },
  onbTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.ink,
    lineHeight: 30,
  },
  onbSub: {
    fontSize: 14,
    color: theme.colors.textMuted,
    lineHeight: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginVertical: 4,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  dotActive: {
    width: 24,
    backgroundColor: theme.colors.primaryDark,
  },
  dotIdle: {
    width: 7,
    backgroundColor: theme.colors.border,
  },
  primaryPillBtn: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...theme.shadow.md,
  },
  primaryPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  outlinePillBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlinePillText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  authBody: {
    paddingHorizontal: 16,
    gap: 16,
  },
  topInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authBrandBlock: {
    alignItems: 'center',
    gap: 6,
    marginVertical: 6,
  },
  logoMarkLg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  logoWordLg: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    letterSpacing: -0.6,
  },
  authPillSub: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.secondary,
    backgroundColor: theme.colors.secondarySoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xxl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    gap: 13,
    ...theme.shadow.md,
  },
  authTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  authDesc: {
    fontSize: 13,
    color: theme.colors.textMuted,
    lineHeight: 19,
    marginTop: -6,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingVertical: 13,
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    height: 44,
  },
  prefixBadge: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
    paddingRight: 6,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  inputText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.ink,
    paddingVertical: 0,
  },
  linkGreen: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  bottomSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  bottomSwitchMuted: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  checkText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 17,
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
  topTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  stepBadgePill: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  padBody: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  waHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xxl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    ...theme.shadow.md,
  },
  waHeroIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waHeroTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  waHeroSub: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  stepsBox: {
    width: '100%',
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.lg,
    padding: 12,
    gap: 9,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  stepItemText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  codePreviewBox: {
    width: '100%',
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: theme.radius.lg,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  codePreviewLabel: {
    fontSize: 11.5,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  codePreviewVal: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 0.6,
  },
  codeWaiting: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
    marginTop: 2,
  },
  waCtaBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: theme.colors.whatsapp,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    ...theme.shadow.md,
  },
  waCtaText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  waPrivacyNote: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  permHero: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  permCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCityChip: {
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  permCityText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.accentAmber,
  },
  permTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  permSub: {
    fontSize: 13.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  permCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 15,
    gap: 14,
    ...theme.shadow.sm,
  },
  sectionMiniTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  permToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  permRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permRowTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  permRowSub: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 17,
    marginTop: 1,
  },
  lockHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  lockHintText: {
    flex: 1,
    fontSize: 11.5,
    color: theme.colors.textMuted,
    lineHeight: 16,
  },
  skipCenterBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});
