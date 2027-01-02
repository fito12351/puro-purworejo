import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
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
import type { CatalogProduct, MerchantOrder } from '../data/merchantData';
import { SoftyPressable, SoftyPulseDot } from '../components/SoftyMotion';
import { formatRp, merchantTheme as t } from '../theme';

/* ============================================================================
 * SCREEN 1: DASHBOARD PESANAN (Stitch DashboardPesanan.html)
 * ============================================================================ */
type OrderTabKey = 'NEW' | 'PREPARING' | 'READY' | 'DONE';
const REJECT_REASONS = ['Stok menu habis', 'Warung sedang antre penuh', 'Tutup lebih awal'] as const;

export function DashboardOrdersScreen({
  storeOpen,
  storeName = 'PuroMitra Live',
  storeDistrict = 'Purworejo Kota',
  storeRating = 4.9,
  orders,
  unreadNotif,
  onToggleStore,
  onOpenNotifications,
  onOpenReports,
  onOpenOrderDetail,
  onAcceptOrder,
  onRejectOrder,
  onMarkReady,
}: {
  storeOpen: boolean;
  storeName?: string;
  storeDistrict?: string;
  storeRating?: number;
  orders: MerchantOrder[];
  unreadNotif: number;
  onToggleStore: (next: boolean) => void;
  onOpenNotifications: () => void;
  onOpenReports: () => void;
  onOpenOrderDetail: (order: MerchantOrder) => void;
  onAcceptOrder: (orderId: string) => void;
  onRejectOrder: (orderId: string, reason: string) => void;
  onMarkReady: (orderId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<OrderTabKey>('NEW');
  const [rejectTarget, setRejectTarget] = useState<MerchantOrder | null>(null);

  const isReadyOrDelivering = (status: string) =>
    status === 'READY_FOR_PICKUP' ||
    status === 'SEARCHING_DRIVER' ||
    status === 'NEEDS_ADMIN_DISPATCH' ||
    status === 'DRIVER_ASSIGNED' ||
    status === 'DRIVER_AT_PICKUP' ||
    status === 'ON_DELIVERY';

  const counts = useMemo(
    () => ({
      NEW: orders.filter((o) => o.status === 'WAITING_MERCHANT').length,
      PREPARING: orders.filter((o) => o.status === 'MERCHANT_PREPARING').length,
      READY: orders.filter((o) => isReadyOrDelivering(o.status)).length,
      DONE: orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED').length,
    }),
    [orders],
  );

  const filtered = useMemo(() => {
    if (filter === 'NEW') {
      return orders.filter((o) => o.status === 'WAITING_MERCHANT');
    }
    if (filter === 'PREPARING') return orders.filter((o) => o.status === 'MERCHANT_PREPARING');
    if (filter === 'READY') return orders.filter((o) => isReadyOrDelivering(o.status));
    return orders.filter((o) => o.status === 'COMPLETED' || o.status === 'CANCELLED');
  }, [filter, orders]);

  const completedNetRp = useMemo(
    () => orders.filter((o) => o.status === 'COMPLETED').reduce((sum, o) => sum + o.netRp, 0),
    [orders],
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 108 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Curved Royal Manggis Purple Header */}
      <LinearGradient
        colors={[t.colors.purpleDark, t.colors.purple]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroHeader, { paddingTop: Math.max(insets.top, 14) + 8 }]}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.storeIdentity}>
            <View style={styles.storeAvatar}>
              <Ionicons name="storefront" size={20} color={t.colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Text style={styles.storeName} numberOfLines={1}>{storeName}</Text>
                {storeOpen && <SoftyPulseDot color="#4ADE80" size={8} />}
              </View>
              <Text style={styles.storeSub}>{storeDistrict} · Komisi 5%</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <SoftyPressable style={styles.headerIconBtn} onPress={onOpenReports}>
              <Ionicons name="bar-chart-outline" size={19} color="#FFFFFF" />
            </SoftyPressable>
            <SoftyPressable style={styles.headerIconBtn} onPress={onOpenNotifications}>
              <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
              {unreadNotif > 0 && <View style={styles.notifDot} />}
            </SoftyPressable>
          </View>
        </View>

        {/* 3-Stat Compact Strip */}
        <View style={styles.statsStrip}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Pesanan</Text>
            <Text style={styles.statVal}>{orders.length}</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Omzet Selesai</Text>
            <Text style={styles.statVal}>{formatRp(completedNetRp)}</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Rating</Text>
            <View style={styles.ratingStatRow}>
              <Ionicons name="star" size={13} color={t.colors.gold} />
              <Text style={styles.statVal}>{storeRating.toFixed(1)}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* Overlapping Elevated Store Status Switch Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusLeft}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: storeOpen ? t.colors.emerald : t.colors.danger },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.statusTitle}>
                {storeOpen
                  ? 'TOKO BUKA · Menerima Pesanan'
                  : 'TOKO TUTUP · Tidak Tampil di Puro'}
              </Text>
              <Text style={styles.statusSub}>Jam operasional 08.00 – 21.30 WIB</Text>
            </View>
          </View>
          <Switch
            value={storeOpen}
            onValueChange={onToggleStore}
            trackColor={{ false: t.colors.border, true: t.colors.emerald }}
          />
        </View>

        {/* Horizontal Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {(
            [
              ['NEW', `Baru Masuk (${counts.NEW})`],
              ['PREPARING', `Disiapkan (${counts.PREPARING})`],
              ['READY', `Siap / Diantar (${counts.READY})`],
              ['DONE', `Selesai (${counts.DONE})`],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Orders Feed */}
        <View style={styles.ordersList}>
          {filtered.length === 0 && (
            <View style={[styles.orderCard, { alignItems: 'center', paddingVertical: 28, gap: 6 }]}>
              <Ionicons name="receipt-outline" size={30} color={t.colors.textMuted} />
              <Text style={styles.orderTitle}>Belum ada pesanan di tab ini</Text>
              <Text style={[styles.orderItems, { textAlign: 'center' }]}>
                Pastikan status toko BUKA dan katalog menu aktif agar pembeli Puro dapat memesan.
              </Text>
            </View>
          )}
          {filtered.map((order) => {
            const isIncoming = order.status === 'WAITING_MERCHANT';
            const isReadyPickup =
              order.status === 'READY_FOR_PICKUP' && order.fulfillment === 'SELF_PICKUP';

            return (
              <Pressable
                key={order.id}
                style={[
                  styles.orderCard,
                  isIncoming && styles.orderCardIncoming,
                ]}
                onPress={() => onOpenOrderDetail(order)}
              >
                <View style={styles.orderTopRow}>
                  <View
                    style={[
                      styles.orderStatusTag,
                      isIncoming
                        ? { backgroundColor: t.colors.goldSoft }
                        : order.fulfillment === 'SELF_PICKUP'
                          ? { backgroundColor: t.colors.purpleSoft }
                          : { backgroundColor: t.colors.emeraldSoft },
                    ]}
                  >
                    <Ionicons
                      name={
                        isIncoming
                          ? 'notifications'
                          : order.fulfillment === 'SELF_PICKUP'
                            ? 'storefront'
                            : 'bicycle'
                      }
                      size={12}
                      color={
                        isIncoming
                          ? t.colors.amber
                          : order.fulfillment === 'SELF_PICKUP'
                            ? t.colors.purple
                            : t.colors.emeraldDark
                      }
                    />
                    <Text
                      style={[
                        styles.orderStatusTagText,
                        {
                          color: isIncoming
                            ? t.colors.amber
                            : order.fulfillment === 'SELF_PICKUP'
                              ? t.colors.purple
                              : t.colors.emeraldDark,
                        },
                      ]}
                    >
                      {isIncoming
                        ? 'BARU MASUK'
                        : order.fulfillment === 'SELF_PICKUP'
                          ? 'Self-Pickup'
                          : 'Antar Driver'}
                    </Text>
                  </View>
                  <Text style={styles.orderTime}>{order.time}</Text>
                </View>

                <Text style={styles.orderTitle}>
                  {order.code} · {order.customer}
                </Text>

                <View style={styles.metaPillsRow}>
                  <View style={styles.pillGreen}>
                    <Text style={styles.pillGreenText}>
                      {order.fulfillment === 'SELF_PICKUP' ? 'Ambil Sendiri' : 'Antar Driver'}
                    </Text>
                  </View>
                  <View style={styles.pillBlue}>
                    <Text style={styles.pillBlueText}>
                      {order.payment === 'QRIS' ? 'Lunas QRIS' : 'Tunai COD'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.orderItems}>{order.itemsSummary}</Text>

                <View style={styles.netRow}>
                  <Text style={styles.grossText}>Kotor {formatRp(order.grossRp)}</Text>
                  <Text style={styles.netText}>Bersih (-5%) {formatRp(order.netRp)}</Text>
                </View>

                {/* Context Action Buttons */}
                {isIncoming && (
                  <View style={styles.actionRow}>
                    <Pressable
                      style={styles.rejectBtn}
                      onPress={() => setRejectTarget(order)}
                    >
                      <Text style={styles.rejectBtnText}>Tolak</Text>
                    </Pressable>
                    <Pressable
                      style={styles.acceptBtn}
                      onPress={() => onAcceptOrder(order.id)}
                    >
                      <Text style={styles.acceptBtnText}>Terima Pesanan</Text>
                    </Pressable>
                  </View>
                )}

                {order.status === 'MERCHANT_PREPARING' && (
                  <Pressable
                    style={styles.purpleFullBtn}
                    onPress={() => onMarkReady(order.id)}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                    <Text style={styles.acceptBtnText}>Tandai Pesanan Siap</Text>
                  </Pressable>
                )}

                {isReadyPickup && (
                  <Pressable
                    style={styles.goldFullBtn}
                    onPress={() => onOpenOrderDetail(order)}
                  >
                    <Ionicons name="keypad" size={16} color={t.colors.ink} />
                    <Text style={styles.goldFullBtnText}>Verifikasi PIN 4-Digit</Text>
                  </Pressable>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Reject Reason Modal (Mandatory per PRD) */}
      <Modal
        visible={rejectTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setRejectTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Pilih Alasan Tolak ({rejectTarget?.code})</Text>
            <Text style={styles.modalSub}>
              Menolak pesanan non-tunai otomatis memicu pengembalian dana ke pembeli.
            </Text>
            {REJECT_REASONS.map((r) => (
              <Pressable
                key={r}
                style={styles.reasonBtn}
                onPress={() => {
                  if (rejectTarget) onRejectOrder(rejectTarget.id, r);
                  setRejectTarget(null);
                }}
              >
                <Text style={styles.reasonText}>{r}</Text>
                <Ionicons name="chevron-forward" size={16} color={t.colors.textMuted} />
              </Pressable>
            ))}
            <Pressable style={styles.cancelModalBtn} onPress={() => setRejectTarget(null)}>
              <Text style={styles.cancelModalText}>Batal</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/* ============================================================================
 * SCREEN 2: DETAIL PESANAN & VERIFIKASI PIN 4-DIGIT (Stitch DetailPesanan.html)
 * ============================================================================ */
export function OrderDetailScreen({
  order,
  onBack,
  onOpenChat,
  onStartCall,
  onConfirmSelfPickupPin,
  onMarkReady,
}: {
  order: MerchantOrder;
  onBack: () => void;
  onOpenChat: () => void;
  onStartCall?: () => void;
  onConfirmSelfPickupPin: (orderId: string, pin: string) => void;
  onMarkReady: (orderId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [pinInput, setPinInput] = useState('');

  const handleVerifyPin = () => {
    const cleanPin = pinInput.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      Alert.alert('PIN Tidak Valid', 'Masukkan 4 digit PIN dari layar aplikasi Puro pembeli.');
      return;
    }
    onConfirmSelfPickupPin(order.id, cleanPin);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Detail Pesanan · {order.code}</Text>
        <View style={styles.statusMiniPill}>
          <Text style={styles.statusMiniPillText}>
            {order.status === 'READY_FOR_PICKUP' ? 'Siap Diambil' : order.status}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
        {/* Customer Card */}
        <View style={styles.card}>
          <View style={styles.custRow}>
            <View style={styles.custAvatar}>
              <Text style={styles.custInitials}>{order.customerInitials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.mutedTiny}>Pembeli</Text>
              <Text style={styles.custName}>{order.customer}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {onStartCall && (
                <Pressable style={[styles.chatPill, { backgroundColor: t.colors.emeraldDark }]} onPress={onStartCall}>
                  <Ionicons name="call" size={15} color="#FFFFFF" />
                  <Text style={styles.chatPillText}>Telp</Text>
                </Pressable>
              )}
              <Pressable style={styles.chatPill} onPress={onOpenChat}>
                <Ionicons name="chatbubble-ellipses" size={15} color="#FFFFFF" />
                <Text style={styles.chatPillText}>Chat</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoTile}>
              <Ionicons
                name={order.fulfillment === 'SELF_PICKUP' ? 'storefront' : 'bicycle'}
                size={16}
                color={t.colors.purple}
              />
              <View>
                <Text style={styles.mutedTiny}>Pengambilan</Text>
                <Text style={styles.infoTileVal}>
                  {order.fulfillment === 'SELF_PICKUP' ? 'Ambil Sendiri' : 'Antar Driver'}
                </Text>
              </View>
            </View>
            <View style={styles.infoTile}>
              <Ionicons name="qr-code-outline" size={16} color={t.colors.emeraldDark} />
              <View>
                <Text style={styles.mutedTiny}>Pembayaran</Text>
                <Text style={styles.infoTileVal}>
                  {order.payment === 'QRIS' ? 'Lunas · QRIS' : 'Tunai COD'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Itemized Menu Card */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Rincian Pesanan</Text>
            <Text style={styles.mutedSmall}>Item warung</Text>
          </View>
          <View style={styles.itemRow}>
            <Text style={styles.itemSummaryText}>{order.itemsSummary}</Text>
            <Text style={styles.itemPriceVal}>{formatRp(order.grossRp)}</Text>
          </View>
          {order.note && (
            <View style={styles.noteBox}>
              <Ionicons name="document-text-outline" size={15} color={t.colors.amber} />
              <Text style={styles.noteText}>{order.note}</Text>
            </View>
          )}
        </View>

        {/* Transparent 5% Commission Math */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rincian Pendapatan</Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Subtotal Produk</Text>
            <Text style={styles.kvVal}>{formatRp(order.grossRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Komisi Puro (5%)</Text>
            <Text style={[styles.kvVal, { color: t.colors.danger }]}>
              −{formatRp(order.commissionRp)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.kvRow}>
            <Text style={styles.netRowTitle}>Pendapatan Bersih UMKM</Text>
            <Text style={styles.netRowVal}>{formatRp(order.netRp)}</Text>
          </View>
        </View>

        {/* Gold Self-Pickup 4-Digit PIN Verification Card — ONLY when READY_FOR_PICKUP */}
        {order.fulfillment === 'SELF_PICKUP' && order.status === 'READY_FOR_PICKUP' && (
          <View style={styles.pinVerifyCard}>
            <View style={styles.pinHeader}>
              <Ionicons name="shield-checkmark" size={18} color={t.colors.amber} />
              <Text style={styles.pinTitle}>Verifikasi Pengambilan Self-Pickup</Text>
            </View>
            <Text style={styles.pinSub}>
              Masukkan 4 digit PIN dari layar aplikasi Puro pembeli saat serah terima.
            </Text>
            <TextInput
              value={pinInput}
              onChangeText={(txt) => setPinInput(txt.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              style={styles.pinInputBox}
              placeholder="4 8 2 9"
            />
            <Pressable style={styles.confirmPinBtn} onPress={handleVerifyPin}>
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.confirmPinText}>Konfirmasi Serah Terima</Text>
            </Pressable>
          </View>
        )}

        {order.status === 'MERCHANT_PREPARING' && (
          <Pressable style={styles.purpleFullBtn} onPress={() => onMarkReady(order.id)}>
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
            <Text style={styles.acceptBtnText}>Pesanan Siap Diambil</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 3: KELOLA KATALOG & STOK (Stitch KelolaKatalog.html)
 * ============================================================================ */
const CAT_FILTERS = ['Semua', 'Makanan Berat', 'Minuman Khas', 'Bundling'] as const;

export function CatalogScreen({
  storeName = 'Mitra UMKM Puro',
  catalog,
  onToggleStock,
  onOpenAddProduct,
}: {
  storeName?: string;
  catalog: CatalogProduct[];
  onToggleStock: (productId: string) => void;
  onOpenAddProduct: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('Semua');

  const availableCount = catalog.filter((c) => c.available).length;
  const outCount = catalog.length - availableCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      const catOk = cat === 'Semua' || item.category === cat;
      const qOk = !q || item.name.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [cat, catalog, query]);

  return (
    <View style={styles.root}>
      <View style={[styles.catalogHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.catalogTopRow}>
          <View>
            <Text style={styles.pageHeading}>Katalog Produk</Text>
            <Text style={styles.pageSub}>
              {storeName} · {availableCount} tersedia, {outCount} habis
            </Text>
          </View>
          <Pressable style={styles.addHeaderBtn} onPress={onOpenAddProduct}>
            <Ionicons name="add" size={17} color="#FFFFFF" />
            <Text style={styles.addHeaderText}>Tambah</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={17} color={t.colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari menu atau produk..."
            placeholderTextColor={t.colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollInline}
        >
          {CAT_FILTERS.map((c) => {
            const active = cat === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCat(c)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollPad, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 28, gap: 6 }]}>
            <Ionicons name="fast-food-outline" size={30} color={t.colors.textMuted} />
            <Text style={styles.cardTitle}>Katalog masih kosong</Text>
            <Text style={[styles.mutedSmall, { textAlign: 'center' }]}>
              Ketuk tombol &quot;+ Tambah&quot; di kanan atas untuk mulai menambahkan menu atau produk Anda.
            </Text>
          </View>
        )}
        {filtered.map((item) => (
          <View key={item.id} style={styles.productCard}>
            <Image source={{ uri: item.imageUrl }} style={styles.productThumb} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productPrice}>{formatRp(item.priceRp)}</Text>
              <Text style={styles.productSold}>Terjual {item.soldToday} hari ini</Text>
            </View>
            <View style={styles.stockRightCol}>
              <Switch
                value={item.available}
                onValueChange={() => onToggleStock(item.id)}
                trackColor={{ false: t.colors.border, true: t.colors.emerald }}
              />
              <Text
                style={[
                  styles.stockLabel,
                  { color: item.available ? t.colors.emeraldDark : t.colors.danger },
                ]}
              >
                {item.available ? 'Tersedia' : 'Habis'}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 7: TAMBAH PRODUK & VARIAN (Stitch TambahProduk.html)
 * ============================================================================ */
const NEW_CATS: ReadonlyArray<CatalogProduct['category']> = [
  'Makanan Berat',
  'Minuman Khas',
  'Bundling',
  'Camilan',
];

export function AddProductScreen({
  onBack,
  onSaveProduct,
}: {
  onBack: () => void;
  onSaveProduct: (product: CatalogProduct) => void;
}) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [category, setCategory] = useState<CatalogProduct['category']>('Makanan Berat');
  const [selfPickup, setSelfPickup] = useState(true);

  const handleSave = () => {
    const parsedPrice = Number(priceStr.replace(/[^0-9]/g, '')) || 0;
    if (!name.trim() || parsedPrice <= 0) {
      Alert.alert('Data Belum Lengkap', 'Isi nama produk dan harga jual yang valid terlebih dahulu.');
      return;
    }
    onSaveProduct({
      id: `c-${Date.now()}`,
      name: name.trim(),
      category,
      description: desc.trim(),
      priceRp: parsedPrice,
      soldToday: 0,
      available: true,
      selfPickupEnabled: selfPickup,
      imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80',
    });
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={t.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Tambah Produk &amp; Varian</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollPad, { paddingBottom: 108 }]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.photoUploadCard}
          onPress={() => Alert.alert('Foto Menu', 'Pilih foto asli masakan dari kamera/galeri.')}
        >
          <View style={styles.photoSquare}>
            <Ionicons name="camera-outline" size={26} color={t.colors.purple} />
            <Text style={styles.photoSquareText}>Foto Menu</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.cardTitle}>Foto Produk Jelas</Text>
            <Text style={styles.mutedSmall}>
              Gunakan foto asli masakan agar pembeli PuroFood lebih tertarik.
            </Text>
          </View>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nama Produk</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Contoh: Soto Ayam Kampung"
              placeholderTextColor={t.colors.textMuted}
              style={styles.fieldInput}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Deskripsi Produk (Opsional)</Text>
            <TextInput
              value={desc}
              onChangeText={setDesc}
              placeholder="Ceritakan bahan atau keunggulan menu Anda"
              placeholderTextColor={t.colors.textMuted}
              multiline
              style={[styles.fieldInput, { minHeight: 68, textAlignVertical: 'top' }]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Harga Jual (Rp)</Text>
            <View style={styles.priceInputBox}>
              <Text style={styles.rpPrefix}>Rp</Text>
              <TextInput
                value={priceStr}
                onChangeText={setPriceStr}
                placeholder="15000"
                placeholderTextColor={t.colors.textMuted}
                keyboardType="number-pad"
                style={styles.priceInput}
              />
            </View>
            <View style={styles.commissionHint}>
              <Ionicons name="pricetag" size={13} color={t.colors.emeraldDark} />
              <Text style={styles.commissionHintText}>
                Komisi cuma 5% — pasang harga warung asli!
              </Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kategori Menu</Text>
            <View style={styles.chipWrap}>
              {NEW_CATS.map((c) => {
                const active = category === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Tersedia untuk Self-Pickup</Text>
              <Text style={styles.mutedSmall}>
                Pembeli bisa ambil langsung di warung tanpa ongkir
              </Text>
            </View>
            <Switch
              value={selfPickup}
              onValueChange={setSelfPickup}
              trackColor={{ false: t.colors.border, true: t.colors.purple }}
            />
          </View>
        </View>

        {/* Grup Varian / Topping */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Grup Varian / Topping</Text>
            <Text style={styles.purpleLink}>+ Tambah Grup</Text>
          </View>

          <View style={styles.variantBox}>
            <View style={styles.cardHead}>
              <Text style={styles.variantName}>Level Pedas</Text>
              <Text style={styles.variantTag}>Wajib pilih 1</Text>
            </View>
            <View style={styles.chipWrap}>
              {['Tidak Pedas', 'Sedang', 'Pedas'].map((v) => (
                <View key={v} style={styles.variantPill}>
                  <Text style={styles.variantPillText}>{v}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.variantBox}>
            <View style={styles.cardHead}>
              <Text style={styles.variantName}>Topping</Text>
              <Text style={styles.variantTag}>Opsional</Text>
            </View>
            <View style={styles.chipWrap}>
              <View style={styles.variantPill}>
                <Text style={styles.variantPillText}>Telur Ceplok +Rp3.000</Text>
              </View>
              <View style={styles.variantPill}>
                <Text style={styles.variantPillText}>Kerupuk Udang +Rp2.000</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable style={styles.purpleFullBtn} onPress={handleSave}>
          <Text style={styles.acceptBtnText}>Simpan Produk</Text>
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
  heroHeader: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    borderBottomLeftRadius: t.radius.hero,
    borderBottomRightRadius: t.radius.hero,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  storeIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  storeAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  storeSub: {
    fontSize: 12,
    color: '#E9D8FD',
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.gold,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: t.radius.lg,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDiv: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  statLabel: {
    fontSize: 10.5,
    color: '#E9D8FD',
    fontWeight: '600',
  },
  statVal: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  ratingStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  body: {
    gap: 14,
  },
  statusCard: {
    marginTop: -20,
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...t.shadow.md,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  statusDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
  },
  statusTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  statusSub: {
    fontSize: 11.5,
    color: t.colors.textMuted,
    marginTop: 1,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterScrollInline: {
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
  ordersList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
    gap: 9,
    ...t.shadow.sm,
  },
  orderCardIncoming: {
    borderColor: t.colors.gold,
    borderWidth: 1.5,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderStatusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  orderStatusTagText: {
    fontSize: 11,
    fontWeight: '800',
  },
  orderTime: {
    fontSize: 11.5,
    color: t.colors.textMuted,
    fontWeight: '600',
  },
  orderTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  metaPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pillGreen: {
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  pillGreenText: {
    fontSize: 11,
    fontWeight: '700',
    color: t.colors.emeraldDark,
  },
  pillBlue: {
    backgroundColor: t.colors.infoSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: t.radius.full,
  },
  pillBlueText: {
    fontSize: 11,
    fontWeight: '700',
    color: t.colors.info,
  },
  orderItems: {
    fontSize: 13,
    color: t.colors.text,
    lineHeight: 18,
  },
  netRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  grossText: {
    fontSize: 12,
    color: t.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  netText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.emeraldDark,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  rejectBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: t.colors.danger,
    borderRadius: t.radius.full,
    paddingVertical: 10,
    alignItems: 'center',
  },
  rejectBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.danger,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 11,
    alignItems: 'center',
  },
  acceptBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  purpleFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: t.colors.purple,
    borderRadius: t.radius.full,
    paddingVertical: 12,
  },
  goldFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: t.colors.gold,
    borderRadius: t.radius.full,
    paddingVertical: 11,
  },
  goldFullBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,24,40,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: t.radius.xxl,
    borderTopRightRadius: t.radius.xxl,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: t.colors.ink,
  },
  modalSub: {
    fontSize: 12.5,
    color: t.colors.textMuted,
    marginBottom: 4,
  },
  reasonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  reasonText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: t.colors.ink,
  },
  cancelModalBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  cancelModalText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: t.colors.textMuted,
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
    gap: 8,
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
    flex: 1,
    fontSize: 15.5,
    fontWeight: '800',
    color: t.colors.ink,
    textAlign: 'center',
  },
  statusMiniPill: {
    backgroundColor: t.colors.purpleSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: t.radius.full,
  },
  statusMiniPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: t.colors.purple,
  },
  scrollPad: {
    padding: 16,
    gap: 14,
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
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  mutedSmall: {
    fontSize: 12,
    color: t.colors.textMuted,
  },
  mutedTiny: {
    fontSize: 11,
    color: t.colors.textMuted,
    fontWeight: '600',
  },
  custRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  custAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: t.colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  custInitials: {
    fontSize: 15,
    fontWeight: '900',
    color: t.colors.purple,
  },
  custName: {
    fontSize: 15,
    fontWeight: '800',
    color: t.colors.ink,
  },
  chatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: t.colors.purple,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: t.radius.full,
  },
  chatPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  infoTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.md,
    padding: 10,
  },
  infoTileVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemSummaryText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: t.colors.ink,
  },
  itemPriceVal: {
    fontSize: 14,
    fontWeight: '800',
    color: t.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: t.colors.goldSoft,
    padding: 10,
    borderRadius: t.radius.md,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: t.colors.ink,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kvLabel: {
    fontSize: 13,
    color: t.colors.textSecondary,
  },
  kvVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: t.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: t.colors.border,
  },
  netRowTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: t.colors.ink,
  },
  netRowVal: {
    fontSize: 18,
    fontWeight: '900',
    color: t.colors.emeraldDark,
    fontVariant: ['tabular-nums'],
  },
  pinVerifyCard: {
    backgroundColor: t.colors.goldSoft,
    borderWidth: 1.5,
    borderColor: t.colors.gold,
    borderRadius: t.radius.xl,
    padding: 16,
    gap: 10,
  },
  pinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pinTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: t.colors.ink,
  },
  pinSub: {
    fontSize: 12.5,
    color: t.colors.textSecondary,
    lineHeight: 17,
  },
  pinInputBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: t.colors.gold,
    borderRadius: t.radius.lg,
    paddingVertical: 12,
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 12,
    color: t.colors.ink,
  },
  confirmPinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: t.colors.emeraldDark,
    borderRadius: t.radius.full,
    paddingVertical: 13,
  },
  confirmPinText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  catalogHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 11,
  },
  catalogTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageHeading: {
    fontSize: 20,
    fontWeight: '900',
    color: t.colors.ink,
  },
  pageSub: {
    fontSize: 12,
    color: t.colors.textMuted,
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: t.colors.purple,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: t.radius.full,
  },
  addHeaderText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radius.full,
    paddingHorizontal: 13,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: t.colors.ink,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 12,
    ...t.shadow.sm,
  },
  productThumb: {
    width: 68,
    height: 68,
    borderRadius: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '800',
    color: t.colors.ink,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: t.colors.purple,
    fontVariant: ['tabular-nums'],
  },
  productSold: {
    fontSize: 11.5,
    color: t.colors.textMuted,
  },
  stockRightCol: {
    alignItems: 'center',
    gap: 2,
  },
  stockLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  photoUploadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.border,
    padding: 14,
  },
  photoSquare: {
    width: 78,
    height: 78,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.colors.purple,
    backgroundColor: t.colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoSquareText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: t.colors.purple,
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
    fontSize: 13.5,
    color: t.colors.ink,
  },
  priceInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: t.colors.bg,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  rpPrefix: {
    fontSize: 14,
    fontWeight: '800',
    color: t.colors.textMuted,
  },
  priceInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: t.colors.ink,
  },
  commissionHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: t.colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  commissionHintText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: t.colors.emeraldDark,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  purpleLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: t.colors.purple,
  },
  variantBox: {
    backgroundColor: t.colors.bg,
    borderRadius: t.radius.md,
    padding: 11,
    gap: 8,
  },
  variantName: {
    fontSize: 13,
    fontWeight: '800',
    color: t.colors.ink,
  },
  variantTag: {
    fontSize: 11,
    fontWeight: '700',
    color: t.colors.purple,
  },
  variantPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: t.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: t.radius.full,
  },
  variantPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: t.colors.text,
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
});
