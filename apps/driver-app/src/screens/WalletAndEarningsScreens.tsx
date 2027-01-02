import React, { useState } from 'react';
import {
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
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import {
  WEEKLY_DRIVER_INCOME,
  type DriverLedgerEntry,
  type TripRecord,
} from '../data/driverData';
import { driverTheme as t, formatRp } from '../theme';

/* ============================================================================
 * SCREEN 4: DOMPET DRIVER 3 KARTU TRANSPARAN (Stitch DompetDriver.html)
 * ============================================================================ */
export function DriverWalletScreen({
  driverName = 'Mitra PuroDriver',
  driverVehicle = 'Motor Terdaftar',
  driverPlate = 'AA',
  bankSummary = 'Rekening Terdaftar',
  weeklyEarnRp = 0,
  availableRp,
  pendingRp,
  depositCodRp,
  ledger,
  onOpenWithdraw,
  onOpenTopUp,
  onOpenWeeklyDetail,
}: {
  driverName?: string;
  driverVehicle?: string;
  driverPlate?: string;
  bankSummary?: string;
  weeklyEarnRp?: number;
  availableRp: number;
  pendingRp: number;
  depositCodRp: number;
  ledger: DriverLedgerEntry[];
  onOpenWithdraw: () => void;
  onOpenTopUp: () => void;
  onOpenWeeklyDetail: () => void;
}) {
  const insets = useSafeAreaInsets();
  const maxRp = Math.max(1, ...WEEKLY_DRIVER_INCOME.map((d) => d.rp));

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 112 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.simpleHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.pageTitle}>Dompet PuroDriver</Text>
        <Text style={styles.pageSub}>
          {driverName} · {driverVehicle} {driverPlate}
        </Text>
      </View>

      <View style={styles.padBody}>
        {/* Card 1: Saldo Siap Tarik (Available) */}
        <LinearGradient
          colors={[t.colors.emeraldDark, t.colors.emerald]}
          style={styles.availCard}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.availLabel}>Saldo Siap Tarik (Available)</Text>
            <Ionicons name="shield-checkmark" size={18} color="#D1FADF" />
          </View>
          <Text style={styles.availAmount}>{formatRp(availableRp)}</Text>
          <View style={styles.bankChip}>
            <Ionicons name="business-outline" size={14} color="#D1FADF" />
            <Text style={styles.bankChipText}>{bankSummary}</Text>
          </View>
          <Pressable style={styles.goldBtn} onPress={onOpenWithdraw}>
            <Text style={styles.goldBtnText}>Tarik Saldo →</Text>
          </Pressable>
        </LinearGradient>

        {/* Card 2: Saldo Tertahan (Pending — Kliring H+1–H+2) */}
        <View style={styles.pendingCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Saldo Tertahan (Pending)</Text>
            <View style={styles.amberPill}>
              <Text style={styles.amberPillText}>Kliring H+1–H+2</Text>
            </View>
          </View>
          <Text style={styles.pendingVal}>{formatRp(pendingRp)}</Text>
          <Text style={styles.mutedSmall}>
            Hasil ongkir non-tunai (90%) cair H+1 s/d H+2 hari kerja (Senin–Jumat) mengikuti
            kliring bank Midtrans.
          </Text>
        </View>

        {/* Card 3: Saldo Deposit COD */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.cardTitle}>Saldo Deposit COD</Text>
              <Text style={styles.depositVal}>{formatRp(depositCodRp)}</Text>
            </View>
            <View
              style={[
                styles.codStatusPill,
                depositCodRp < 10000 && { backgroundColor: t.colors.dangerSoft },
              ]}
            >
              <Text
                style={[
                  styles.codStatusText,
                  depositCodRp < 10000 && { color: t.colors.danger },
                ]}
              >
                {depositCodRp >= 10000 ? 'COD Aktif (Min. Rp10rb)' : 'Deposit Kurang'}
              </Text>
            </View>
          </View>

          <Pressable style={styles.purpleBtn} onPress={onOpenTopUp}>
            <Ionicons name="add-circle-outline" size={17} color="#FFFFFF" />
            <Text style={styles.whiteBtnText}>Top-Up Deposit COD</Text>
          </Pressable>
        </View>

        {/* Weekly Earnings Mini Chart */}
        <Pressable style={styles.card} onPress={onOpenWeeklyDetail}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.mutedSmall}>Pendapatan Tercatat</Text>
              <Text style={styles.weekTotal}>{formatRp(weeklyEarnRp)}</Text>
            </View>
            <View style={styles.detailLinkPill}>
              <Text style={styles.detailLinkText}>Rincian ↗</Text>
            </View>
          </View>
          <Svg width="100%" height={116} viewBox="0 0 320 116">
            {WEEKLY_DRIVER_INCOME.map((d, i) => {
              const barH = d.rp > 0 ? Math.max(6, Math.round((d.rp / maxRp) * 68)) : 4;
              const x = 14 + i * 44;
              const y = 86 - barH;
              return (
                <React.Fragment key={d.day}>
                  <Rect
                    x={x}
                    y={y}
                    width="24"
                    height={barH}
                    rx="7"
                    fill={d.rp > 0 ? t.colors.emerald : t.colors.border}
                  />
                  <SvgText
                    x={x + 12}
                    y="106"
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
        </Pressable>

        {/* Recent Ledger */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mutasi Terbaru</Text>
          {ledger.length === 0 && (
            <Text style={styles.mutedSmall}>
              Belum ada mutasi saldo. Penghasilan 90% ongkir dan potongan COD akan tercatat otomatis
              di sini.
            </Text>
          )}
          {ledger.map((row) => {
            const neg = row.amountRp < 0;
            return (
              <View key={row.id} style={styles.ledgerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>{row.title}</Text>
                  <Text style={styles.mutedSmall}>{row.subtitle}</Text>
                </View>
                <Text
                  style={[
                    styles.ledgerAmt,
                    { color: neg ? t.colors.danger : t.colors.emeraldDark },
                  ]}
                >
                  {neg ? `−${formatRp(Math.abs(row.amountRp))}` : `+${formatRp(row.amountRp)}`}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 13: TARIK SALDO DRIVER (Stitch TarikSaldo.html)
 * ============================================================================ */
export function DriverWithdrawScreen({
  availableRp,
  bankLabel = 'Rekening Terdaftar',
  bankOwner = 'Mitra PuroDriver',
  onBack,
  onConfirmWithdraw,
}: {
  availableRp: number;
  bankLabel?: string;
  bankOwner?: string;
  onBack: () => void;
  onConfirmWithdraw: (amountRp: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [amtStr, setAmtStr] = useState(String(Math.min(availableRp, 100000)));
  const parsed = Number(amtStr.replace(/[^0-9]/g, '')) || 0;
  const valid = parsed >= 20000 && parsed <= availableRp;

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Tarik Saldo Driver</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[t.colors.emeraldDark, t.colors.emerald]}
          style={styles.miniBanner}
        >
          <View>
            <Text style={styles.availLabel}>Saldo Siap Tarik</Text>
            <Text style={styles.availAmountSm}>{formatRp(availableRp)}</Text>
          </View>
          <Text style={styles.availLabel}>BI-FAST Gratis</Text>
        </LinearGradient>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Nominal Penarikan</Text>
            <Text style={styles.mutedSmall}>Min. Rp20.000</Text>
          </View>
          <View style={styles.amountBox}>
            <Text style={styles.rpPrefix}>Rp</Text>
            <TextInput
              value={amtStr}
              onChangeText={(v) => setAmtStr(v.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              style={styles.amountInput}
            />
          </View>

          <View style={styles.quickRow}>
            {[50000, 100000].map((v) => (
              <Pressable
                key={v}
                style={styles.quickPill}
                onPress={() => setAmtStr(String(Math.min(v, availableRp)))}
              >
                <Text style={styles.quickPillText}>Rp{v / 1000}rb</Text>
              </Pressable>
            ))}
            <Pressable
              style={[styles.quickPill, { backgroundColor: t.colors.emeraldSoft }]}
              onPress={() => setAmtStr(String(availableRp))}
            >
              <Text style={[styles.quickPillText, { color: t.colors.emeraldDark }]}>Semua</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rekening Tujuan</Text>
          <View style={styles.bankRow}>
            <Ionicons name="business" size={20} color={t.colors.emeraldDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ledgerTitle}>{bankLabel}</Text>
              <Text style={styles.mutedSmall}>a.n. {bankOwner} · Terverifikasi</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.mutedSmall}>Biaya Admin Transfer</Text>
            <Text style={styles.freeText}>Rp0 (Gratis)</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.mutedSmall}>Estimasi Dana Masuk</Text>
            <Text style={styles.ledgerTitle}>Hari Kerja (BI-FAST)</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          disabled={!valid}
          style={[styles.emeraldBtn, !valid && { opacity: 0.45 }]}
          onPress={() => onConfirmWithdraw(parsed)}
        >
          <Text style={styles.whiteBtnText}>Tarik Saldo {formatRp(parsed)} Sekarang</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 14: TOP-UP DEPOSIT COD (Stitch TopUpDeposit.html)
 * ============================================================================ */
export function TopUpDepositScreen({
  depositCodRp,
  availableRp,
  onBack,
  onConfirmTopUp,
}: {
  depositCodRp: number;
  availableRp: number;
  onBack: () => void;
  onConfirmTopUp: (amountRp: number, source: 'QRIS' | 'AVAILABLE' | 'VA') => void;
}) {
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState(100000);
  const [method, setMethod] = useState<'QRIS' | 'AVAILABLE' | 'VA'>('QRIS');

  const canUseAvailable = method !== 'AVAILABLE' || availableRp >= amount;

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Top-Up Deposit COD</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.padBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.darkDepositBanner}>
          <View>
            <Text style={styles.availLabel}>Deposit COD Saat Ini</Text>
            <Text style={styles.availAmountSm}>{formatRp(depositCodRp)}</Text>
          </View>
          <View style={styles.amberPill}>
            <Text style={styles.amberPillText}>Agar COD tetap masuk</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pilih Nominal Isi Ulang</Text>
          <View style={styles.quickRow}>
            {[50000, 100000, 200000].map((v) => {
              const active = amount === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => setAmount(v)}
                  style={[styles.amtCard, active && styles.amtCardActive]}
                >
                  <Text style={[styles.amtCardText, active && { color: '#FFFFFF' }]}>
                    {formatRp(v)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Metode Pembayaran</Text>
          {(
            [
              ['QRIS', 'QRIS Instan', 'Scan dari GoPay, DANA, atau m-Banking', 'qr-code-outline'],
              [
                'AVAILABLE',
                'Potong Saldo Siap Tarik',
                `Tersedia ${formatRp(availableRp)} · Tanpa biaya`,
                'wallet-outline',
              ],
              ['VA', 'Virtual Account BRI / Mandiri', 'Konfirmasi otomatis 1–3 menit', 'business-outline'],
            ] as const
          ).map(([id, title, sub, icon]) => {
            const active = method === id;
            return (
              <Pressable
                key={id}
                onPress={() => setMethod(id)}
                style={[styles.methodRow, active && styles.methodRowActive]}
              >
                <Ionicons
                  name={icon}
                  size={20}
                  color={active ? t.colors.emeraldDark : t.colors.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>{title}</Text>
                  <Text style={styles.mutedSmall}>{sub}</Text>
                </View>
                <Ionicons
                  name={active ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={active ? t.colors.emeraldDark : t.colors.border}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          disabled={!canUseAvailable}
          style={[styles.emeraldBtn, !canUseAvailable && { opacity: 0.45 }]}
          onPress={() => onConfirmTopUp(amount, method)}
        >
          <Text style={styles.whiteBtnText}>Bayar Top-Up {formatRp(amount)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 15: DETAIL PENDAPATAN 7 HARI (Stitch DetailPendapatan.html)
 * ============================================================================ */
export function WeeklyEarningsDetailScreen({
  trips = [],
  onBack,
}: {
  trips?: TripRecord[];
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const totalEarnRp = trips.reduce((s, tr) => s + tr.netEarningRp, 0);
  const avgRp = trips.length > 0 ? Math.round(totalEarnRp / 7) : 0;
  const maxRp = Math.max(1, ...WEEKLY_DRIVER_INCOME.map((d) => d.rp));

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.forestInk} />
        </Pressable>
        <Text style={styles.topTitle}>Detail Pendapatan 7 Hari</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.padBody} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.mutedSmall}>Total Bersih Tercatat</Text>
          <Text style={styles.bigRev}>{formatRp(totalEarnRp)}</Text>
          <View style={styles.statsBadgeRow}>
            <View style={styles.codStatusPill}>
              <Text style={styles.codStatusText}>{trips.length} Antar</Text>
            </View>
            <View style={styles.amberPill}>
              <Text style={styles.amberPillText}>Rata-rata {formatRp(avgRp)}/hr</Text>
            </View>
          </View>

          <Svg width="100%" height={148} viewBox="0 0 320 148">
            {WEEKLY_DRIVER_INCOME.map((d, i) => {
              const barH = d.rp > 0 ? Math.max(6, Math.round((d.rp / maxRp) * 84)) : 4;
              const x = 14 + i * 44;
              const y = 114 - barH;
              return (
                <React.Fragment key={d.day}>
                  <SvgText
                    x={x + 12}
                    y={y - 6}
                    fontSize="8.5"
                    fontWeight="700"
                    fill={t.colors.forestInk}
                    textAnchor="middle"
                  >
                    {d.short}
                  </SvgText>
                  <Rect
                    x={x}
                    y={y}
                    width="24"
                    height={barH}
                    rx="7"
                    fill={d.rp > 0 ? t.colors.emerald : t.colors.border}
                  />
                  <SvgText
                    x={x + 12}
                    y="134"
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
          <Text style={styles.cardTitle}>Rincian Pengantaran Selesai</Text>
          {trips.length === 0 ? (
            <Text style={styles.mutedSmall}>
              Belum ada pengantaran selesai. Rekap pendapatan akan otomatis muncul di sini setelah
              Anda menyelesaikan order.
            </Text>
          ) : (
            trips.map((tr) => (
              <View key={tr.id} style={styles.ledgerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>{tr.route}</Text>
                  <Text style={styles.mutedSmall}>
                    {tr.service} · {tr.timeLabel}
                  </Text>
                </View>
                <Text style={[styles.ledgerAmt, { color: t.colors.emeraldDark }]}>
                  {formatRp(tr.netEarningRp)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.bg },
  simpleHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  pageTitle: { fontSize: 20, fontWeight: '900', color: t.colors.forestInk },
  pageSub: { fontSize: 12, color: t.colors.textMuted, marginTop: 2 },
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
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  availCard: { borderRadius: t.radius.xxl, padding: 18, gap: 10, ...t.shadow.md },
  availLabel: { fontSize: 12.5, fontWeight: '700', color: '#D1FADF' },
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
  bankChipText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  goldBtn: {
    backgroundColor: t.colors.gold,
    borderRadius: t.radius.full,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  goldBtnText: { fontSize: 14.5, fontWeight: '900', color: t.colors.forestInk },
  pendingCard: {
    backgroundColor: t.colors.goldSoft,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderRadius: t.radius.xl,
    padding: 15,
    gap: 6,
  },
  amberPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  amberPillText: { fontSize: 11, fontWeight: '800', color: t.colors.amber },
  pendingVal: {
    fontSize: 24,
    fontWeight: '900',
    color: t.colors.forestInk,
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    gap: 11,
    ...t.shadow.sm,
  },
  cardTitle: { fontSize: 14.5, fontWeight: '800', color: t.colors.forestInk },
  mutedSmall: { fontSize: 12, color: t.colors.textMuted, lineHeight: 17 },
  depositVal: {
    fontSize: 22,
    fontWeight: '900',
    color: t.colors.forestInk,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  codStatusPill: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  codStatusText: { fontSize: 11, fontWeight: '800', color: t.colors.emeraldDark },
  purpleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: t.colors.purple,
    borderRadius: t.radius.full,
    paddingVertical: 12,
  },
  emeraldBtn: {
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  whiteBtnText: { fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  weekTotal: {
    fontSize: 20,
    fontWeight: '900',
    color: t.colors.forestInk,
    fontVariant: ['tabular-nums'],
  },
  detailLinkPill: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: t.radius.full,
  },
  detailLinkText: { fontSize: 11.5, fontWeight: '800', color: t.colors.emeraldDark },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.borderLight,
  },
  ledgerTitle: { fontSize: 13.5, fontWeight: '800', color: t.colors.forestInk },
  ledgerAmt: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  miniBanner: {
    borderRadius: t.radius.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  darkDepositBanner: {
    backgroundColor: t.colors.forestInk,
    borderRadius: t.radius.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  rpPrefix: { fontSize: 18, fontWeight: '800', color: t.colors.textMuted },
  amountInput: { flex: 1, fontSize: 24, fontWeight: '900', color: t.colors.forestInk },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickPill: {
    flex: 1,
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.full,
    paddingVertical: 9,
    alignItems: 'center',
  },
  quickPillText: { fontSize: 12.5, fontWeight: '800', color: t.colors.forestInk },
  amtCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: t.colors.border,
    borderRadius: t.radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: t.colors.bg,
  },
  amtCardActive: {
    backgroundColor: t.colors.emeraldDark,
    borderColor: t.colors.emeraldDark,
  },
  amtCardText: { fontSize: 13, fontWeight: '800', color: t.colors.forestInk },
  bankRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  divider: { height: 1, backgroundColor: t.colors.borderLight },
  freeText: { fontSize: 13, fontWeight: '800', color: t.colors.emeraldDark },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  methodRowActive: {
    borderColor: t.colors.emerald,
    backgroundColor: '#F4FBF7',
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
  bigRev: {
    fontSize: 28,
    fontWeight: '900',
    color: t.colors.forestInk,
    fontVariant: ['tabular-nums'],
  },
  statsBadgeRow: { flexDirection: 'row', gap: 8 },
});
