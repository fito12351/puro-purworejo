import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import type { OrderStatus } from '@puro/shared';

type MerchantTab = 'ORDERS' | 'CATALOG' | 'WALLET' | 'SUPPORT';
type OrderFilter = 'NEW' | 'PROCESS' | 'READY' | 'DONE';

interface MerchantOrder {
  id: string;
  code: string;
  customer: string;
  itemsSummary: string;
  fulfillment: 'DELIVERY' | 'SELF_PICKUP';
  payment: 'QRIS' | 'COD';
  grossRp: number;
  netRp: number;
  status: OrderStatus;
  pickupPin?: string;
  time: string;
  driverName?: string;
}

interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  priceRp: number;
  soldToday: number;
  available: boolean;
  imageUrl: string;
}

interface LedgerEntry {
  id: string;
  title: string;
  date: string;
  amountRp: number;
  bucket: 'PENDING' | 'AVAILABLE' | 'WITHDRAW';
}

const C = {
  purple: '#6D3BB3',
  purpleDark: '#4D2586',
  purpleLight: '#F3ECFC',
  green: '#168A52',
  greenLight: '#E8F6EE',
  gold: '#F5B82E',
  goldLight: '#FEF7E0',
  danger: '#E11D48',
  dangerLight: '#FFE4E6',
  bg: '#F7F6FA',
  surface: '#FFFFFF',
  ink: '#101828',
  text: '#1D2939',
  muted: '#667085',
  border: '#E4E7EC',
  borderLight: '#F0F1F5',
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

const INITIAL_ORDERS: MerchantOrder[] = [
  {
    id: 'o1',
    code: 'PURO-0049',
    customer: 'Rina Wijaya',
    itemsSummary: '2× Nasi Goreng Kampung, 2× Dawet Ireng',
    fulfillment: 'DELIVERY',
    payment: 'QRIS',
    grossRp: 56000,
    netRp: 53200,
    status: 'WAITING_MERCHANT',
    time: 'Baru saja',
    driverName: 'Mencari driver terdekat...',
  },
  {
    id: 'o2',
    code: 'PURO-0048',
    customer: 'Fito Pratama',
    itemsSummary: '1× Paket Hemat Nasgor + Dawet',
    fulfillment: 'SELF_PICKUP',
    payment: 'QRIS',
    grossRp: 26000,
    netRp: 24700,
    status: 'READY_FOR_PICKUP',
    pickupPin: '4829',
    time: '6 mnt lalu',
  },
  {
    id: 'o3',
    code: 'PURO-0046',
    customer: 'Bagus Santoso',
    itemsSummary: '3× Dawet Ireng Purworejo Asli',
    fulfillment: 'DELIVERY',
    payment: 'COD',
    grossRp: 30000,
    netRp: 28500,
    status: 'MERCHANT_PREPARING',
    time: '12 mnt lalu',
    driverName: 'Budi Santoso (AA 4512 CL)',
  },
  {
    id: 'o4',
    code: 'PURO-0041',
    customer: 'Dewi Lestari',
    itemsSummary: '2× Nasi Goreng Kampung',
    fulfillment: 'DELIVERY',
    payment: 'QRIS',
    grossRp: 36000,
    netRp: 34200,
    status: 'COMPLETED',
    time: '08:40',
    driverName: 'Slamet Riyadi',
  },
];

const INITIAL_CATALOG: CatalogProduct[] = [
  {
    id: 'c1',
    name: 'Nasi Goreng Kampung Telur',
    category: 'Makanan Berat',
    priceRp: 18000,
    soldToday: 14,
    available: true,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c2',
    name: 'Dawet Ireng Purworejo Asli',
    category: 'Minuman Khas',
    priceRp: 10000,
    soldToday: 23,
    available: true,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c3',
    name: 'Paket Hemat Nasgor + Dawet',
    category: 'Bundling',
    priceRp: 26000,
    soldToday: 9,
    available: true,
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c4',
    name: 'Bakmi Jawa Godhog',
    category: 'Makanan Berat',
    priceRp: 19000,
    soldToday: 4,
    available: false,
    imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=300&q=80',
  },
];

const WEEKLY_SALES = [
  { day: 'Sen', value: 290 },
  { day: 'Sel', value: 340 },
  { day: 'Rab', value: 310 },
  { day: 'Kam', value: 420 },
  { day: 'Jum', value: 510 },
  { day: 'Sab', value: 620 },
  { day: 'Min', value: 485 },
];

function MerchantAppShell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<MerchantTab>('ORDERS');
  const [isOpen, setIsOpen] = useState(true);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('NEW');
  const [orders, setOrders] = useState<MerchantOrder[]>(INITIAL_ORDERS);
  const [catalog, setCatalog] = useState<CatalogProduct[]>(INITIAL_CATALOG);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [pendingBalanceRp, setPendingBalanceRp] = useState(142500);
  const [availableBalanceRp, setAvailableBalanceRp] = useState(285000);
  const [ledger, setLedger] = useState<LedgerEntry[]>([
    { id: 'l1', title: 'Order #PURO-0041 (95% Bersih)', date: 'Hari ini · 08:45', amountRp: 34200, bucket: 'PENDING' },
    { id: 'l2', title: 'Kliring Midtrans Batch #SB-1229', date: 'Kemarin · 14:10', amountRp: 285000, bucket: 'AVAILABLE' },
    { id: 'l3', title: 'Tarik Saldo ke BRI ****4812', date: '28 Des · 16:00', amountRp: -220000, bucket: 'WITHDRAW' },
  ]);

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuPrice, setNewMenuPrice] = useState('');

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('285000');
  const [selectedBank, setSelectedBank] = useState('BRI · 3049-01-0218-53-4 (Siti Aminah)');

  const [csMessages, setCsMessages] = useState([
    { id: 'm1', from: 'CS', text: 'Halo Bu Siti! Ada kendala pesanan, driver, atau pencairan kliring Midtrans yang bisa kami bantu?', time: '09:05' },
  ]);
  const [csDraft, setCsDraft] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === 'NEW') return o.status === 'WAITING_MERCHANT';
      if (orderFilter === 'PROCESS') return o.status === 'MERCHANT_PREPARING';
      if (orderFilter === 'READY') return o.status === 'READY_FOR_PICKUP';
      return o.status === 'COMPLETED' || o.status === 'CANCELLED';
    });
  }, [orderFilter, orders]);

  const counts = useMemo(
    () => ({
      NEW: orders.filter((o) => o.status === 'WAITING_MERCHANT').length,
      PROCESS: orders.filter((o) => o.status === 'MERCHANT_PREPARING').length,
      READY: orders.filter((o) => o.status === 'READY_FOR_PICKUP').length,
      DONE: orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED').length,
    }),
    [orders],
  );

  const updateOrderStatus = (id: string, nextStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o)),
    );
    if (nextStatus === 'COMPLETED') {
      const target = orders.find((o) => o.id === id);
      if (target) {
        setPendingBalanceRp((v) => v + target.netRp);
        setLedger((prev) => [
          {
            id: `l-${Date.now()}`,
            title: `Order #${target.code} (95% Bersih)`,
            date: 'Baru saja',
            amountRp: target.netRp,
            bucket: 'PENDING',
          },
          ...prev,
        ]);
      }
    }
  };

  const simulateIncomingOrder = () => {
    const num = Math.floor(50 + Math.random() * 49);
    const nextOrder: MerchantOrder = {
      id: `o-${Date.now()}`,
      code: `PURO-00${num}`,
      customer: 'Arif Nugroho',
      itemsSummary: '1× Nasi Goreng Kampung, 1× Dawet Ireng',
      fulfillment: 'DELIVERY',
      payment: 'QRIS',
      grossRp: 28000,
      netRp: 26600,
      status: 'WAITING_MERCHANT',
      time: 'Baru masuk',
      driverName: 'Auto-Offer 30 dtk aktif',
    };
    setOrders((prev) => [nextOrder, ...prev]);
    setOrderFilter('NEW');
  };

  const handleWithdraw = () => {
    const nominal = parseInt(withdrawAmount.replace(/\D/g, ''), 10) || 0;
    if (nominal < 20000 || nominal > availableBalanceRp) {
      Alert.alert('Nominal tidak valid', 'Minimal Rp20.000 dan tidak melebihi Saldo Siap Tarik.');
      return;
    }
    setAvailableBalanceRp((v) => v - nominal);
    setLedger((prev) => [
      {
        id: `w-${Date.now()}`,
        title: `Ajuan Tarik Saldo (${selectedBank.split(' ')[0]})`,
        date: 'Baru saja',
        amountRp: -nominal,
        bucket: 'WITHDRAW',
      },
      ...prev,
    ]);
    setWithdrawOpen(false);
    Alert.alert('Pengajuan Berhasil', `Penarikan ${rp(nominal)} masuk antrean transfer hari kerja.`);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Clean Purple Gradient Store Header */}
      <LinearGradient
        colors={['#4D2586', '#6D3BB3']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}
      >
        <View style={styles.headerTop}>
          <View style={styles.storeIdentity}>
            <View style={styles.storeAvatar}>
              <Ionicons name="storefront" size={20} color={C.purpleDark} />
            </View>
            <View>
              <Text style={styles.storeName}>Warung Bu Siti</Text>
              <Text style={styles.storeSub}>PuroMitra · Komisi 5% · Alun-Alun</Text>
            </View>
          </View>
          <Pressable
            style={[styles.openToggle, isOpen ? styles.openToggleOn : styles.openToggleOff]}
            onPress={() => setIsOpen((v) => !v)}
          >
            <View style={[styles.statusDot, { backgroundColor: isOpen ? '#4ADE80' : '#FDA4AF' }]} />
            <Text style={styles.openToggleText}>{isOpen ? 'Buka' : 'Tutup'}</Text>
          </Pressable>
        </View>

        {/* Compact Today KPI Bar */}
        <View style={styles.kpiBar}>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Omzet Hari Ini</Text>
            <Text style={styles.kpiVal}>Rp485.000</Text>
          </View>
          <View style={styles.kpiSep} />
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Order Masuk</Text>
            <Text style={styles.kpiVal}>{orders.length} Pesanan</Text>
          </View>
          <View style={styles.kpiSep} />
          <View style={styles.kpiCell}>
            <Text style={styles.kpiLbl}>Rating Toko</Text>
            <Text style={styles.kpiVal}>★ 4.9</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        {/* TAB 1: LIVE ORDER QUEUE */}
        {tab === 'ORDERS' && (
          <>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Antrean Pesanan</Text>
              <Pressable style={styles.simSmallBtn} onPress={simulateIncomingOrder}>
                <Ionicons name="add-circle-outline" size={14} color={C.purple} />
                <Text style={styles.simSmallText}>Simulasi Order</Text>
              </Pressable>
            </View>

            <View style={styles.filterRow}>
              {(
                [
                  ['NEW', `Baru (${counts.NEW})`],
                  ['PROCESS', `Masak (${counts.PROCESS})`],
                  ['READY', `Siap (${counts.READY})`],
                  ['DONE', `Selesai (${counts.DONE})`],
                ] as const
              ).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setOrderFilter(key)}
                  style={[styles.filterBtn, orderFilter === key && styles.filterBtnActive]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      orderFilter === key && styles.filterTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {filteredOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={28} color={C.muted} />
                <Text style={styles.emptyText}>Belum ada pesanan di tab ini.</Text>
              </View>
            ) : (
              filteredOrders.map((o) => (
                <View key={o.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowGap6}>
                      <Text style={styles.orderCode}>{o.code}</Text>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor:
                              o.fulfillment === 'SELF_PICKUP' ? C.purpleLight : C.greenLight,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            {
                              color:
                                o.fulfillment === 'SELF_PICKUP' ? C.purpleDark : C.green,
                            },
                          ]}
                        >
                          {o.fulfillment === 'SELF_PICKUP' ? 'Self-Pickup' : 'Antar Driver'}
                        </Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: C.goldLight }]}>
                        <Text style={[styles.badgeText, { color: '#92400E' }]}>
                          {o.payment}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.mutedSmall}>{o.time}</Text>
                  </View>

                  <Text style={styles.customerName}>{o.customer}</Text>
                  <Text style={styles.itemsText}>{o.itemsSummary}</Text>

                  <View style={styles.payoutRow}>
                    <Text style={styles.mutedSmall}>
                      {o.driverName ? `Driver: ${o.driverName}` : 'Diambil pembeli di warung'}
                    </Text>
                    <Text style={styles.netPrice}>Bersih {rp(o.netRp)}</Text>
                  </View>

                  {o.status === 'WAITING_MERCHANT' && (
                    <View style={styles.actionRow}>
                      <Pressable
                        style={styles.btnGhost}
                        onPress={() => updateOrderStatus(o.id, 'CANCELLED')}
                      >
                        <Text style={styles.btnGhostText}>Tolak</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.btnPrimary, { flex: 1 }]}
                        onPress={() => updateOrderStatus(o.id, 'MERCHANT_PREPARING')}
                      >
                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                        <Text style={styles.btnPrimaryText}>Terima &amp; Masak</Text>
                      </Pressable>
                    </View>
                  )}

                  {o.status === 'MERCHANT_PREPARING' && (
                    <Pressable
                      style={[styles.btnPrimary, { backgroundColor: C.purple }]}
                      onPress={() => updateOrderStatus(o.id, 'READY_FOR_PICKUP')}
                    >
                      <Ionicons name="bag-check-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.btnPrimaryText}>Tandai Pesanan Siap</Text>
                    </Pressable>
                  )}

                  {o.status === 'READY_FOR_PICKUP' && (
                    <View style={styles.pinBox}>
                      {o.fulfillment === 'SELF_PICKUP' ? (
                        <>
                          <Text style={styles.pinHint}>
                            Masukkan PIN 4-digit dari Pembeli (Sandbox PIN: {o.pickupPin})
                          </Text>
                          <View style={styles.actionRow}>
                            <TextInput
                              value={pinInputs[o.id] ?? ''}
                              onChangeText={(txt) =>
                                setPinInputs((prev) => ({ ...prev, [o.id]: txt }))
                              }
                              placeholder="4829"
                              keyboardType="number-pad"
                              maxLength={4}
                              style={styles.pinInput}
                            />
                            <Pressable
                              style={[styles.btnPrimary, { flex: 1 }]}
                              onPress={() => {
                                if ((pinInputs[o.id] ?? '') === (o.pickupPin ?? '4829')) {
                                  updateOrderStatus(o.id, 'COMPLETED');
                                } else {
                                  Alert.alert('PIN Belum Sesuai', 'Masukkan PIN 4829 untuk simulasi serah terima.');
                                }
                              }}
                            >
                              <Text style={styles.btnPrimaryText}>Verifikasi PIN</Text>
                            </Pressable>
                          </View>
                        </>
                      ) : (
                        <Pressable
                          style={styles.btnPrimary}
                          onPress={() => updateOrderStatus(o.id, 'COMPLETED')}
                        >
                          <Text style={styles.btnPrimaryText}>Serahkan ke Driver &amp; Selesai</Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              ))
            )}
          </>
        )}

        {/* TAB 2: CATALOG & STOCK */}
        {tab === 'CATALOG' && (
          <>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Katalog Menu ({catalog.length})</Text>
              <Pressable style={styles.btnSmallPurple} onPress={() => setAddMenuOpen(true)}>
                <Ionicons name="add" size={15} color="#FFFFFF" />
                <Text style={styles.btnSmallPurpleText}>Tambah Menu</Text>
              </Pressable>
            </View>

            {catalog.map((item) => (
              <View key={item.id} style={styles.catalogCard}>
                <Image source={{ uri: item.imageUrl }} style={styles.catalogImg} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.catalogName}>{item.name}</Text>
                  <Text style={styles.mutedSmall}>
                    {item.category} · Terjual {item.soldToday} hari ini
                  </Text>
                  <Text style={styles.catalogPrice}>{rp(item.priceRp)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Switch
                    value={item.available}
                    onValueChange={(val) =>
                      setCatalog((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, available: val } : c)),
                      )
                    }
                    trackColor={{ false: '#D0D5DD', true: '#BBF7D0' }}
                    thumbColor={item.available ? C.green : '#98A2B3'}
                  />
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '700',
                      color: item.available ? C.green : C.muted,
                    }}
                  >
                    {item.available ? 'Tersedia' : 'Habis'}
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}

        {/* TAB 3: WALLET & 7-DAY CHART */}
        {tab === 'WALLET' && (
          <>
            <Text style={styles.sectionTitle}>Dompet &amp; Grafik Penjualan</Text>

            <View style={styles.walletGrid}>
              <View style={[styles.walletCard, { borderTopColor: C.purple }]}>
                <Text style={styles.walletLabel}>Saldo Tertahan (Pending)</Text>
                <Text style={styles.walletBig}>{rp(pendingBalanceRp)}</Text>
                <Text style={styles.walletSub}>Kliring Midtrans H+1–H+2 kerja</Text>
              </View>

              <View style={[styles.walletCard, { borderTopColor: C.green }]}>
                <Text style={styles.walletLabel}>Saldo Siap Tarik (Available)</Text>
                <Text style={styles.walletBig}>{rp(availableBalanceRp)}</Text>
                <Pressable
                  style={[styles.btnPrimary, { marginTop: 8 }]}
                  onPress={() => {
                    setWithdrawAmount(String(availableBalanceRp));
                    setWithdrawOpen(true);
                  }}
                >
                  <Ionicons name="wallet-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.btnPrimaryText}>Tarik ke Rekening Bank</Text>
                </Pressable>
              </View>
            </View>

            {/* 7-Day Sales Bar Chart */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.customerName}>Grafik Omzet 7 Hari Terakhir</Text>
                <Text style={styles.greenTag}>+18,4% minggu ini</Text>
              </View>
              <Svg width="100%" height={140} viewBox="0 0 320 140">
                {WEEKLY_SALES.map((d, i) => {
                  const maxVal = 650;
                  const barH = Math.round((d.value / maxVal) * 90);
                  const x = 14 + i * 44;
                  const y = 108 - barH;
                  const isPeak = d.day === 'Sab';
                  return (
                    <React.Fragment key={d.day}>
                      <Rect
                        x={x}
                        y={y}
                        width={26}
                        height={barH}
                        rx={7}
                        fill={isPeak ? C.purple : '#C9B3E8'}
                      />
                      <SvgText
                        x={x + 13}
                        y={128}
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

            {/* Immutable Ledger History */}
            <View style={styles.card}>
              <Text style={styles.customerName}>Mutasi Buku Besar (Immutable)</Text>
              {ledger.map((l) => (
                <View key={l.id} style={styles.ledgerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ledgerTitle}>{l.title}</Text>
                    <Text style={styles.mutedSmall}>{l.date}</Text>
                  </View>
                  <Text
                    style={[
                      styles.ledgerAmount,
                      { color: l.amountRp < 0 ? C.danger : C.green },
                    ]}
                  >
                    {l.amountRp > 0 ? `+${rp(l.amountRp)}` : `-${rp(Math.abs(l.amountRp))}`}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* TAB 4: SUPPORT & STORE SETTINGS */}
        {tab === 'SUPPORT' && (
          <>
            <Text style={styles.sectionTitle}>Pusat Bantuan PuroMitra</Text>
            <View style={styles.card}>
              <Text style={styles.customerName}>Live Chat CS PuroMitra (08.00 – 21.00)</Text>
              {csMessages.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.bubble,
                    m.from === 'ME' ? styles.bubbleMe : styles.bubbleCs,
                  ]}
                >
                  <Text style={[styles.bubbleTxt, m.from === 'ME' && { color: '#FFFFFF' }]}>
                    {m.text}
                  </Text>
                  <Text style={[styles.mutedSmall, m.from === 'ME' && { color: '#E9D5FF' }]}>
                    {m.time}
                  </Text>
                </View>
              ))}
              <View style={styles.actionRow}>
                <TextInput
                  value={csDraft}
                  onChangeText={setCsDraft}
                  placeholder="Tulis kendala ke CS..."
                  style={[styles.pinInput, { flex: 1 }]}
                />
                <Pressable
                  style={styles.btnSmallPurple}
                  onPress={() => {
                    if (!csDraft.trim()) return;
                    const txt = csDraft.trim();
                    setCsDraft('');
                    setCsMessages((prev) => [
                      ...prev,
                      { id: `u-${Date.now()}`, from: 'ME', text: txt, time: 'Baru saja' },
                      {
                        id: `c-${Date.now() + 1}`,
                        from: 'CS',
                        text: 'Siap Bu Siti, tiket mitra sudah diteruskan ke Admin Purworejo. Kami bantu segera!',
                        time: 'Baru saja',
                      },
                    ]);
                  }}
                >
                  <Ionicons name="send" size={15} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            <View style={[styles.card, { borderColor: '#FECDD3', backgroundColor: '#FFF5F6' }]}>
              <Text style={[styles.customerName, { color: C.danger }]}>
                Hapus Akun PuroMitra (Kepatuhan Google Play)
              </Text>
              <Text style={styles.mutedSmall}>
                Pastikan Saldo Tertahan &amp; Siap Tarik sudah Rp0 sebelum mengajukan penghapusan akun.
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Clean Bottom Tab Bar */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {(
          [
            { key: 'ORDERS' as MerchantTab, label: 'Pesanan', icon: 'receipt' as const, badge: counts.NEW },
            { key: 'CATALOG' as MerchantTab, label: 'Menu', icon: 'fast-food' as const, badge: 0 },
            { key: 'WALLET' as MerchantTab, label: 'Dompet', icon: 'wallet' as const, badge: 0 },
            { key: 'SUPPORT' as MerchantTab, label: 'Bantuan', icon: 'headset' as const, badge: 0 },
          ]
        ).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} style={styles.tabItem} onPress={() => setTab(t.key)}>
              <View style={{ position: 'relative' }}>
                <Ionicons
                  name={t.icon}
                  size={21}
                  color={active ? C.purple : C.muted}
                />
                {t.badge > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{t.badge}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Add Menu Modal */}
      <Modal visible={addMenuOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Tambah Menu Baru</Text>
              <Pressable onPress={() => setAddMenuOpen(false)}>
                <Ionicons name="close" size={22} color={C.ink} />
              </Pressable>
            </View>
            <TextInput
              value={newMenuName}
              onChangeText={setNewMenuName}
              placeholder="Nama menu (cth: Soto Sapi Purworejo)"
              style={styles.pinInput}
            />
            <TextInput
              value={newMenuPrice}
              onChangeText={setNewMenuPrice}
              placeholder="Harga Rupiah (cth: 17000)"
              keyboardType="number-pad"
              style={styles.pinInput}
            />
            <Pressable
              style={[styles.btnPrimary, { backgroundColor: C.purple }]}
              onPress={() => {
                const priceRp = parseInt(newMenuPrice.replace(/\D/g, ''), 10) || 15000;
                if (!newMenuName.trim()) return;
                setCatalog((prev) => [
                  {
                    id: `c-${Date.now()}`,
                    name: newMenuName.trim(),
                    category: 'Menu Baru',
                    priceRp,
                    soldToday: 0,
                    available: true,
                    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=300&q=80',
                  },
                  ...prev,
                ]);
                setNewMenuName('');
                setNewMenuPrice('');
                setAddMenuOpen(false);
              }}
            >
              <Text style={styles.btnPrimaryText}>Simpan Menu ke Katalog</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Withdraw Modal */}
      <Modal visible={withdrawOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Ajukan Penarikan Saldo</Text>
              <Pressable onPress={() => setWithdrawOpen(false)}>
                <Ionicons name="close" size={22} color={C.ink} />
              </Pressable>
            </View>
            <Text style={styles.mutedSmall}>
              Saldo siap tarik: {rp(availableBalanceRp)} · Minimal tarik Rp20.000
            </Text>
            <TextInput
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              keyboardType="number-pad"
              placeholder="Nominal penarikan"
              style={styles.pinInput}
            />
            <Pressable
              style={styles.bankBox}
              onPress={() =>
                setSelectedBank((b) =>
                  b.startsWith('BRI')
                    ? 'BPD Jateng · 2-034-1129-0 (Siti Aminah)'
                    : 'BRI · 3049-01-0218-53-4 (Siti Aminah)',
                )
              }
            >
              <Ionicons name="business-outline" size={18} color={C.purple} />
              <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: C.ink }}>
                {selectedBank}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.purple }}>Ganti</Text>
            </Pressable>
            <Pressable style={styles.btnPrimary} onPress={handleWithdraw}>
              <Text style={styles.btnPrimaryText}>Konfirmasi Tarik Saldo</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function MerchantApp() {
  return (
    <SafeAreaProvider>
      <MerchantAppShell />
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
  storeIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  storeAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  storeSub: { fontSize: 11.5, color: '#E9D5FF', marginTop: 1 },
  openToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  openToggleOn: { backgroundColor: 'rgba(255,255,255,0.18)' },
  openToggleOff: { backgroundColor: 'rgba(225,29,72,0.85)' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  openToggleText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  kpiBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  kpiCell: { flex: 1, alignItems: 'center' },
  kpiLbl: { fontSize: 10.5, color: '#E9D5FF', fontWeight: '600' },
  kpiVal: { fontSize: 14.5, color: '#FFFFFF', fontWeight: '800', marginTop: 2 },
  kpiSep: { width: 1, backgroundColor: 'rgba(255,255,255,0.22)' },
  body: { padding: 16, gap: 12, paddingBottom: 96 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 16.5, fontWeight: '800', color: C.ink },
  simSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.purpleLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  simSmallText: { fontSize: 11.5, fontWeight: '800', color: C.purple },
  filterRow: { flexDirection: 'row', gap: 6 },
  filterBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  filterBtnActive: { backgroundColor: C.purple, borderColor: C.purple },
  filterText: { fontSize: 11.5, fontWeight: '700', color: C.muted },
  filterTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: C.borderLight,
    ...cardShadow,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 13, color: C.muted, fontWeight: '600' },
  orderCode: { fontSize: 13, fontWeight: '800', color: C.ink },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10.5, fontWeight: '800' },
  customerName: { fontSize: 14.5, fontWeight: '800', color: C.ink },
  itemsText: { fontSize: 13, color: C.text, lineHeight: 18 },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    paddingTop: 8,
  },
  mutedSmall: { fontSize: 11.5, color: C.muted },
  netPrice: { fontSize: 13.5, fontWeight: '800', color: C.green },
  actionRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.green,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  btnGhost: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: '#FFFFFF',
  },
  btnGhostText: { color: C.text, fontSize: 13, fontWeight: '700' },
  pinBox: { gap: 8, marginTop: 4 },
  pinHint: { fontSize: 11.5, fontWeight: '700', color: C.purpleDark },
  pinInput: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: C.ink,
    minWidth: 96,
  },
  btnSmallPurple: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.purple,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  btnSmallPurpleText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  catalogCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: C.borderLight,
    ...cardShadow,
  },
  catalogImg: { width: 64, height: 64, borderRadius: 10 },
  catalogName: { fontSize: 14, fontWeight: '800', color: C.ink },
  catalogPrice: { fontSize: 13.5, fontWeight: '800', color: C.purple, marginTop: 3 },
  walletGrid: { gap: 10 },
  walletCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.borderLight,
    borderTopWidth: 4,
    gap: 4,
    ...cardShadow,
  },
  walletLabel: { fontSize: 12, fontWeight: '700', color: C.muted },
  walletBig: { fontSize: 24, fontWeight: '800', color: C.ink },
  walletSub: { fontSize: 11.5, color: C.muted },
  greenTag: {
    fontSize: 11,
    fontWeight: '800',
    color: C.green,
    backgroundColor: C.greenLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  ledgerTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  ledgerAmount: { fontSize: 13.5, fontWeight: '800' },
  bubble: { padding: 10, borderRadius: 12, maxWidth: '85%' },
  bubbleCs: { alignSelf: 'flex-start', backgroundColor: C.bg },
  bubbleMe: { alignSelf: 'flex-end', backgroundColor: C.purple },
  bubbleTxt: { fontSize: 13, color: C.ink, lineHeight: 18 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    paddingTop: 9,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 10.5, fontWeight: '600', color: C.muted },
  tabLabelActive: { color: C.purple, fontWeight: '800' },
  tabBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' },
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
    gap: 12,
  },
  bankBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.purpleLight,
    padding: 12,
    borderRadius: 10,
  },
});
