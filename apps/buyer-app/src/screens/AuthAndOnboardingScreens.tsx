import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import Svg, { Path } from 'react-native-svg';
import { SoftyFadeIn, SoftyPressable } from '../components/SoftyMotion';
import { theme } from '../theme';
import {
  requestCameraPermission,
  requestForegroundLocationPermission,
  requestNotificationPermission,
} from '../utils/requestAppPermissions';

const ONBOARDING_ILLUSTRATION = require('../../assets/onboarding-purworejo.jpg');

function GoogleLogoSvg({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </Svg>
  );
}

/* ============================================================================
 * SCREEN 5: ONBOARDING SLIDE (Stitch Onboarding.html)
 * ============================================================================ */
const ONBOARDING_SLIDES = [
  {
    title: 'Belanja Lokal Purworejo, Harga Tetap Ramah',
    subtitle:
      'Komisi UMKM cuma 5%, ongkir adil untuk driver lokal, bisa Antar atau Ambil Sendiri.',
    badge: '100% Lokal Kabupaten Purworejo',
  },
  {
    title: 'PuroFood, PuroMart & PuroKirim Dalam 1 App',
    subtitle:
      'Pesan kuliner warung, sembako pasar, sampai kirim paket instan se-Purworejo maks 12 km.',
    badge: 'Wave 1 Aktif · Purworejo & Kutoarjo',
  },
  {
    title: 'Bayar QRIS Instan & Bisa Ambil Sendiri',
    subtitle:
      'Dukung UMKM tetangga dengan transaksi QRIS transparan atau Self-Pickup tanpa ongkir.',
    badge: 'Komisi UMKM 5% · Driver 90% Ongkir',
  },
] as const;

export function OnboardingScreen({
  onFinish,
  onSkip,
}: {
  onFinish: () => void;
  onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [idx, setIdx] = useState(0);
  const slide = ONBOARDING_SLIDES[idx] ?? ONBOARDING_SLIDES[0];

  return (
    <View style={[styles.canvasRoot, { paddingTop: Math.max(insets.top, 14) + 6 }]}>
      {/* Top Row: Puro Wordmark & Skip */}
      <View style={styles.onbTopRow}>
        <View style={styles.brandInlineRow}>
          <View style={styles.logoMarkSm}>
            <Ionicons name="bag-handle" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.logoWordSm}>puro</Text>
        </View>
        <Pressable onPress={onSkip} hitSlop={10}>
          <Text style={styles.skipText}>Lewati</Text>
        </Pressable>
      </View>

      {/* Center Hero Illustration & Copy */}
      <View style={styles.onbCenterWrap}>
        <SoftyFadeIn delay={30} style={styles.onbHeroFrame}>
          <View style={styles.onbImageClip}>
            <Image source={ONBOARDING_ILLUSTRATION} style={styles.onbImage} resizeMode="cover" />
          </View>
          <View style={styles.onbSlideBadge}>
            <Ionicons name="location" size={13} color={theme.colors.accentAmber} />
            <Text style={styles.onbSlideBadgeText}>{slide.badge}</Text>
          </View>
        </SoftyFadeIn>

        <View style={styles.onbCopyBlock}>
          <Text style={styles.onbTitle}>{slide.title}</Text>
          <Text style={styles.onbSub}>{slide.subtitle}</Text>
        </View>
      </View>

      {/* Bottom Progress Dots & Emerald Pill CTA */}
      <View style={[styles.onbFooter, { paddingBottom: Math.max(insets.bottom, 20) + 6 }]}>
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((s, i) => (
            <Pressable
              key={s.title}
              onPress={() => setIdx(i)}
              style={[styles.dot, idx === i ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>

        <SoftyPressable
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
        </SoftyPressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 6: LOGIN / MASUK (Stitch Login.html — Full White Surface)
 * ============================================================================ */
export function LoginScreen({
  onLoginEmail,
  onLoginGoogle,
  onGoRegister,
  onBack,
  loading,
  error,
}: {
  onLoginEmail: (email: string, password: string) => Promise<void>;
  onLoginGoogle?: () => Promise<void>;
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
    <KeyboardAvoidingView
      style={styles.whiteRoot}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.whiteRoot}
        contentContainerStyle={[
          styles.loginContainer,
          {
            paddingTop: Math.max(insets.top, 16) + 14,
            paddingBottom: Math.max(insets.bottom, 20) + 12,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {onBack ? (
          <View style={{ alignItems: 'flex-start', marginBottom: 4 }}>
            <SoftyPressable style={styles.backCircle} onPress={onBack}>
              <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
            </SoftyPressable>
          </View>
        ) : null}

        {/* Top Puro Logo Mark (Stitch Login.html) */}
        <View style={styles.loginHeader}>
          <View style={styles.brandInlineRow}>
            <View style={styles.logoMarkLg}>
              <Ionicons name="bag-handle" size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.logoWordLg}>puro</Text>
          </View>
          <Text style={styles.loginBrandSub}>Super-App Lokal Purworejo</Text>
        </View>

        {/* Main Auth Content */}
        <View style={styles.loginMain}>
          <View style={styles.loginTitleBlock}>
            <Text style={styles.loginTitle}>Selamat datang di Puro</Text>
            <Text style={styles.loginDesc}>
              Masuk untuk pesan kuliner, sembako UMKM, dan kirim barang cepat di Purworejo.
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          {/* Primary Google 1-Klik Pill Button */}
          <SoftyPressable
            style={[styles.primaryPillBtn, loading && { opacity: 0.7 }]}
            disabled={loading}
            onPress={() => {
              if (onLoginGoogle) {
                void onLoginGoogle();
              } else {
                Alert.alert(
                  'Masuk dengan Google',
                  'Konfigurasi Google Sign-In sedang disiapkan. Gunakan login email di bawah untuk masuk sekarang.',
                );
              }
            }}
          >
            <View style={styles.googleIconCircle}>
              <GoogleLogoSvg size={15} />
            </View>
            <Text style={styles.primaryPillText}>Masuk dengan Google</Text>
          </SoftyPressable>

          {/* Divider: atau */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>atau</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Secondary Clean Email & Password Form */}
          <View style={styles.formStack}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email</Text>
              <View style={styles.inputBox}>
                <Ionicons name="mail-outline" size={18} color={theme.colors.textMuted} />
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
                    Alert.alert(
                      'Reset Kata Sandi',
                      'Hubungi CS Puro melalui Pusat Bantuan untuk bantuan reset sandi akun Anda.',
                    )
                  }
                >
                  <Text style={styles.linkGreenSm}>Lupa sandi?</Text>
                </Pressable>
              </View>
              <View style={styles.inputBox}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.colors.textMuted} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPwd}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.inputText}
                />
                <Pressable onPress={() => setShowPwd((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={theme.colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <SoftyPressable
              style={[styles.secondaryPillBtn, loading && { opacity: 0.7 }]}
              disabled={loading}
              onPress={() => void onLoginEmail(email.trim(), password)}
            >
              {loading ? (
                <ActivityIndicator size="small" color={theme.colors.primaryDark} />
              ) : null}
              <Text style={styles.secondaryPillText}>
                {loading ? 'Menghubungkan...' : 'Masuk'}
              </Text>
            </SoftyPressable>
          </View>
        </View>

        {/* Footer Link: Daftar dengan Email */}
        <View style={styles.bottomSwitchRow}>
          <Text style={styles.bottomSwitchMuted}>Belum punya akun Puro?</Text>
          <Pressable onPress={onGoRegister}>
            <Text style={styles.linkGreen}>Daftar dengan Email</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* ============================================================================
 * SCREEN 20: DAFTAR AKUN BARU (Stitch Daftar.html — Full White Surface)
 * ============================================================================ */
export function RegisterScreen({
  onBack,
  onRegister,
  onRegisterGoogle,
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
  onRegisterGoogle?: () => Promise<void>;
  onOpenLegal: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [agree, setAgree] = useState(true);

  return (
    <KeyboardAvoidingView
      style={styles.whiteRoot}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.whiteRoot}
        contentContainerStyle={[
          styles.registerContainer,
          {
            paddingTop: Math.max(insets.top, 14) + 8,
            paddingBottom: Math.max(insets.bottom, 22) + 12,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Back & Wordmark */}
        <View style={styles.topInlineRow}>
          <SoftyPressable style={styles.backCircle} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </SoftyPressable>
          <Text style={styles.logoWordSm}>puro</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Left-aligned Heading (Stitch Daftar.html) */}
        <View style={styles.regHeadingBlock}>
          <Text style={styles.regTitle}>Buat Akun Puro</Text>
          <Text style={styles.regDesc}>
            Daftar gratis untuk pesan kuliner UMKM, sembako, dan kirim paket se-Purworejo.
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        {/* 1-Click Google White Bordered Pill */}
        <SoftyPressable
          style={styles.googleWhiteBtn}
          disabled={loading}
          onPress={() => {
            if (onRegisterGoogle) {
              void onRegisterGoogle();
            } else {
              Alert.alert(
                'Daftar dengan Google',
                'Konfigurasi Google Sign-In sedang disiapkan. Isi formulir email di bawah untuk mendaftar sekarang.',
              );
            }
          }}
        >
          <GoogleLogoSvg size={18} />
          <Text style={styles.googleWhiteBtnText}>Daftar Cepat dengan Google</Text>
        </SoftyPressable>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>atau daftar dengan email</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Registration Form */}
        <View style={styles.formStack}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nama Lengkap</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Contoh: Fito Pratama"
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
            <View style={styles.waInputWrap}>
              <View style={styles.waPrefixBox}>
                <Text style={styles.waPrefixText}>+62</Text>
              </View>
              <TextInput
                value={waNumber}
                onChangeText={setWaNumber}
                placeholder="812-3456-7890"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="phone-pad"
                style={styles.waInputText}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kata Sandi</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Minimal 6 karakter"
                placeholderTextColor={theme.colors.textMuted}
                secureTextEntry={!showPwd}
                style={styles.inputText}
              />
              <Pressable onPress={() => setShowPwd((v) => !v)} hitSlop={8}>
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={theme.colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          {/* Terms Agreement */}
          <Pressable style={styles.checkRow} onPress={() => setAgree((v) => !v)}>
            <Ionicons
              name={agree ? 'checkbox' : 'square-outline'}
              size={20}
              color={agree ? theme.colors.primaryDark : theme.colors.textMuted}
            />
            <Text style={styles.checkText}>
              Saya setuju dengan{' '}
              <Text style={styles.linkGreenInline} onPress={onOpenLegal}>
                Syarat &amp; Ketentuan
              </Text>{' '}
              serta{' '}
              <Text style={styles.linkGreenInline} onPress={onOpenLegal}>
                Kebijakan Privasi
              </Text>{' '}
              Puro.
            </Text>
          </Pressable>

          {/* Primary CTA */}
          <SoftyPressable
            style={[styles.primaryPillBtn, (!agree || loading) && { opacity: 0.55 }]}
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
            {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
            <Text style={styles.primaryPillText}>
              {loading ? 'Mendaftarkan Akun...' : 'Daftar Sekarang'}
            </Text>
          </SoftyPressable>
        </View>

        {/* Bottom Login Link */}
        <View style={[styles.bottomSwitchRow, { marginTop: 22 }]}>
          <Text style={styles.bottomSwitchMuted}>Sudah punya akun?</Text>
          <Pressable onPress={onBack}>
            <Text style={styles.linkGreen}>Masuk di sini</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
    <View style={styles.canvasRoot}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Verifikasi WhatsApp</Text>
        <View style={{ width: 40 }} />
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
  const [requesting, setRequesting] = useState(false);

  const handleRequestGps = async () => {
    setRequesting(true);
    try {
      await requestForegroundLocationPermission();
      onAllow();
    } finally {
      setRequesting(false);
    }
  };

  return (
    <View style={styles.whiteRoot}>
      <View
        style={[
          styles.permWhiteTopBar,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}
      >
        <Pressable style={styles.backCircle} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={styles.stepBadgePill}>
          <Text style={styles.stepBadgeText}>Langkah 1 dari 2</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.permLokasiBody,
          { paddingBottom: Math.max(insets.bottom, 22) + 10 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.permCenterBlock}>
          {/* Visual Badge / Map Pin Graphic (Stitch IzinLokasi.html) */}
          <View style={styles.permOuterRing}>
            <View style={styles.permInnerCircle}>
              <Ionicons name="location" size={46} color={theme.colors.primaryDark} />
            </View>
            <View style={styles.permFloatingGoldChip}>
              <Text style={styles.permFloatingGoldText}>Purworejo</Text>
            </View>
          </View>

          <View style={styles.permCopyBlock}>
            <Text style={styles.permTitle}>Aktifkan Lokasi Anda</Text>
            <Text style={styles.permSub}>
              Puro menggunakan lokasi GPS saat aplikasi dibuka agar pesanan dari warung lokal dan
              kurir PuroKirim tiba tepat di depan rumah Anda.
            </Text>
          </View>

          {/* 3 Clear Benefits Card */}
          <View style={styles.permBenefitsCard}>
            <View style={styles.permRow}>
              <View style={styles.permBenefitIcon}>
                <Ionicons name="storefront" size={16} color={theme.colors.primaryDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.permRowTitle}>Rekomendasi UMKM Terdekat</Text>
                <Text style={styles.permRowSub}>
                  Lihat kuliner dan toko sembako di sekitar Purworejo Kota, Bayan, Banyuurip, atau
                  Kutoarjo.
                </Text>
              </View>
            </View>

            <View style={styles.permRow}>
              <View style={styles.permBenefitIcon}>
                <Ionicons name="cash" size={16} color={theme.colors.accentAmber} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.permRowTitle}>Ongkir Adil Sesuai Jarak</Text>
                <Text style={styles.permRowSub}>
                  Tarif pengantaran dihitung akurat per kilometer tanpa biaya tersembunyi.
                </Text>
              </View>
            </View>

            <View style={styles.permRow}>
              <View style={styles.permBenefitIcon}>
                <MaterialCommunityIcons name="motorbike" size={16} color={theme.colors.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.permRowTitle}>Driver Tepat Sasaran</Text>
                <Text style={styles.permRowSub}>
                  Lokasi hanya dipakai saat aplikasi dibuka (tanpa pelacakan latar belakang).
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.permActionsStack}>
          <SoftyPressable
            style={[styles.primaryPillBtn, requesting && { opacity: 0.7 }]}
            disabled={requesting}
            onPress={() => void handleRequestGps()}
          >
            {requesting ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
            <Text style={styles.primaryPillText}>
              {requesting ? 'Meminta Izin GPS...' : 'Izinkan Akses Lokasi'}
            </Text>
          </SoftyPressable>

          <SoftyPressable style={styles.outlinePillBtn} onPress={onManualAddress}>
            <Text style={styles.outlinePillText}>Pilih Alamat Secara Manual</Text>
          </SoftyPressable>
        </View>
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
  const [saving, setSaving] = useState(false);

  const handleSaveAndRequest = async () => {
    setSaving(true);
    try {
      if (allowNotif) {
        await requestNotificationPermission();
      }
      if (allowGps) {
        await requestForegroundLocationPermission();
      }
      if (allowCamera) {
        await requestCameraPermission();
      }
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.canvasRoot}>
      {/* Sticky Pure White Header (Stitch IzinNotifikasiKamera.html) */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.topBarLeftGroup}>
          <Pressable style={styles.backCircle} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </Pressable>
          <Text style={styles.topTitle}>Izin Aplikasi</Text>
        </View>
        <View style={styles.stepBadgePill}>
          <Text style={styles.stepBadgeText}>Langkah 2 dari 2</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.padBody,
          { paddingBottom: Math.max(insets.bottom, 22) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Highlight Card: Notifikasi */}
        <View style={styles.notifHighlightCard}>
          <View style={styles.notifHighlightIcon}>
            <Ionicons name="notifications" size={32} color={theme.colors.accentAmber} />
          </View>
          <Text style={styles.notifHighlightTitle}>Jangan Lewatkan Info Driver</Text>
          <Text style={styles.notifHighlightSub}>
            Aktifkan notifikasi agar Anda langsung tahu saat pembayaran QRIS terkonfirmasi, makanan
            siap diambil, atau driver tiba di pagar rumah.
          </Text>
        </View>

        {/* 3 Separate Permission Toggle Cards (Stitch IzinNotifikasiKamera.html) */}
        <View style={styles.permCardList}>
          <Text style={styles.sectionMiniTitle}>Izin Perangkat yang Dibutuhkan</Text>

          <View style={styles.permSingleCard}>
            <View style={[styles.permTileIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="notifications-outline" size={20} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Notifikasi Pesanan &amp; Chat</Text>
              <Text style={styles.permRowSub}>Update status pesanan, QRIS, dan pesan driver.</Text>
            </View>
            <Switch
              value={allowNotif}
              onValueChange={setAllowNotif}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.permSingleCard}>
            <View style={[styles.permTileIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="location-outline" size={20} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Lokasi GPS (Saat Digunakan)</Text>
              <Text style={styles.permRowSub}>Menentukan titik jemput &amp; antar di Purworejo.</Text>
            </View>
            <Switch
              value={allowGps}
              onValueChange={setAllowGps}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.permSingleCard}>
            <View style={[styles.permTileIcon, { backgroundColor: theme.colors.secondarySoft }]}>
              <Ionicons name="camera-outline" size={20} color={theme.colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.permRowTitle}>Kamera &amp; Galeri Foto</Text>
              <Text style={styles.permRowSub}>Kirim foto patokan rumah ke driver &amp; bukti CS.</Text>
            </View>
            <Switch
              value={allowCamera}
              onValueChange={setAllowCamera}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.lockHint}>
          <Ionicons name="lock-closed-outline" size={14} color={theme.colors.textMuted} />
          <Text style={styles.lockHintText}>
            Anda dapat mengubah izin ini kapan saja melalui Pengaturan HP.
          </Text>
        </View>

        <SoftyPressable
          style={[styles.primaryPillBtn, saving && { opacity: 0.7 }]}
          disabled={saving}
          onPress={() => void handleSaveAndRequest()}
        >
          {saving ? <ActivityIndicator size="small" color="#FFFFFF" /> : null}
          <Text style={styles.primaryPillText}>
            {saving ? 'Menyimpan Izin...' : 'Simpan & Lanjutkan'}
          </Text>
        </SoftyPressable>

        <Pressable style={styles.skipCenterBtn} onPress={onDone}>
          <Text style={styles.skipText}>Lewati dulu</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  canvasRoot: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  whiteRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  brandInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMarkSm: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  logoWordSm: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    letterSpacing: -0.6,
  },
  logoMarkLg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  logoWordLg: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    letterSpacing: -0.9,
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },

  /* Screen 5: Onboarding */
  onbTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  onbCenterWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 24,
  },
  onbHeroFrame: {
    width: '100%',
    backgroundColor: '#E9F7EF',
    borderWidth: 1,
    borderColor: '#D1FADF',
    borderRadius: 24,
    padding: 14,
    gap: 12,
    alignItems: 'center',
    ...theme.shadow.sm,
  },
  onbImageClip: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  onbImage: {
    width: '100%',
    height: '100%',
  },
  onbSlideBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  onbSlideBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  onbCopyBlock: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
  },
  onbTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.ink,
    textAlign: 'center',
    lineHeight: 30,
  },
  onbSub: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  onbFooter: {
    paddingHorizontal: 20,
    gap: 18,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 28,
    backgroundColor: theme.colors.primaryDark,
  },
  dotIdle: {
    width: 8,
    backgroundColor: theme.colors.border,
  },

  /* Screen 6: Login (Full White Surface) */
  loginContainer: {
    flexGrow: 1,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
    gap: 24,
  },
  loginHeader: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
  },
  loginBrandSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  loginMain: {
    gap: 18,
    justifyContent: 'center',
  },
  loginTitleBlock: {
    alignItems: 'center',
    gap: 6,
  },
  loginTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  loginDesc: {
    fontSize: 13.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  googleIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  formStack: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 13,
    minHeight: 48,
  },
  inputText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.ink,
    paddingVertical: 11,
  },
  primaryPillBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    paddingHorizontal: 20,
    ...theme.shadow.sm,
  },
  primaryPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  secondaryPillBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingVertical: 13.5,
    paddingHorizontal: 20,
    marginTop: 2,
  },
  secondaryPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  errorBanner: {
    backgroundColor: '#FFF1F2',
    borderColor: '#E11D48',
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  errorBannerText: {
    color: '#9F1239',
    fontSize: 12.5,
    fontWeight: '700',
  },
  bottomSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
  },
  bottomSwitchMuted: {
    fontSize: 13.5,
    color: theme.colors.textMuted,
  },
  linkGreen: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  linkGreenSm: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  linkGreenInline: {
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },

  /* Screen 20: Register (Full White Surface) */
  registerContainer: {
    flexGrow: 1,
    paddingHorizontal: 22,
    gap: 16,
  },
  topInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regHeadingBlock: {
    gap: 5,
  },
  regTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  regDesc: {
    fontSize: 13.5,
    color: theme.colors.textMuted,
    lineHeight: 20,
  },
  googleWhiteBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 13,
    ...theme.shadow.sm,
  },
  googleWhiteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  waInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    minHeight: 48,
  },
  waPrefixBox: {
    backgroundColor: theme.colors.primarySoft,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    justifyContent: 'center',
  },
  waPrefixText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  waInputText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingTop: 2,
  },
  checkText: {
    flex: 1,
    fontSize: 12.5,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },

  /* Screen 7: WhatsApp Verify */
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
  topBarLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  padBody: {
    padding: 16,
    gap: 16,
  },
  waHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    gap: 14,
    alignItems: 'center',
    ...theme.shadow.sm,
  },
  waHeroIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waHeroTitle: {
    fontSize: 18,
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
    borderRadius: 14,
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
    color: theme.colors.ink,
  },
  codePreviewBox: {
    width: '100%',
    backgroundColor: theme.colors.primarySoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#C9ECD8',
    padding: 14,
    alignItems: 'center',
    gap: 5,
  },
  codePreviewLabel: {
    fontSize: 11,
    color: theme.colors.primaryDark,
    fontWeight: '700',
  },
  codePreviewVal: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.primaryDeep,
    letterSpacing: 0.8,
  },
  codeWaiting: {
    fontSize: 11.5,
    color: theme.colors.primaryDark,
    fontWeight: '600',
    textAlign: 'center',
  },
  waCtaBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.whatsapp,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
  },
  waCtaText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  waPrivacyNote: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },

  /* Screen 21: Location Permission (Stitch IzinLokasi.html) */
  permWhiteTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  stepBadgePill: {
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  permLokasiBody: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    justifyContent: 'space-between',
    gap: 24,
  },
  permCenterBlock: {
    alignItems: 'center',
    gap: 20,
    marginTop: 8,
  },
  permOuterRing: {
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  permInnerCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  permFloatingGoldChip: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.full,
    paddingHorizontal: 11,
    paddingVertical: 4,
    ...theme.shadow.sm,
  },
  permFloatingGoldText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  permCopyBlock: {
    alignItems: 'center',
    gap: 8,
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
    lineHeight: 20,
  },
  permBenefitsCard: {
    width: '100%',
    backgroundColor: theme.colors.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 15,
    gap: 14,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  permBenefitIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.primarySoft,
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
    marginTop: 2,
  },
  permActionsStack: {
    gap: 10,
  },
  outlinePillBtn: {
    width: '100%',
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
    paddingVertical: 13.5,
    alignItems: 'center',
  },
  outlinePillText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },

  /* Screen 22: Notification & App Permissions (Stitch IzinNotifikasiKamera.html) */
  notifHighlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    alignItems: 'center',
    gap: 10,
    ...theme.shadow.sm,
  },
  notifHighlightIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifHighlightTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.ink,
    textAlign: 'center',
  },
  notifHighlightSub: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  permCardList: {
    gap: 10,
  },
  sectionMiniTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.textMuted,
  },
  permSingleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...theme.shadow.sm,
  },
  permTileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  lockHintText: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
  },
  skipCenterBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});
