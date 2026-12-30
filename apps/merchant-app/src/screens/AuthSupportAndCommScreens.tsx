import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import {
  INITIAL_BUYER_CHAT,
  type MerchantChatMessage,
  type MerchantNotification,
} from '../data/merchantData';
import { formatRp, merchantTheme as t } from '../theme';

/* ============================================================================
 * SCREEN 10: LOGIN / MASUK MITRA (Stitch LoginMitra.html)
 * ============================================================================ */
export function LoginMitraScreen({
  onLoginSuccess,
  onOpenRegister,
  onOpenSupport,
}: {
  onLoginSuccess: () => void;
  onOpenRegister: () => void;
  onOpenSupport: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'WA' | 'PIN'>('WA');
  const [phone, setPhone] = useState('812-3456-7890');
  const [otpOrPin, setOtpOrPin] = useState('482910');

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
              <Text style={styles.brandSub}>UMKM Purworejo</Text>
            </View>
          </View>
          <Pressable style={styles.helpGhostPill} onPress={onOpenSupport}>
            <Ionicons name="help-circle-outline" size={16} color="#FFFFFF" />
            <Text style={styles.helpGhostText}>Bantuan</Text>
          </Pressable>
        </View>

        <Text style={styles.loginHeadline}>Kelola Warung Lebih Mudah</Text>
        <Text style={styles.loginSub}>
          Terima pesanan PuroFood &amp; PuroMart serta pantau omzet harian dari satu aplikasi.
        </Text>
      </LinearGradient>

      <View style={styles.padBody}>
        <View style={styles.card}>
          {/* 1-Click Google Auth per AGENTS.md */}
          <Pressable style={styles.googleBtn} onPress={onLoginSuccess}>
            <Ionicons name="logo-google" size={18} color={t.colors.ink} />
            <Text style={styles.googleBtnText}>Masuk Cepat dengan Google</Text>
          </Pressable>

          <View style={styles.segTabs}>
            <Pressable
              style={[styles.segBtn, mode === 'WA' && styles.segBtnActive]}
              onPress={() => setMode('WA')}
            >
              <Text style={[styles.segText, mode === 'WA' && styles.segTextActive]}>
                Reverse WA Rp0
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segBtn, mode === 'PIN' && styles.segBtnActive]}
              onPress={() => setMode('PIN')}
            >
              <Text style={[styles.segText, mode === 'PIN' && styles.segTextActive]}>
                PIN Kasir
              </Text>
            </Pressable>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nomor WhatsApp Pemilik</Text>
            <View style={styles.phoneRow}>
              <Text style={styles.prefix}>+62</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                style={styles.inputFlex}
              />
              {mode === 'WA' && (
                <Pressable
                  style={styles.sendCodeChip}
                  onPress={() =>
                    Alert.alert(
                      'Verifikasi WA Rp0',
                      'Membuka WhatsApp Resmi Puro dengan kode verifikasi otomatis (Rp0 biaya OTP).',
                    )
                  }
                >
                  <Text style={styles.sendCodeText}>Kirim WA</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              {mode === 'WA' ? 'Kode Verifikasi WhatsApp' : '6 Digit PIN Kasir Warung'}
            </Text>
            <TextInput
              value={otpOrPin}
              onChangeText={setOtpOrPin}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.fieldInput}
            />
          </View>

          <Pressable style={styles.purpleFullBtn} onPress={onLoginSuccess}>
            <Text style={styles.btnWhiteText}>Verifikasi &amp; Masuk →</Text>
          </Pressable>

          <View style={styles.registerPrompt}>
            <Text style={styles.mutedSmall}>Belum jadi Mitra Puro?</Text>
            <Pressable onPress={onOpenRegister}>
              <Text style={styles.purpleLink}>Daftar Warung</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 5: PENDAFTARAN UMKM 3 LANGKAH (Stitch PendaftaranUMKM.html)
 * ============================================================================ */
export function RegisterUmkmScreen({
  onBack,
  onSubmitted,
}: {
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [storeName, setStoreName] = useState('Warung Bu Siti');
  const [serviceCat, setServiceCat] = useState<'FOOD' | 'MART'>('FOOD');
  const [address, setAddress] = useState(
    'Jl. Brigjen Katamso No. 21, Kec. Purworejo, Kab. Purworejo',
  );
  const [bankName, setBankName] = useState('BRI');
  const [bankAcc, setBankAcc] = useState('3049-01-0218-53-4');
  const [bankOwner, setBankOwner] = useState('Siti Aminah');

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
              <TextInput value={storeName} onChangeText={setStoreName} style={styles.fieldInput} />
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
              <View style={styles.zoneOkPill}>
                <Ionicons name="checkmark-circle" size={12} color={t.colors.emeraldDark} />
                <Text style={styles.zoneOkText}>Masuk Jangkauan Wave 1</Text>
              </View>
            </View>

            <View style={styles.mapFrame}>
              <Svg width="100%" height={124} viewBox="0 0 360 124">
                <Rect x="0" y="0" width="360" height="124" fill="#EAF4EE" />
                <Line x1="0" y1="62" x2="360" y2="62" stroke="#FFFFFF" strokeWidth="9" />
                <Line x1="180" y1="0" x2="180" y2="124" stroke="#FFFFFF" strokeWidth="9" />
                <Circle cx="180" cy="62" r="16" fill={t.colors.purple} opacity="0.2" />
                <Circle cx="180" cy="62" r="8" fill={t.colors.purple} stroke="#FFFFFF" strokeWidth="2.5" />
                <SvgText x="180" y="106" fill="#101828" fontSize="9.5" fontWeight="700" textAnchor="middle">
                  Kec. Purworejo · Zona Aktif
                </SvgText>
              </Svg>
            </View>

            <TextInput
              value={address}
              onChangeText={setAddress}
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
              <TextInput value={bankName} onChangeText={setBankName} style={styles.fieldInput} />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nomor Rekening</Text>
              <TextInput
                value={bankAcc}
                onChangeText={setBankAcc}
                keyboardType="number-pad"
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nama Pemilik Rekening</Text>
              <TextInput value={bankOwner} onChangeText={setBankOwner} style={styles.fieldInput} />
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
  onEnterDashboard,
}: {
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
          Tim lokal Purworejo sedang memeriksa kelengkapan data Warung Bu Siti agar toko siap
          tampil di aplikasi Puro.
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
            <Text style={styles.uploadTitle}>Tiket Aktif · #TIK-204</Text>
            <View style={styles.pendingTag}>
              <Text style={styles.pendingTagText}>Dalam Penanganan</Text>
            </View>
          </View>
          <Text style={styles.mutedSmall}>
            Penyesuaian jam operasional hari libur · Admin Puro sedang meninjau permintaan Anda.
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
  onBack,
}: {
  mode: 'BUYER' | 'CS';
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<MerchantChatMessage[]>(
    mode === 'BUYER'
      ? INITIAL_BUYER_CHAT
      : [
          {
            id: 'cs1',
            sender: 'OTHER',
            text: 'Halo Bu Siti, saya Nisa dari CS PuroMitra Purworejo. Ada kendala pesanan atau pencairan yang bisa kami bantu?',
            time: '10:05',
          },
        ],
  );
  const [draft, setDraft] = useState('');

  const sendMsg = (txt: string) => {
    const clean = txt.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, sender: 'MERCHANT', text: clean, time: 'Baru saja', read: true },
    ]);
    setDraft('');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.uploadTitle}>
            {mode === 'BUYER' ? 'Fito Pratama' : 'CS PuroMitra · Nisa'}
          </Text>
          <Text style={styles.mutedTiny}>
            {mode === 'BUYER' ? '#PURO-0048 · Ambil Sendiri' : 'Online · Tiket #TIK-204'}
          </Text>
        </View>
        <Pressable
          style={styles.iconBtn}
          onPress={() => Alert.alert('Telepon', 'Menghubungi kontak terkait...')}
        >
          <Ionicons name="call-outline" size={18} color={t.colors.purple} />
        </Pressable>
      </View>

      {mode === 'BUYER' && (
        <View style={styles.orderMiniStrip}>
          <Ionicons name="bag-handle-outline" size={15} color={t.colors.purple} />
          <Text style={styles.orderMiniText}>1× Paket Hemat Nasgor + Dawet</Text>
          <Text style={styles.orderMiniPrice}>{formatRp(26000)}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.chatBody} showsVerticalScrollIndicator={false}>
        {messages.map((m) => {
          const isMe = m.sender === 'MERCHANT';
          return (
            <View
              key={m.id}
              style={[styles.bubbleWrap, isMe ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}
            >
              <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                <Text style={[styles.bubbleText, isMe && { color: '#FFFFFF' }]}>{m.text}</Text>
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
    </View>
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
