import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

type DriverTab = 'DUTY' | 'WALLET' | 'SUPPORT';
type JobStep = 'IDLE' | 'OFFER_30S' | 'TO_PICKUP' | 'ON_DELIVERY' | 'DONE';

const C = {
  ink: '#101828',
  slate: '#1E293B',
  green: '#168A52',
  greenDark: '#0F663C',
  greenLight: '#E8F6EE',
  gold: '#F5B82E',
  goldLight: '#FEF7E0',
  amber: '#B45309',
  purple: '#6D3BB3',
  purpleLight: '#F3ECFC',
  danger: '#E11D48',
  dangerLight: '#FFE4E6',
  bg: '#F6F8F7',
  surface: '#FFFFFF',
  muted: '#667085',
  border: '#E4E7EC',
  borderLight: '#F0F2F5',
};

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  android: { elevation: 2 },
  default: {},
});

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

const WEEKLY_INCOME = [
  { day: 'Sen', v: 78 },
  { day: 'Sel', v: 94 },
  { day: 'Rab', v: 86 },
  { day: 'Kam', v: 112 },
  { day: 'Jum', v: 138 },
  { day: 'Sab', v: 156 },
  { day: 'Min', v: 98 },
];

const EMERGENCY_REASONS = [
  'Ban bocor / mogok di jalan',
  'Pembeli COD tidak merespons >10 menit',
  'Warung tutup mendadak',
  'Hujan deras / akses jalan banjir',
];

function DriverRadarMap({
  isOnline,
  step,
  hasIssue,
}: {
  isOnline: boolean;
  step: JobStep;
  hasIssue: boolean;
}) {
  return (
    <View style={styles.mapCard}>
      <Svg width="100%" height={210} viewBox="0 0 360 210" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="360" height="210" fill="#EDF3EE" />
        <Rect x="18" y="16" width="84" height="50" rx="8" fill="#E1EAE2" />
        <Rect x="120" y="18" width="96" height="44" rx="8" fill="#D4ECD9" />
        <Rect x="234" y="14" width="108" height="48" rx="8" fill="#E1EAE2" />
        <Rect x="22" y="128" width="90" height="56" rx="8" fill="#E1EAE2" />
        <Rect x="224" y="126" width="116" height="60" rx="8" fill="#E1EAE2" />

        {/* Roads */}
        <Line x1="0" y1="74" x2="360" y2="74" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="0" y1="120" x2="360" y2="120" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="112" y1="0" x2="112" y2="210" stroke="#FFFFFF" strokeWidth="10" />
        <Line x1="216" y1="0" x2="216" y2="210" stroke="#FFFFFF" strokeWidth="10" />

        {/* Hotspot Demand Rings */}
        {isOnline && (
          <>
            <Circle cx="168" cy="40" r="24" fill="#F5B82E" opacity="0.22" />
            <Circle cx="272" cy="96" r="20" fill="#168A52" opacity="0.18" />
          </>
        )}

        <SvgText x="168" y="43" fill="#146340" fontSize="9" fontWeight="700" textAnchor="middle">
          ALUN-ALUN RAMAI
        </SvgText>
        <SvgText x="276" y="162" fill="#667085" fontSize="8" fontWeight="700" textAnchor="middle">
          PASAR BALEDONO
        </SvgText>

        {/* Active Job Route */}
        {(step === 'OFFER_30S' || step === 'TO_PICKUP' || step === 'ON_DELIVERY') && (
          <Path
            d="M 112 120 L 112 74 L 216 74 L 274 74 L 274 120"
            stroke={hasIssue ? C.danger : C.green}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Driver Self Marker */}
        <G x={step === 'ON_DELIVERY' ? 216 : 112} y={step === 'ON_DELIVERY' ? 74 : 120}>
          <Circle
            cx="0"
            cy="0"
            r="20"
            fill={hasIssue ? C.danger : isOnline ? C.green : '#98A2B3'}
            opacity="0.2"
          />
          <Circle
            cx="0"
            cy="0"
            r="11"
            fill={hasIssue ? C.danger : isOnline ? C.green : '#667085'}
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <Circle cx="0" cy="0" r="3.5" fill={C.gold} />
        </G>
      </Svg>

      {/* Top Overlay Chips */}
      <View style={styles.mapTopRow}>
        <View style={styles.gpsChip}>
          <View
            style={[
              styles.gpsDot,
              { backgroundColor: hasIssue ? C.danger : isOnline ? '#22C55E' : '#94A3B8' },
            ]}
          />
          <Text style={styles.gpsChipText}>
            {hasIssue
              ? 'ALERT KENDALA TERKIRIM KE ADMIN'
              : isOnline
              ? 'GPS Aktif · Radar Purworejo Kota'
              : 'GPS Nonaktif (Mode Offline)'}
          </Text>
        </View>
      </View>
    </View>
  );
}

function DriverAppShell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<DriverTab>('DUTY');
  const [gpsDisclosureAccepted, setGpsDisclosureAccepted] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [step, setStep] = useState<JobStep>('IDLE');
  const [offerSecs, setOfferSecs] = useState(30);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [activeIssue, setActiveIssue] = useState<string | null>(null);

  const [todayTrips, setTodayTrips] = useState(9);
  const [todayEarnRp, setTodayEarnRp] = useState(98400);
  const [pendingBalanceRp, setPendingBalanceRp] = useState(57600);
  const [availableBalanceRp, setAvailableBalanceRp] = useState(144000);
  const [depositBalanceRp, setDepositBalanceRp] = useState(25000);

  useEffect(() => {
    if (step !== 'OFFER_30S') return;
    setOfferSecs(30);
    const t = setInterval(() => {
      setOfferSecs((s) => {
        if (s <= 1) {
          clearInterval(t);
          setStep('IDLE');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [step]);

  const toggleOnline = () => {
    if (!gpsDisclosureAccepted) return;
    const next = !isOnline;
    setIsOnline(next);
    setActiveIssue(null);
    setStep(next ? 'OFFER_30S' : 'IDLE');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* High-Contrast Dark Emerald Driver Header */}
      <LinearGradient
        colors={['#10231C', '#164231']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}
      >
        <View style={styles.headerTop}>
          <View style={styles.driverIdentity}>
            <View style={styles.driverBadge}>
              <MaterialCommunityIcons name="motorbike" size={20} color={C.ink} />
            </View>
            <View>
              <Text style={styles.driverName}>Budi Santoso</Text>
              <Text style={styles.driverSub}>Honda Beat AA 4512 CL · 90% Ongkir</Text>
            </View>
          </View>

          <Pressable
            onPress={toggleOnline}
            style={[
              styles.onlineBtn,
              isOnline ? styles.onlineBtnOn : styles.onlineBtnOff,
              !gpsDisclosureAccepted && { opacity: 0.5 },
            ]}
          >
            <View
              style={[
                styles.onlineDot,
                { backgroundColor: isOnline ? '#4ADE80' : '#94A3B8' },
              ]}
            />
            <Text style={styles.onlineBtnText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
          </Pressable>
        </View>

        <View style={styles.kpiStrip}>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Pendapatan Hari Ini</Text>
            <Text style={styles.kpiVal}>{rp(todayEarnRp)}</Text>
          </View>
          <View style={styles.kpiSep} />
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Trip Selesai</Text>
            <Text style={styles.kpiVal}>{todayTrips} Order</Text>
          </View>
          <View style={styles.kpiSep} />
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Performa</Text>
            <Text style={styles.kpiVal}>★ 4.95</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        {/* TAB 1: DUTY & LIVE RADAR */}
        {tab === 'DUTY' && (
          <>
            {/* MANDATORY PLAY STORE PROMINENT DISCLOSURE BEFORE BACKGROUND GPS */}
            {!gpsDisclosureAccepted && (
              <View style={styles.disclosureCard}>
                <View style={styles.rowGap8}>
                  <View style={styles.disclosureIcon}>
                    <Ionicons name="navigate" size={18} color={C.amber} />
                  </View>
                  <Text style={styles.disclosureTitle}>
                    Izin Lokasi Latar Belakang (Wajib Google Play)
                  </Text>
                </View>
                <Text style={styles.disclosureBody}>
                  PuroDriver mengumpulkan data lokasi bahkan saat aplikasi ditutup atau tidak
                  sedang digunakan, HANYA ketika status ONLINE aktif atau sedang mengantar,
                  untuk menerima auto-offer terdekat di Purworejo dan mengirim live tracking ke
                  Pembeli. Pengumpulan berhenti otomatis saat OFFLINE.
                </Text>
                <Pressable
                  style={styles.btnPrimary}
                  onPress={() => setGpsDisclosureAccepted(true)}
                >
                  <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
                  <Text style={styles.btnPrimaryText}>Saya Mengerti &amp; Izinkan GPS</Text>
                </Pressable>
              </View>
            )}

            <DriverRadarMap isOnline={isOnline} step={step} hasIssue={Boolean(activeIssue)} />

            {activeIssue && (
              <View style={styles.issueBanner}>
                <Ionicons name="warning" size={18} color={C.danger} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.issueTitle}>Kendala Dilaporkan ke Admin Live Map</Text>
                  <Text style={styles.mutedSmall}>
                    {activeIssue} · Koordinatmu sedang dipantau tim CS Purworejo.
                  </Text>
                </View>
                <Pressable onPress={() => setActiveIssue(null)}>
                  <Text style={styles.resolveText}>Beres</Text>
                </Pressable>
              </View>
            )}

            {gpsDisclosureAccepted && step === 'IDLE' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {isOnline ? 'Menunggu Tawaran Order Terdekat...' : 'Siap Narik di Purworejo?'}
                </Text>
                <Text style={styles.mutedText}>
                  {isOnline
                    ? 'Area Alun-Alun & Pasar Baledono sedang ramai. Ketuk tombol di bawah untuk uji simulasi tawaran 30 detik.'
                    : 'Aktifkan status ONLINE di kanan atas untuk mulai menerima auto-offer dari warung & PuroKirim.'}
                </Text>
                <Pressable
                  style={[styles.btnPrimary, { backgroundColor: isOnline ? C.green : C.ink }]}
                  onPress={() => {
                    setIsOnline(true);
                    setStep('OFFER_30S');
                  }}
                >
                  <Ionicons name="flash" size={16} color={C.gold} />
                  <Text style={styles.btnPrimaryText}>
                    {isOnline ? 'Simulasi Auto-Offer Masuk (30 dtk)' : 'Aktifkan ONLINE Sekarang'}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* AUTO-OFFER 30 SECONDS COUNTDOWN CARD */}
            {step === 'OFFER_30S' && (
              <View style={styles.offerCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.offerBadge}>
                    <Ionicons name="time" size={13} color="#FFFFFF" />
                    <Text style={styles.offerBadgeText}>
                      AUTO-OFFER · 00:{String(offerSecs).padStart(2, '0')}
                    </Text>
                  </View>
                  <Text style={styles.offerNet}>+Rp7.200 Bersih</Text>
                </View>

                <Text style={styles.offerTitle}>PuroFood · Warung Bu Siti</Text>
                <View style={styles.routeTimeline}>
                  <View style={styles.routeRow}>
                    <View style={[styles.dot, { backgroundColor: C.green }]} />
                    <Text style={styles.routeText}>Pickup: Warung Bu Siti, Alun-Alun Purworejo</Text>
                  </View>
                  <View style={styles.routeRow}>
                    <View style={[styles.dot, { backgroundColor: C.ink }]} />
                    <Text style={styles.routeText}>Antar: Jl. Ahmad Yani No. 14, Sindurjan (3,0 km)</Text>
                  </View>
                </View>

                <View style={styles.offerMetaRow}>
                  <Text style={styles.offerMetaChip}>QRIS Lunas (Rp0 Talangan)</Text>
                  <Text style={styles.offerMetaChip}>Komisi Puro 10%</Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable style={styles.btnGhost} onPress={() => setStep('IDLE')}>
                    <Text style={styles.btnGhostText}>Lewati</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.btnPrimary, { flex: 1 }]}
                    onPress={() => setStep('TO_PICKUP')}
                  >
                    <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
                    <Text style={styles.btnPrimaryText}>TERIMA ORDER</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {step === 'TO_PICKUP' && (
              <View style={styles.card}>
                <Text style={styles.stepEyebrow}>LANGKAH 1 / 2 · MENUJU WARUNG</Text>
                <Text style={styles.cardTitle}>Warung Bu Siti · Alun-Alun Purworejo</Text>
                <Text style={styles.mutedText}>
                  Order #PURO-0048 · 1× Nasgor Kampung, 1× Dawet Ireng · QRIS Lunas
                </Text>
                <Pressable
                  style={styles.btnPrimary}
                  onPress={() => setStep('ON_DELIVERY')}
                >
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                  <Text style={styles.btnPrimaryText}>Foto Bukti Pickup &amp; Mulai Antar</Text>
                </Pressable>
                <Pressable
                  style={styles.emergencyBtn}
                  onPress={() => setIssueModalOpen(true)}
                >
                  <Ionicons name="warning-outline" size={15} color={C.danger} />
                  <Text style={styles.emergencyText}>Laporkan Kendala ke Admin Live Map</Text>
                </Pressable>
              </View>
            )}

            {step === 'ON_DELIVERY' && (
              <View style={styles.card}>
                <Text style={styles.stepEyebrow}>LANGKAH 2 / 2 · SEDANG MENGANTAR</Text>
                <Text style={styles.cardTitle}>Tujuan: Jl. Ahmad Yani No. 14 (Fito)</Text>
                <Text style={styles.mutedText}>
                  Catatan: Rumah pagar hijau depan warung kelontong · Pembayaran QRIS Lunas
                </Text>
                <Pressable
                  style={styles.btnPrimary}
                  onPress={() => {
                    setTodayTrips((n) => n + 1);
                    setTodayEarnRp((v) => v + 7200);
                    setPendingBalanceRp((v) => v + 7200);
                    setStep('DONE');
                  }}
                >
                  <Ionicons name="checkmark-done" size={17} color="#FFFFFF" />
                  <Text style={styles.btnPrimaryText}>Foto Serah Terima &amp; Selesaikan</Text>
                </Pressable>
                <Pressable
                  style={styles.emergencyBtn}
                  onPress={() => setIssueModalOpen(true)}
                >
                  <Ionicons name="warning-outline" size={15} color={C.danger} />
                  <Text style={styles.emergencyText}>Ada Kendala di Jalan / Pembeli?</Text>
                </Pressable>
              </View>
            )}

            {step === 'DONE' && (
              <View style={[styles.card, { backgroundColor: C.greenLight, borderColor: '#BBF7D0' }]}>
                <View style={styles.rowGap8}>
                  <Ionicons name="checkmark-circle" size={24} color={C.green} />
                  <Text style={styles.cardTitle}>Order Selesai! +Rp7.200 Bersih</Text>
                </View>
                <Text style={styles.mutedText}>
                  Hak ongkir 90% otomatis masuk Saldo Tertahan dan cair ke Saldo Siap Tarik
                  mengikuti kliring Midtrans H+1–H+2 hari kerja.
                </Text>
                <Pressable style={styles.btnPrimary} onPress={() => setStep('IDLE')}>
                  <Text style={styles.btnPrimaryText}>Siaga Order Berikutnya</Text>
                </Pressable>
              </View>
            )}
          </>
        )}

        {/* TAB 2: 3-POCKET DRIVER WALLET + CHART */}
        {tab === 'WALLET' && (
          <>
            <Text style={styles.sectionTitle}>Dompet PuroDriver (3 Kantong)</Text>

            <View style={[styles.walletCard, { borderLeftColor: C.purple }]}>
              <Text style={styles.walletLbl}>Saldo Tertahan (Pending Kliring)</Text>
              <Text style={styles.walletBig}>{rp(pendingBalanceRp)}</Text>
              <Text style={styles.mutedSmall}>Otomatis rilis H+1–H+2 hari kerja (Senin–Jumat)</Text>
            </View>

            <View style={[styles.walletCard, { borderLeftColor: C.green }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.walletLbl}>Saldo Siap Tarik (Available)</Text>
                  <Text style={styles.walletBig}>{rp(availableBalanceRp)}</Text>
                </View>
                <Pressable
                  style={styles.withdrawSmall}
                  onPress={() => {
                    if (availableBalanceRp < 20000) return;
                    Alert.alert(
                      'Tarik Saldo Berhasil (Sandbox)',
                      `Pengajuan ${rp(availableBalanceRp)} ke BRI ****7721 masuk antrean Admin.`,
                    );
                    setAvailableBalanceRp(0);
                  }}
                >
                  <Text style={styles.withdrawSmallText}>Tarik</Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.walletCard, { borderLeftColor: C.gold }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.walletLbl}>Saldo Deposit COD (Min. Rp10.000)</Text>
                  <Text style={styles.walletBig}>{rp(depositBalanceRp)}</Text>
                </View>
                <Pressable
                  style={[styles.withdrawSmall, { backgroundColor: C.goldLight }]}
                  onPress={() => setDepositBalanceRp((v) => v + 25000)}
                >
                  <Text style={[styles.withdrawSmallText, { color: C.amber }]}>+Top Up</Text>
                </Pressable>
              </View>
              <Text style={styles.mutedSmall}>
                Status Order COD: {depositBalanceRp >= 10000 ? 'AKTIF' : 'TERKUNCI'}
              </Text>
            </View>

            {/* Weekly Driver Income Chart */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Grafik Pendapatan 7 Hari (Ribu Rp)</Text>
              <Svg width="100%" height={136} viewBox="0 0 320 136">
                {WEEKLY_INCOME.map((d, i) => {
                  const barH = Math.round((d.v / 170) * 86);
                  const x = 14 + i * 44;
                  const y = 104 - barH;
                  return (
                    <React.Fragment key={d.day}>
                      <Rect
                        x={x}
                        y={y}
                        width={26}
                        height={barH}
                        rx={7}
                        fill={d.day === 'Sab' ? C.green : '#A7DFC1'}
                      />
                      <SvgText
                        x={x + 13}
                        y={124}
                        fontSize="10"
                        fontWeight="700"
                        fill={C.muted}
                        textAnchor="middle"
                      >
                        {d.day}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
            </View>
          </>
        )}

        {/* TAB 3: EMERGENCY CS & ACCOUNT */}
        {tab === 'SUPPORT' && (
          <>
            <Text style={styles.sectionTitle}>CS Darurat &amp; Profil Driver</Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Jalur Prioritas CS PuroDriver</Text>
              <Text style={styles.mutedText}>
                Mengalami kendala di jalan, ban bocor, atau order COD fiktif? Kirim sinyal SOS
                agar lokasi GPS-mu langsung muncul merah di Peta Live Admin Purworejo.
              </Text>
              <Pressable style={styles.emergencyBtn} onPress={() => setIssueModalOpen(true)}>
                <Ionicons name="warning" size={16} color={C.danger} />
                <Text style={styles.emergencyText}>Kirim Sinyal Kendala ke Admin</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dokumen KYC Terverifikasi</Text>
              <Text style={styles.mutedSmall}>
                KTP · SIM C Aktif · STNK Honda Beat AA 4512 CL (tersimpan aman di bucket private).
              </Text>
            </View>

            <View style={[styles.card, { borderColor: '#FECDD3', backgroundColor: '#FFF5F6' }]}>
              <Text style={[styles.cardTitle, { color: C.danger }]}>
                Hapus Akun PuroDriver (Kepatuhan Google Play)
              </Text>
              <Text style={styles.mutedSmall}>
                Ajukan penghapusan akun &amp; berkas KYC kapan saja via puro.id/delete-account.
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {(
          [
            { key: 'DUTY' as DriverTab, label: 'Narik', icon: 'navigate' as const },
            { key: 'WALLET' as DriverTab, label: 'Dompet', icon: 'wallet' as const },
            { key: 'SUPPORT' as DriverTab, label: 'CS Darurat', icon: 'shield-checkmark' as const },
          ]
        ).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} style={styles.tabItem} onPress={() => setTab(t.key)}>
              <Ionicons name={t.icon} size={21} color={active ? C.green : C.muted} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Report Emergency Issue Modal */}
      <Modal visible={issueModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Laporkan Kendala Lapangan</Text>
              <Pressable onPress={() => setIssueModalOpen(false)}>
                <Ionicons name="close" size={22} color={C.ink} />
              </Pressable>
            </View>
            <Text style={styles.mutedSmall}>
              Pilih jenis kendala — lokasi GPS-mu akan otomatis ditandai merah pada Live Map Web
              Admin untuk bantuan / reassign driver.
            </Text>
            {EMERGENCY_REASONS.map((reason) => (
              <Pressable
                key={reason}
                style={styles.reasonBtn}
                onPress={() => {
                  setActiveIssue(reason);
                  setIssueModalOpen(false);
                }}
              >
                <Ionicons name="alert-circle-outline" size={18} color={C.danger} />
                <Text style={styles.reasonText}>{reason}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function DriverApp() {
  return (
    <SafeAreaProvider>
      <DriverAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 14,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  driverIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  driverBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverName: { fontSize: 16.5, fontWeight: '800', color: '#FFFFFF' },
  driverSub: { fontSize: 11.5, color: '#BBF7D0', marginTop: 1 },
  onlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  onlineBtnOn: { backgroundColor: C.green },
  onlineBtnOff: { backgroundColor: 'rgba(255,255,255,0.16)' },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  kpiStrip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  kpiCell: { flex: 1, alignItems: 'center' },
  kpiLbl: { fontSize: 10.5, color: '#A7F3D0', fontWeight: '600' },
  kpiVal: { fontSize: 14.5, color: '#FFFFFF', fontWeight: '800', marginTop: 2 },
  kpiSep: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  body: { padding: 16, gap: 12, paddingBottom: 96 },
  sectionTitle: { fontSize: 16.5, fontWeight: '800', color: C.ink },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disclosureCard: {
    backgroundColor: C.goldLight,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  disclosureIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclosureTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: C.ink },
  disclosureBody: { fontSize: 12.5, color: '#3F3F46', lineHeight: 18 },
  mapCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    position: 'relative',
    ...cardShadow,
  },
  mapTopRow: { position: 'absolute', top: 10, left: 10, right: 10 },
  gpsChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16,24,40,0.84)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  gpsDot: { width: 8, height: 8, borderRadius: 4 },
  gpsChipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  issueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.dangerLight,
    borderWidth: 1,
    borderColor: '#FDA4AF',
    padding: 12,
    borderRadius: 12,
  },
  issueTitle: { fontSize: 13, fontWeight: '800', color: C.danger },
  resolveText: { fontSize: 12, fontWeight: '800', color: C.ink, paddingHorizontal: 8 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 9,
    borderWidth: 1,
    borderColor: C.borderLight,
    ...cardShadow,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: C.ink },
  mutedText: { fontSize: 12.5, color: C.muted, lineHeight: 18 },
  mutedSmall: { fontSize: 11.5, color: C.muted },
  stepEyebrow: { fontSize: 10.5, fontWeight: '800', color: C.green, letterSpacing: 0.6 },
  offerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    gap: 10,
    borderWidth: 2,
    borderColor: C.green,
    ...cardShadow,
  },
  offerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.danger,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  offerBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  offerNet: { fontSize: 16, fontWeight: '900', color: C.green },
  offerTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  routeTimeline: { gap: 6, backgroundColor: C.bg, padding: 10, borderRadius: 10 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  routeText: { flex: 1, fontSize: 12.5, fontWeight: '600', color: C.ink },
  offerMetaRow: { flexDirection: 'row', gap: 8 },
  offerMetaChip: {
    fontSize: 11,
    fontWeight: '700',
    color: C.greenDark,
    backgroundColor: C.greenLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  actionRow: { flexDirection: 'row', gap: 8 },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: C.green,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  btnGhost: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
  },
  btnGhostText: { fontSize: 13.5, fontWeight: '700', color: C.muted },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.dangerLight,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emergencyText: { fontSize: 12.5, fontWeight: '800', color: C.danger },
  walletCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: C.borderLight,
    borderLeftWidth: 4,
    gap: 4,
    ...cardShadow,
  },
  walletLbl: { fontSize: 12, fontWeight: '700', color: C.muted },
  walletBig: { fontSize: 23, fontWeight: '800', color: C.ink },
  withdrawSmall: {
    backgroundColor: C.greenLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
  },
  withdrawSmallText: { fontSize: 12.5, fontWeight: '800', color: C.greenDark },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    paddingTop: 9,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 10.5, fontWeight: '600', color: C.muted },
  tabLabelActive: { color: C.green, fontWeight: '800' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,24,40,0.52)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  reasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: '#FFF5F6',
  },
  reasonText: { flex: 1, fontSize: 13, fontWeight: '700', color: C.ink },
});
