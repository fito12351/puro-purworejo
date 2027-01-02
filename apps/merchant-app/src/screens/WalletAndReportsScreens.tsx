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
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import {
  WEEKLY_REVENUE,
  type CatalogProduct,
  type DaySchedule,
  type MerchantLedgerRow,
  type MerchantOrder,
} from '../data/merchantData';
import { formatRp, merchantTheme as t } from '../theme';

/* ============================================================================
 * SCREEN 4: DOMPET UMKM DUAL-BALANCE (Stitch DompetUMKM.html)
 * ============================================================================ */
export function WalletScreen({
  storeName = 'Mitra UMKM Puro',
  storeAddress = 'Purworejo',
  bankSummary = 'Rekening Terdaftar Puro',
  pendingRp,
  availableRp,
  ledger,
  onOpenWithdraw,
}: {
  storeName?: string;
  storeAddress?: string;
  bankSummary?: string;
  pendingRp: number;
  availableRp: number;
  ledger: MerchantLedgerRow[];
  onOpenWithdraw: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.simpleHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.pageTitle}>Dompet UMKM</Text>
        <Text style={styles.pageSub}>
          {storeName} · {storeAddress}
        </Text>
      </View>

      <View style={styles.padBody}>
        {/* Card 1: Saldo Tertahan (Pending) — Kliring H+1–H+2 */}
        <View style={styles.pendingCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.pendingLabel}>Saldo Tertahan (Pending)</Text>
            <View style={styles.pendingPill}>
              <Ionicons name="time-outline" size={12} color={t.colors.amber} />
              <Text style={styles.pendingPillText}>Proses Kliring</Text>
            </View>
          </View>
          <Text style={styles.pendingAmount}>{formatRp(pendingRp)}</Text>
          <Text style={styles.pendingHint}>
            Cair H+1 s/d H+2 hari kerja (Senin–Jumat) mengikuti jadwal kliring bank Midtrans.
          </Text>
        </View>

        {/* Card 2: Saldo Siap Tarik (Available) — Emerald Gradient */}
        <LinearGradient
          colors={[t.colors.emeraldDark, t.colors.emerald]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.availCard}
        >
          <Text style={styles.availLabel}>Saldo Siap Tarik (Available)</Text>
          <Text style={styles.availAmount}>{formatRp(availableRp)}</Text>

          <View style={styles.bankChip}>
            <Ionicons name="business-outline" size={14} color="#D1FADF" />
            <Text style={styles.bankChipText}>{bankSummary}</Text>
          </View>

          <Pressable style={styles.withdrawGoldBtn} onPress={onOpenWithdraw}>
            <Text style={styles.withdrawGoldText}>Tarik Saldo Sekarang →</Text>
          </Pressable>
        </LinearGradient>

        {/* Transparent Ledger History */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Riwayat Mutasi · Transparan</Text>
          {ledger.length === 0 && (
            <Text style={styles.mutedSmall}>
              Belum ada mutasi saldo. Pendapatan bersih 95% dari setiap pesanan selesai akan tercatat
              otomatis di sini.
            </Text>
          )}
          {ledger.map((row) => {
            const isOut = row.amountRp < 0;
            return (
              <View key={row.id} style={styles.ledgerRow}>
                <View
                  style={[
                    styles.ledgerIcon,
                    {
                      backgroundColor:
                        row.bucket === 'AVAILABLE'
                          ? t.colors.emeraldSoft
                          : row.bucket === 'PENDING'
                            ? t.colors.goldSoft
                            : t.colors.infoSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={isOut ? 'arrow-up-circle' : 'arrow-down-circle'}
                    size={19}
                    color={
                      row.bucket === 'AVAILABLE'
                        ? t.colors.emeraldDark
                        : row.bucket === 'PENDING'
                          ? t.colors.amber
                          : t.colors.info
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>{row.title}</Text>
                  <Text style={styles.ledgerSub}>{row.subtitle}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 3 }}>
                  <Text
                    style={[
                      styles.ledgerAmount,
                      { color: isOut ? t.colors.ink : t.colors.emeraldDark },
                    ]}
                  >
                    {isOut ? `−${formatRp(Math.abs(row.amountRp))}` : `+${formatRp(row.amountRp)}`}
                  </Text>
                  <View style={styles.ledgerBadge}>
                    <Text style={styles.ledgerBadgeText}>{row.badge}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 11: TARIK SALDO UMKM (Stitch TarikSaldo.html)
 * ============================================================================ */
export function WithdrawScreen({
  availableRp,
  bankLabel = 'Rekening Terdaftar',
  bankOwner = 'Pemilik Toko',
  onBack,
  onSubmitWithdraw,
}: {
  availableRp: number;
  bankLabel?: string;
  bankOwner?: string;
  onBack: () => void;
  onSubmitWithdraw: (amountRp: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [amountStr, setAmountStr] = useState(String(Math.min(availableRp, 250000)));

  const parsed = Number(amountStr.replace(/[^0-9]/g, '')) || 0;
  const canSubmit = parsed >= 20000 && parsed <= availableRp;

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Tarik Saldo UMKM</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[t.colors.emeraldDark, t.colors.emerald]}
          style={styles.miniAvailBanner}
        >
          <View>
            <Text style={styles.availLabel}>Saldo Siap Tarik</Text>
            <Text style={styles.availAmountSm}>{formatRp(availableRp)}</Text>
          </View>
          <Ionicons name="wallet" size={30} color="#D1FADF" />
        </LinearGradient>

        {/* Destination Bank Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.mutedSmall}>Rekening Tujuan</Text>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedBadgeText}>Terverifikasi</Text>
            </View>
          </View>
          <View style={styles.bankRow}>
            <View style={styles.bankIconBox}>
              <Ionicons name="business" size={20} color={t.colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{bankLabel}</Text>
              <Text style={styles.mutedSmall}>a.n. {bankOwner}</Text>
            </View>
          </View>
        </View>

        {/* Amount Input + Quick Pills */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nominal Penarikan</Text>
          <View style={styles.amountBox}>
            <Text style={styles.rpSign}>Rp</Text>
            <TextInput
              value={amountStr}
              onChangeText={(txt) => setAmountStr(txt.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              style={styles.amountInput}
            />
          </View>

          <View style={styles.quickAmtRow}>
            {[100000, 250000, 500000].map((v) => (
              <Pressable
                key={v}
                style={styles.quickAmtPill}
                onPress={() => setAmountStr(String(Math.min(v, availableRp)))}
              >
                <Text style={styles.quickAmtText}>Rp{v / 1000}rb</Text>
              </Pressable>
            ))}
            <Pressable
              style={[styles.quickAmtPill, { backgroundColor: t.colors.purpleSoft }]}
              onPress={() => setAmountStr(String(availableRp))}
            >
              <Text style={[styles.quickAmtText, { color: t.colors.purple }]}>Semua</Text>
            </Pressable>
          </View>

          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.mutedSmall}>Biaya Admin Transfer</Text>
            <Text style={styles.freeText}>Gratis</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Total Diterima</Text>
            <Text style={styles.receiveTotal}>{formatRp(parsed)}</Text>
          </View>
        </View>

        <View style={styles.infoNote}>
          <Ionicons name="time-outline" size={16} color={t.colors.amber} />
          <Text style={styles.infoNoteText}>
            Dana pencairan diproses ke rekening bank terdaftar maksimal 1×24 jam di hari kerja
            (Senin–Jumat). Minimal penarikan Rp20.000.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          disabled={!canSubmit}
          style={[styles.emeraldFullBtn, !canSubmit && { opacity: 0.45 }]}
          onPress={() => onSubmitWithdraw(parsed)}
        >
          <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
          <Text style={styles.emeraldBtnText}>Tarik {formatRp(parsed)} Sekarang</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 8: LAPORAN OMZET & PENGATURAN TOKO (Stitch LaporanPengaturan.html)
 * ============================================================================ */
export function ReportsAndSettingsScreen({
  orders = [],
  catalog = [],
  onBack,
  onOpenOperationalHours,
  onLogout,
  onDeleteAccount,
  bankSummary = 'Rekening Terverifikasi Puro',
}: {
  orders?: MerchantOrder[];
  catalog?: CatalogProduct[];
  onBack: () => void;
  onOpenOperationalHours: () => void;
  onLogout: () => void;
  onDeleteAccount?: () => void;
  bankSummary?: string;
}) {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<'Harian' | 'Mingguan' | 'Bulanan'>('Mingguan');
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');
  const totalCompletedRp = completedOrders.reduce((sum, o) => sum + o.netRp, 0);
  const maxVal = Math.max(1, ...WEEKLY_REVENUE.map((d) => d.rp));
  const topMenus = [...catalog]
    .filter((c) => c.soldToday > 0)
    .sort((a, b) => b.soldToday - a.soldToday)
    .slice(0, 5);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Laporan &amp; Pengaturan Toko</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.segRow}>
          {(['Harian', 'Mingguan', 'Bulanan'] as const).map((p) => (
            <Pressable
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.segBtn, period === p && styles.segBtnActive]}
            >
              <Text style={[styles.segText, period === p && styles.segTextActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.mutedSmall}>
                Total {period === 'Harian' ? 'Hari Ini' : period === 'Mingguan' ? 'Minggu Ini' : 'Bulan Ini'}
              </Text>
              <Text style={styles.revBig}>{formatRp(totalCompletedRp)}</Text>
            </View>
            <View style={styles.orderCountPill}>
              <Text style={styles.orderCountText}>{completedOrders.length} Order</Text>
            </View>
          </View>

          <Svg width="100%" height={138} viewBox="0 0 320 138">
            {WEEKLY_REVENUE.map((d, i) => {
              const barH = d.rp > 0 ? Math.max(6, Math.round((d.rp / maxVal) * 86)) : 4;
              const x = 14 + i * 44;
              const y = 104 - barH;
              return (
                <React.Fragment key={d.day}>
                  <Rect
                    x={x}
                    y={y}
                    width="24"
                    height={barH}
                    rx="7"
                    fill={d.rp > 0 ? t.colors.purple : t.colors.border}
                  />
                  <SvgText
                    x={x + 12}
                    y="126"
                    fontSize="10"
                    fontWeight="700"
                    fill={t.colors.textMuted}
                    textAnchor="middle"
                  >
                    {d.day}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Menu Terlaris</Text>
          {topMenus.length === 0 ? (
            <Text style={styles.mutedSmall}>
              Belum ada data penjualan menu. Statistik menu terlaris akan tampil otomatis setelah
              pesanan selesai.
            </Text>
          ) : (
            topMenus.map((m, idx) => (
              <View key={m.id} style={styles.topMenuRow}>
                <View style={styles.rankBadge}>
                  <Text style={styles.rankText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>{m.name}</Text>
                  <Text style={styles.ledgerSub}>{m.soldToday} terjual</Text>
                </View>
                <Text style={styles.topMenuRev}>{formatRp(m.priceRp * m.soldToday)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Store Settings Links */}
        <View style={styles.card}>
          <Pressable style={styles.settingRow} onPress={onOpenOperationalHours}>
            <View style={[styles.bankIconBox, { backgroundColor: t.colors.purpleSoft }]}>
              <Ionicons name="time-outline" size={18} color={t.colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ledgerTitle}>Jam Operasional Toko</Text>
              <Text style={styles.ledgerSub}>Setiap Hari · 08.00 – 21.30 WIB</Text>
            </View>
            <Text style={styles.purpleLink}>Ubah</Text>
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={[styles.bankIconBox, { backgroundColor: t.colors.emeraldSoft }]}>
              <Ionicons name="business-outline" size={18} color={t.colors.emeraldDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ledgerTitle}>Rekening Pencairan</Text>
              <Text style={styles.ledgerSub}>{bankSummary}</Text>
            </View>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedBadgeText}>Aktif</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Pressable style={styles.settingRow} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={19} color={t.colors.textSecondary} />
            <Text style={styles.ledgerTitle}>Logout</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable
            style={styles.settingRow}
            onPress={() =>
              Alert.alert(
                'Konfirmasi Hapus Akun Mitra',
                'Akun toko Anda akan dinonaktifkan permanen dan data pribadi dianonimkan (sesuai kebijakan Google Play). Pastikan tidak ada pesanan aktif. Lanjutkan?',
                [
                  { text: 'Batal', style: 'cancel' },
                  {
                    text: 'Hapus Akun',
                    style: 'destructive',
                    onPress: () => onDeleteAccount?.(),
                  },
                ],
              )
            }
          >
            <Ionicons name="trash-outline" size={19} color={t.colors.danger} />
            <Text style={[styles.ledgerTitle, { color: t.colors.danger }]}>Hapus Akun</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 14: ATUR JAM OPERASIONAL (Stitch JamOperasional.html)
 * ============================================================================ */
export function OperationalHoursScreen({
  storeName = 'Toko Anda',
  schedule,
  onBack,
  onSaveSchedule,
}: {
  storeName?: string;
  schedule: DaySchedule[];
  onBack: () => void;
  onSaveSchedule: (next: DaySchedule[]) => void;
}) {
  const insets = useSafeAreaInsets();
  const [autoOpen, setAutoOpen] = useState(true);
  const [days, setDays] = useState<DaySchedule[]>(schedule);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Atur Jam Operasional</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.cardTitle}>Jadwal Buka Otomatis Aktif</Text>
              <Text style={styles.mutedSmall}>
                {storeName} tampil buka di aplikasi Puro sesuai jam di bawah. Anda tetap bisa tutup
                mendadak dari Beranda.
              </Text>
            </View>
            <Switch
              value={autoOpen}
              onValueChange={setAutoOpen}
              trackColor={{ false: t.colors.border, true: t.colors.emerald }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Jadwal Harian Warung</Text>
            <Pressable
              onPress={() =>
                setDays((prev) => prev.map((d) => ({ ...d, open: true, hours: '08.00 – 21.30 WIB' })))
              }
            >
              <Text style={styles.purpleLink}>Samakan Semua</Text>
            </Pressable>
          </View>

          {days.map((d, idx) => (
            <View key={d.day} style={styles.dayRow}>
              <Text style={styles.dayName}>{d.day}</Text>
              <Text style={[styles.dayHours, !d.open && { color: t.colors.danger }]}>
                {d.open ? d.hours : 'Libur / Tutup'}
              </Text>
              <Switch
                value={d.open}
                onValueChange={(v) =>
                  setDays((prev) => prev.map((item, i) => (i === idx ? { ...item, open: v } : item)))
                }
                trackColor={{ false: t.colors.border, true: t.colors.purple }}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          style={styles.purpleFullBtn}
          onPress={() => onSaveSchedule(days)}
        >
          <Ionicons name="save-outline" size={18} color="#FFFFFF" />
          <Text style={styles.emeraldBtnText}>Simpan Jam Operasional</Text>
        </Pressable>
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
  pendingCard: {
    backgroundColor: t.colors.goldSoft,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderRadius: t.radius.xl,
    padding: 16,
    gap: 6,
  },
  pendingLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.ink,
  },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.amber,
  },
  pendingAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: t.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  pendingHint: {
    fontSize: 12,
    color: t.colors.textSecondary,
    lineHeight: 17,
  },
  availCard: {
    borderRadius: t.radius.xxl,
    padding: 18,
    gap: 10,
    ...t.shadow.md,
  },
  availLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#D1FADF',
  },
  availAmount: {
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  availAmountSm: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  bankChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: t.radius.full,
  },
  bankChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  withdrawGoldBtn: {
    marginTop: 4,
    backgroundColor: t.colors.gold,
    borderRadius: t.radius.full,
    paddingVertical: 13,
    alignItems: 'center',
  },
  withdrawGoldText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: t.colors.ink,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    gap: 12,
    ...t.shadow.sm,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  mutedSmall: {
    fontSize: 12,
    color: t.colors.textMuted,
    lineHeight: 17,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  ledgerIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledgerTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  ledgerSub: {
    fontSize: 11.5,
    color: t.colors.textMuted,
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  ledgerBadge: {
    backgroundColor: t.colors.bg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: t.radius.full,
  },
  ledgerBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: t.colors.textSecondary,
  },
  miniAvailBanner: {
    borderRadius: t.radius.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verifiedBadge: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.emeraldDark,
  },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  bankIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: t.colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.bg,
    borderWidth: 1.5,
    borderColor: t.colors.border,
    borderRadius: t.radius.lg,
    paddingHorizontal: 14,
    height: 54,
    gap: 8,
  },
  rpSign: {
    fontSize: 18,
    fontWeight: '800',
    color: t.colors.textMuted,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '900',
    color: t.colors.ink,
  },
  quickAmtRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickAmtPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.bg,
    alignItems: 'center',
  },
  quickAmtText: {
    fontSize: 12,
    fontWeight: '800',
    color: t.colors.ink,
  },
  divider: {
    height: 1,
    backgroundColor: t.colors.borderLight,
  },
  freeText: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.emeraldDark,
  },
  receiveTotal: {
    fontSize: 18,
    fontWeight: '900',
    color: t.colors.emeraldDark,
    fontVariant: ['tabular-nums'],
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: t.colors.goldSoft,
    borderRadius: t.radius.lg,
    padding: 12,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 12,
    color: t.colors.textSecondary,
    lineHeight: 17,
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
  emeraldFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 14,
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
  emeraldBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  segRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: t.colors.border,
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
  revBig: {
    fontSize: 24,
    fontWeight: '900',
    color: t.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  orderCountPill: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: t.radius.full,
  },
  orderCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: t.colors.emeraldDark,
  },
  topMenuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: t.colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: t.colors.purple,
  },
  topMenuRev: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.emeraldDark,
    fontVariant: ['tabular-nums'],
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  purpleLink: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.purple,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.borderLight,
  },
  dayName: {
    width: 72,
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  dayHours: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: t.colors.textSecondary,
  },
});
