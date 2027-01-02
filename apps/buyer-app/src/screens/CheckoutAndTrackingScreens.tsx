import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import {
  calculateOrderBreakdown,
  canUseCod,
  type FulfillmentType,
  type LatLng,
  type OrderStatus,
  type PaymentMethod,
} from '@puro/shared';
import {
  type MerchantStore,
  type MenuItem,
  type PromoVoucher,
  type SavedAddress,
} from '../data/sandboxData';
import { PurworejoLiveMap } from '../components/PurworejoLiveMap';
import { formatRp, theme } from '../theme';

/* ============================================================================
 * SCREEN 3: CHECKOUT PESANAN (Stitch Checkout.html)
 * ============================================================================ */
interface CheckoutProps {
  merchants?: MerchantStore[];
  menuItems?: MenuItem[];
  cart: Record<string, number>;
  selectedAddress: SavedAddress;
  selectedVoucher: PromoVoucher | null;
  waVerified: boolean;
  onAddItem: (item: MenuItem) => void;
  onRemoveItem: (itemId: string) => void;
  onOpenAddressModal: () => void;
  onOpenVoucherPicker: () => void;
  onOpenWaVerify: () => void;
  onBack: () => void;
  onProceedQris: (payload: {
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantId: string;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
    note?: string;
  }) => void;
  onPlaceOrderDirectly: (payload: {
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantId: string;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
    note?: string;
  }) => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  recommended?: boolean;
}> = [
  {
    id: 'MIDTRANS_QRIS',
    title: 'QRIS (Direkomendasikan)',
    subtitle: 'Gratis MDR · Instan',
    icon: 'qr-code-outline',
    recommended: true,
  },
  {
    id: 'MIDTRANS_EWALLET',
    title: 'E-Wallet (GoPay / ShopeePay / Dana)',
    subtitle: 'Konfirmasi otomatis via Midtrans',
    icon: 'wallet-outline',
  },
  {
    id: 'MIDTRANS_VA',
    title: 'Virtual Account Bank',
    subtitle: 'BRI, BCA, Mandiri, BNI, BPD Jateng',
    icon: 'business-outline',
  },
  {
    id: 'COD',
    title: 'Tunai / COD',
    subtitle: 'Maks Rp50rb · WA Terverifikasi',
    icon: 'cash-outline',
  },
];

export function CheckoutScreen({
  merchants = [],
  menuItems = [],
  cart,
  selectedAddress,
  selectedVoucher,
  waVerified,
  onAddItem,
  onRemoveItem,
  onOpenAddressModal,
  onOpenVoucherPicker,
  onOpenWaVerify,
  onBack,
  onProceedQris,
  onPlaceOrderDirectly,
}: CheckoutProps) {
  const insets = useSafeAreaInsets();
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MIDTRANS_QRIS');
  const [note, setNote] = useState('');

  const cartEntries = menuItems
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((item) => ({
      item,
      qty: cart[item.id] ?? 0,
    }));

  const fallbackEntries: Array<{ item: MenuItem; qty: number }> =
    cartEntries.length > 0 ? cartEntries : [];

  const firstMerchant: MerchantStore | undefined =
    (fallbackEntries[0]
      ? merchants.find((m) => m.id === fallbackEntries[0]!.item.merchantId)
      : undefined) ?? merchants[0];

  if (!firstMerchant) {
    return (
      <View style={styles.root}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <Pressable style={styles.iconBtn} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </Pressable>
          <Text style={styles.topTitle}>Checkout Pesanan</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }}>
          <Ionicons name="bag-outline" size={40} color={theme.colors.textMuted} />
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.colors.ink }}>
            Keranjang masih kosong
          </Text>
          <Text style={{ fontSize: 13, color: theme.colors.textMuted, textAlign: 'center' }}>
            Pilih menu dari warung UMKM Purworejo terlebih dahulu untuk melanjutkan checkout.
          </Text>
          <Pressable style={[styles.payBtn, { marginTop: 8, paddingHorizontal: 24 }]} onPress={onBack}>
            <Text style={styles.payBtnText}>Kembali</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const itemsSubtotalRp = fallbackEntries.reduce(
    (sum, e) => sum + e.item.priceRp * e.qty,
    0,
  );

  const distanceMeters = Math.round(selectedAddress.distanceKm * 1000);
  const deliveryTooFar = fulfillment === 'DELIVERY' && distanceMeters > 12_000;

  const breakdown = calculateOrderBreakdown({
    serviceType: firstMerchant.service,
    fulfillmentType: fulfillment,
    itemsSubtotalRp,
    distanceMeters: Math.min(12_000, distanceMeters),
  });

  const voucherDiscount =
    selectedVoucher && itemsSubtotalRp >= selectedVoucher.minOrderRp
      ? selectedVoucher.category === 'Ongkir' && fulfillment === 'SELF_PICKUP'
        ? 0
        : selectedVoucher.discountRp
      : 0;

  const finalPayableRp = Math.max(0, breakdown.grandTotalRp - voucherDiscount);

  const codCheck = canUseCod({
    fulfillmentType: fulfillment,
    grandTotalRp: finalPayableRp,
    phoneVerified: waVerified,
    codBlocked: false,
  });

  const handlePayPress = () => {
    if (cartEntries.length === 0) {
      Alert.alert('Keranjang Kosong', 'Tambahkan minimal 1 menu sebelum checkout.');
      onBack();
      return;
    }
    if (deliveryTooFar) {
      Alert.alert(
        'Jarak Melebihi 12 km',
        'Alamat antar melebihi batas maksimal 12 km. Pilih alamat lebih dekat atau gunakan mode Ambil Sendiri (Self-Pickup).',
      );
      return;
    }
    const payload = {
      fulfillment,
      paymentMethod,
      totalRp: finalPayableRp,
      merchantId: firstMerchant.id,
      merchantName: firstMerchant.name,
      items: cartEntries,
      note: note.trim() || undefined,
    };
    if (paymentMethod === 'COD') {
      if (!codCheck.allowed) {
        if (!waVerified) {
          onOpenWaVerify();
          return;
        }
        Alert.alert('COD Tidak Tersedia', codCheck.reason ?? 'Pilih pembayaran Non-Tunai.');
        return;
      }
      onPlaceOrderDirectly(payload);
      return;
    }
    onProceedQris(payload);
  };

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Checkout Pesanan</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Prominent Segmented Toggle: Antar Driver vs Self-Pickup */}
        <View style={styles.toggleCard}>
          <Pressable
            style={[styles.toggleOption, fulfillment === 'DELIVERY' && styles.toggleActiveGreen]}
            onPress={() => setFulfillment('DELIVERY')}
          >
            <Ionicons
              name="bicycle"
              size={18}
              color={fulfillment === 'DELIVERY' ? '#FFFFFF' : theme.colors.primaryDark}
            />
            <Text
              style={[
                styles.toggleLabel,
                fulfillment === 'DELIVERY' && styles.toggleLabelActive,
              ]}
            >
              Antar Driver
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.toggleOption,
              fulfillment === 'SELF_PICKUP' && styles.toggleActivePurple,
            ]}
            onPress={() => {
              setFulfillment('SELF_PICKUP');
              if (paymentMethod === 'COD') setPaymentMethod('MIDTRANS_QRIS');
            }}
          >
            <Ionicons
              name="storefront"
              size={17}
              color={fulfillment === 'SELF_PICKUP' ? '#FFFFFF' : theme.colors.secondary}
            />
            <View style={{ flexShrink: 1 }}>
              <Text
                style={[
                  styles.toggleLabel,
                  fulfillment === 'SELF_PICKUP' && styles.toggleLabelActive,
                ]}
                numberOfLines={1}
              >
                Ambil Sendiri
              </Text>
              <Text
                style={[
                  styles.toggleSub,
                  fulfillment === 'SELF_PICKUP' && { color: '#F3ECFC' },
                ]}
              >
                Self-Pickup · Rp0 Ongkir
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Address Card with Zona Wave 1 Aktif Badge */}
        <View style={styles.card}>
          <View style={styles.cardHeadRow}>
            <View style={styles.zoneBadge}>
              <Ionicons name="checkmark-circle" size={13} color={theme.colors.primaryDark} />
              <Text style={styles.zoneBadgeText}>Zona Wave 1 Aktif</Text>
            </View>
            <Pressable onPress={onOpenAddressModal}>
              <Text style={styles.linkAction}>Ubah</Text>
            </Pressable>
          </View>

          <View style={styles.addressRow}>
            <View style={styles.addressIconBox}>
              <Ionicons name="location" size={18} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addressTitle}>
                {fulfillment === 'SELF_PICKUP'
                  ? `Ambil di ${firstMerchant.name}`
                  : selectedAddress.label}
              </Text>
              <Text style={styles.addressDetail}>
                {fulfillment === 'SELF_PICKUP'
                  ? `${firstMerchant.address} · ${firstMerchant.district}`
                  : `${selectedAddress.address}, ${selectedAddress.district}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Order Summary Card */}
        <View style={styles.card}>
          <View style={styles.cardHeadRow}>
            <Text style={styles.cardTitle}>{firstMerchant.name}</Text>
            <Text style={styles.mutedSmall}>
              {fallbackEntries.reduce((a, b) => a + b.qty, 0)} item
            </Text>
          </View>

          {fallbackEntries.map(({ item, qty }) => (
            <View key={item.id} style={styles.orderItemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemPrice}>{formatRp(item.priceRp)}</Text>
              </View>
              <View style={styles.miniStepper}>
                <Pressable style={styles.miniStepBtn} onPress={() => onRemoveItem(item.id)}>
                  <Text style={styles.miniStepBtnText}>−</Text>
                </Pressable>
                <Text style={styles.miniStepVal}>{qty}</Text>
                <Pressable style={styles.miniStepBtnAdd} onPress={() => onAddItem(item)}>
                  <Text style={styles.miniStepBtnAddText}>+</Text>
                </Pressable>
              </View>
            </View>
          ))}

          <View style={styles.noteInputWrap}>
            <Ionicons name="create-outline" size={16} color={theme.colors.textMuted} />
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Catatan: tanpa sambal, pisah kuah..."
              placeholderTextColor={theme.colors.textMuted}
              style={styles.noteInput}
            />
          </View>
        </View>

        {/* Voucher Strip */}
        <Pressable style={styles.voucherCard} onPress={onOpenVoucherPicker}>
          <View style={styles.voucherIcon}>
            <Ionicons name="ticket" size={18} color={theme.colors.accentAmber} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.voucherTitle}>
              {selectedVoucher
                ? `${selectedVoucher.code} · Hemat ${formatRp(voucherDiscount)}`
                : 'Pakai Voucher Promo Puro'}
            </Text>
            <Text style={styles.voucherSub}>
              {selectedVoucher
                ? 'Tap untuk ganti voucher lain'
                : 'Diskon ongkir & potongan kuliner Purworejo'}
            </Text>
          </View>
          <Ionicons
            name={selectedVoucher ? 'checkmark-circle' : 'chevron-forward'}
            size={20}
            color={selectedVoucher ? theme.colors.primaryDark : theme.colors.textMuted}
          />
        </Pressable>

        {/* Payment Methods */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Metode Pembayaran</Text>
          <View style={styles.paymentList}>
            {PAYMENT_OPTIONS.map((opt) => {
              const selected = paymentMethod === opt.id;
              const isCod = opt.id === 'COD';
              const codDisabled = isCod && fulfillment === 'SELF_PICKUP';

              return (
                <Pressable
                  key={opt.id}
                  disabled={codDisabled}
                  onPress={() => {
                    if (isCod && !waVerified) {
                      onOpenWaVerify();
                      return;
                    }
                    setPaymentMethod(opt.id);
                  }}
                  style={[
                    styles.paymentRow,
                    selected && styles.paymentRowSelected,
                    codDisabled && { opacity: 0.48 },
                  ]}
                >
                  <View
                    style={[
                      styles.paymentIconBox,
                      selected && { backgroundColor: theme.colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      color={selected ? theme.colors.primaryDark : theme.colors.textSecondary}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.paymentTitle}>{opt.title}</Text>
                    <Text style={styles.paymentSub}>
                      {isCod && !waVerified
                        ? 'Perlu Verifikasi WA Rp0 (Tap untuk aktifkan)'
                        : opt.subtitle}
                    </Text>
                  </View>

                  <View style={[styles.radioOuter, selected && styles.radioOuterActive]}>
                    {selected && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Price Breakdown — Strictly "Biaya Layanan Aplikasi" per BI QRIS rules */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rincian Pembayaran</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal Produk</Text>
            <Text style={styles.priceVal}>{formatRp(breakdown.itemsSubtotalRp)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>
              {fulfillment === 'SELF_PICKUP'
                ? 'Ongkir (Self-Pickup)'
                : `Ongkir (${selectedAddress.distanceKm} km)`}
            </Text>
            <Text style={styles.priceVal}>{formatRp(breakdown.deliveryFeeRp)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Biaya Layanan Aplikasi</Text>
            <Text style={styles.priceVal}>{formatRp(breakdown.buyerPlatformFeeRp)}</Text>
          </View>
          {voucherDiscount > 0 && (
            <View style={styles.priceRow}>
              <Text style={[styles.priceLabel, { color: theme.colors.primaryDark }]}>
                Diskon Voucher ({selectedVoucher?.code})
              </Text>
              <Text style={[styles.priceVal, { color: theme.colors.primaryDark }]}>
                −{formatRp(voucherDiscount)}
              </Text>
            </View>
          )}
          <View style={styles.totalDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total Bayar</Text>
            <Text style={styles.totalVal}>{formatRp(finalPayableRp)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable style={styles.payBtn} onPress={handlePayPress}>
          <Text style={styles.payBtnText}>
            {paymentMethod === 'COD'
              ? `Pesan COD · ${formatRp(finalPayableRp)}`
              : `Bayar Sekarang · ${formatRp(finalPayableRp)}`}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 9: PEMBAYARAN MIDTRANS SNAP (QRIS / E-WALLET / VA)
 * ============================================================================ */
interface QrisProps {
  orderCode?: string;
  amountRp: number;
  merchantName: string;
  midtransRedirectUrl?: string | null;
  onBack: () => void;
  onSyncPaymentStatus?: () => Promise<string>;
  onPaymentConfirmed: () => void;
}

const QR_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0],
  [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0],
  [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0],
  [1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0],
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
];

export function QrisPaymentScreen({
  orderCode,
  amountRp,
  merchantName,
  midtransRedirectUrl,
  onBack,
  onSyncPaymentStatus,
  onPaymentConfirmed,
}: QrisProps) {
  const insets = useSafeAreaInsets();
  const [secondsLeft, setSecondsLeft] = useState(872); // 14:32
  const [guideOpen, setGuideOpen] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [webLoading, setWebLoading] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const handleManualSync = useCallback(
    async (silent = false) => {
      if (!onSyncPaymentStatus) {
        onPaymentConfirmed();
        return;
      }
      if (!silent) setCheckingStatus(true);
      try {
        const status = await onSyncPaymentStatus();
        if (!silent && status === 'PENDING') {
          Alert.alert(
            'Menunggu Pembayaran',
            'Pembayaran belum terdeteksi lunas di Midtrans. Selesaikan pembayaran terlebih dahulu lalu cek kembali.',
          );
        } else if (!silent && (status === 'EXPIRED' || status === 'FAILED')) {
          Alert.alert(
            'Pembayaran Kedaluwarsa / Dibatalkan',
            'Transaksi Midtrans tidak selesai. Silakan buat pesanan ulang.',
          );
        }
      } catch (err) {
        if (!silent) {
          Alert.alert('Gagal Cek Status', (err as Error).message || 'Periksa koneksi internet Anda.');
        }
      } finally {
        if (!silent) setCheckingStatus(false);
      }
    },
    [onPaymentConfirmed, onSyncPaymentStatus],
  );

  // Auto-poll status Midtrans setiap 4 detik saat Snap WebView aktif
  useEffect(() => {
    if (!midtransRedirectUrl || !onSyncPaymentStatus) return;
    const id = setInterval(() => {
      void handleManualSync(true);
    }, 4_000);
    return () => clearInterval(id);
  }, [midtransRedirectUrl, onSyncPaymentStatus, handleManualSync]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  // Mode Live Midtrans Snap (Sandbox maupun Production) — WebView langsung ke halaman bayar resmi
  if (midtransRedirectUrl) {
    return (
      <View style={styles.root}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <Pressable style={styles.iconBtn} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </Pressable>
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <Text style={styles.topTitle}>Pembayaran Midtrans</Text>
            <Text style={{ fontSize: 11, color: theme.colors.textMuted }} numberOfLines={1}>
              {orderCode ? `${orderCode} · ` : ''}
              {formatRp(amountRp)} · {mm}:{ss}
            </Text>
          </View>
          <Pressable
            style={styles.iconBtn}
            onPress={() => void Linking.openURL(midtransRedirectUrl)}
          >
            <Ionicons name="open-outline" size={19} color={theme.colors.ink} />
          </Pressable>
        </View>

        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          {webLoading && (
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 5,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#FFFFFF',
                gap: 10,
              }}
            >
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary }}>
                Membuka halaman pembayaran Midtrans...
              </Text>
            </View>
          )}
          <WebView
            source={{ uri: midtransRedirectUrl }}
            javaScriptEnabled
            domStorageEnabled
            onLoadEnd={() => setWebLoading(false)}
            onNavigationStateChange={(nav) => {
              const url = nav.url || '';
              if (
                url.includes('payment=done') ||
                url.includes('transaction_status=settlement') ||
                url.includes('status_code=200')
              ) {
                void handleManualSync(true);
              }
            }}
            onShouldStartLoadWithRequest={(req) => {
              const url = req.url || '';
              if (
                url.startsWith('gojek://') ||
                url.startsWith('shopeeid://') ||
                url.startsWith('dana://') ||
                url.startsWith('ovo://') ||
                url.startsWith('intent://')
              ) {
                void Linking.openURL(url).catch(() => {});
                return false;
              }
              return true;
            }}
          />
        </View>

        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
            paddingHorizontal: 14,
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 12),
            gap: 8,
          }}
        >
          <Pressable
            style={[styles.qrisPrimaryBtn, checkingStatus && { opacity: 0.7 }]}
            disabled={checkingStatus}
            onPress={() => void handleManualSync(false)}
          >
            {checkingStatus ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.qrisPrimaryText}>
              {checkingStatus ? 'Mengecek Status Midtrans...' : 'Saya Sudah Bayar · Cek Status'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>Pembayaran QRIS</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Countdown Pill */}
        <View style={styles.countdownPill}>
          <Ionicons name="timer-outline" size={16} color={theme.colors.accentAmber} />
          <Text style={styles.countdownText}>Selesaikan dalam {mm}:{ss}</Text>
        </View>

        {/* Crisp QRIS Card */}
        <View style={styles.qrisCard}>
          <View style={styles.qrisHeader}>
            <View>
              <Text style={styles.qrisLogo}>QRIS</Text>
              <Text style={styles.qrisStd}>Standar Pembayaran Nasional</Text>
            </View>
            <View style={styles.qrisVerified}>
              <Ionicons name="shield-checkmark" size={14} color={theme.colors.primaryDark} />
              <Text style={styles.qrisVerifiedText}>PURO PURWOREJO</Text>
            </View>
          </View>

          <Text style={styles.qrisAmount}>{formatRp(amountRp)}</Text>
          <Text style={styles.qrisMerchantSub}>Order {merchantName}</Text>

          {/* Crisp SVG QR Vector */}
          <View style={styles.qrBox}>
            <Svg width={182} height={182} viewBox="0 0 130 130">
              <Rect x="0" y="0" width="130" height="130" rx="8" fill="#FFFFFF" />
              {QR_MATRIX.map((row, rIdx) =>
                row.map((cell, cIdx) =>
                  cell === 1 ? (
                    <Rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx * 10 + 1}
                      y={rIdx * 10 + 1}
                      width="8.5"
                      height="8.5"
                      rx="1.5"
                      fill="#101828"
                    />
                  ) : null,
                ),
              )}
            </Svg>
            <View style={styles.qrCenterBadge}>
              <Text style={styles.qrCenterText}>puro</Text>
            </View>
          </View>

          <Text style={styles.qrisSupportNote}>
            Didukung oleh GoPay, ShopeePay, OVO, Dana, BCA, BRI, Mandiri &amp; semua aplikasi QRIS
          </Text>

          <View style={styles.qrisActions}>
            <Pressable
              style={styles.qrisSecondaryBtn}
              onPress={() =>
                Alert.alert('QR Tersimpan', 'Gambar QRIS disimpan ke galeri HP Anda.')
              }
            >
              <Ionicons name="download-outline" size={17} color={theme.colors.ink} />
              <Text style={styles.qrisSecondaryText}>Simpan Gambar QR</Text>
            </Pressable>

            <Pressable style={styles.qrisPrimaryBtn} onPress={onPaymentConfirmed}>
              <Ionicons name="refresh" size={17} color="#FFFFFF" />
              <Text style={styles.qrisPrimaryText}>Cek Status Pembayaran</Text>
            </Pressable>
          </View>
        </View>

        {/* Collapsible Guide */}
        <View style={styles.card}>
          <Pressable
            style={styles.cardHeadRow}
            onPress={() => setGuideOpen((v) => !v)}
          >
            <Text style={styles.cardTitle}>Cara bayar via Mobile Banking / E-Wallet</Text>
            <Ionicons
              name={guideOpen ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={theme.colors.textMuted}
            />
          </Pressable>
          {guideOpen && (
            <View style={styles.guideSteps}>
              <Text style={styles.guideStepText}>
                1. Buka aplikasi Mobile Banking atau E-Wallet Anda.
              </Text>
              <Text style={styles.guideStepText}>
                2. Pilih menu Scan QR / QRIS lalu arahkan ke kode di atas.
              </Text>
              <Text style={styles.guideStepText}>
                3. Pastikan nama merchant PURO PURWOREJO dan nominal {formatRp(amountRp)} sesuai.
              </Text>
              <Text style={styles.guideStepText}>
                4. Masukkan PIN untuk menyelesaikan pembayaran instan.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 4: LIVE ORDER TRACKING (Stitch LiveTracking.html)
 * ============================================================================ */
interface TrackingProps {
  orderCode: string;
  orderStatus?: OrderStatus;
  merchantName: string;
  driverName?: string;
  fulfillment: FulfillmentType;
  totalRp: number;
  pickupPin?: string | null;
  merchantCoord?: LatLng;
  buyerCoord?: LatLng;
  onBack: () => void;
  onOpenChat: () => void;
  onStartCall?: () => void;
  onCancelOrder?: () => void;
  onOrderCompleted: () => void;
}

const TIMELINE_STEPS = [
  { key: 'ACCEPTED', label: 'Diterima', icon: 'checkmark' as const },
  { key: 'PREPARING', label: 'Disiapkan', icon: 'flame' as const },
  { key: 'DELIVERING', label: 'Diantar', icon: 'bicycle' as const },
  { key: 'COMPLETED', label: 'Selesai', icon: 'home' as const },
];

function statusToStepIndex(status?: OrderStatus): number {
  if (!status || status === 'PENDING_PAYMENT' || status === 'WAITING_MERCHANT') return 0;
  if (status === 'MERCHANT_PREPARING' || status === 'READY_FOR_PICKUP' || status === 'SEARCHING_DRIVER' || status === 'NEEDS_ADMIN_DISPATCH') return 1;
  if (status === 'DRIVER_ASSIGNED' || status === 'DRIVER_AT_PICKUP' || status === 'ON_DELIVERY') return 2;
  return 3;
}

export function TrackingScreen({
  orderCode,
  orderStatus = 'WAITING_MERCHANT',
  merchantName,
  driverName = 'Menunggu Driver Purworejo',
  fulfillment,
  totalRp,
  pickupPin,
  merchantCoord,
  buyerCoord,
  onBack,
  onOpenChat,
  onStartCall,
  onCancelOrder,
  onOrderCompleted,
}: TrackingProps) {
  const insets = useSafeAreaInsets();
  const stepIdx = statusToStepIndex(orderStatus);
  const canBuyerCancel =
    orderStatus === 'PENDING_PAYMENT' || orderStatus === 'WAITING_MERCHANT';
  const pinDigits = (pickupPin && /^\d{4}$/.test(pickupPin) ? pickupPin : '----').split('');

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Top Interactive Purworejo Leaflet Map */}
        <View style={styles.mapHero}>
          <PurworejoLiveMap
            merchantName={merchantName}
            etaMins={stepIdx >= 3 ? 0 : 9}
            stepIndex={stepIdx}
            distanceKm={1.4}
            merchantCoord={merchantCoord}
            buyerCoord={buyerCoord}
          />
          <View style={[styles.mapOverlayHeader, { top: Math.max(insets.top, 12) + 6 }]}>
            <Pressable style={styles.roundBtn} onPress={onBack}>
              <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
            </Pressable>
            <View style={styles.etaHeroPill}>
              <Ionicons name="flash" size={14} color={theme.colors.accent} />
              <Text style={styles.etaHeroText}>
                {stepIdx >= 3 ? 'Pesanan Tiba!' : 'Tiba dalam 9 menit'}
              </Text>
            </View>
          </View>
        </View>

        {/* Overlapping Status Sheet */}
        <View style={styles.trackingSheet}>
          <View style={styles.orderBadgeRow}>
            <View>
              <Text style={styles.orderMiniCode}>ORDER #{orderCode}</Text>
              <Text style={styles.orderMainStatus}>
                {orderCode} · {stepIdx >= 3 ? 'Selesai' : 'Sedang Diantar'}
              </Text>
            </View>
            <View style={styles.onTheWayPill}>
              <Text style={styles.onTheWayText}>
                {stepIdx >= 3 ? 'Completed' : 'On the way'}
              </Text>
            </View>
          </View>

          {/* 4-Step Tactile Progress Timeline (Read-Only, Server-Driven) */}
          <View style={styles.timelineRow}>
            {TIMELINE_STEPS.map((st, idx) => {
              const done = idx <= stepIdx;
              const current = idx === stepIdx;
              return (
                <View key={st.key} style={styles.timelineItem}>
                  <View
                    style={[
                      styles.timelineCircle,
                      done && styles.timelineCircleDone,
                      current && styles.timelineCircleCurrent,
                    ]}
                  >
                    <Ionicons
                      name={st.icon}
                      size={14}
                      color={done ? '#FFFFFF' : theme.colors.textMuted}
                    />
                  </View>
                  <Text
                    style={[
                      styles.timelineLabel,
                      done && { color: theme.colors.primaryDark, fontWeight: '800' },
                    ]}
                  >
                    {st.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Driver Profile Card */}
          <View style={styles.driverCard}>
            <View style={styles.driverAvatar}>
              <MaterialCommunityIcons name="motorbike" size={22} color={theme.colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.driverNameRow}>
                <Text style={styles.driverName}>{driverName}</Text>
                <Text style={styles.driverStar}>· ★ 4.9</Text>
              </View>
              <Text style={styles.driverVehicle}>Mitra PuroDriver Purworejo</Text>
            </View>
            <Pressable style={styles.chatCircleBtn} onPress={onOpenChat}>
              <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
            </Pressable>
            <Pressable
              style={styles.callCircleBtn}
              onPress={() => {
                if (onStartCall) {
                  onStartCall();
                } else {
                  Alert.alert('Hubungi Driver', `Memulai panggilan in-app dengan ${driverName}...`);
                }
              }}
            >
              <Ionicons name="call" size={18} color={theme.colors.primaryDark} />
            </Pressable>
          </View>

          {/* Mode Self-Pickup PIN Card — only for SELF_PICKUP orders */}
          {fulfillment === 'SELF_PICKUP' && (
            <View style={styles.pinCard}>
              <View style={styles.pinTopRow}>
                <View style={styles.pinModeBadge}>
                  <Ionicons name="storefront" size={14} color={theme.colors.secondary} />
                  <Text style={styles.pinModeText}>Mode Self-Pickup</Text>
                </View>
                <Text style={styles.pinSwitchHint}>Aktif</Text>
              </View>

              <Text style={styles.pinLabel}>PIN Pengambilan</Text>
              <View style={styles.pinDigitsRow}>
                {pinDigits.map((d, i) => (
                  <View key={i} style={styles.pinDigitBox}>
                    <Text style={styles.pinDigitText}>{d}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.pinCaption}>
                {pickupPin
                  ? `Tunjukkan PIN ini ke kasir ${merchantName} saat mengambil pesanan (${formatRp(totalRp)}).`
                  : `PIN 4-digit muncul otomatis setelah ${merchantName} menandai pesanan Siap Diambil.`}
              </Text>
            </View>
          )}

          {canBuyerCancel && onCancelOrder && (
            <Pressable
              style={[
                styles.completeOrderBtn,
                { backgroundColor: '#FFF1F2', borderWidth: 1.5, borderColor: '#E11D48' },
              ]}
              onPress={() =>
                Alert.alert(
                  'Batalkan Pesanan?',
                  'Pesanan hanya bisa dibatalkan sebelum warung menerima pesanan.',
                  [
                    { text: 'Tidak', style: 'cancel' },
                    { text: 'Ya, Batalkan', style: 'destructive', onPress: onCancelOrder },
                  ],
                )
              }
            >
              <Ionicons name="close-circle" size={18} color="#E11D48" />
              <Text style={[styles.completeOrderText, { color: '#E11D48' }]}>
                Batalkan Pesanan
              </Text>
            </Pressable>
          )}

          {/* Action: Complete & Rate */}
          <Pressable style={styles.completeOrderBtn} onPress={onOrderCompleted}>
            <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
            <Text style={styles.completeOrderText}>Konfirmasi Pesanan Diterima &amp; Beri Rating</Text>
          </Pressable>
        </View>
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
  scrollBody: {
    padding: 16,
    gap: 14,
    paddingBottom: 112,
  },
  toggleCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 5,
    gap: 6,
    ...theme.shadow.sm,
  },
  toggleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: theme.radius.lg,
  },
  toggleActiveGreen: {
    backgroundColor: theme.colors.primaryDark,
  },
  toggleActivePurple: {
    backgroundColor: theme.colors.secondary,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  toggleLabelActive: {
    color: '#FFFFFF',
  },
  toggleSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: theme.colors.secondary,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 12,
    ...theme.shadow.sm,
  },
  cardHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  mutedSmall: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  zoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  zoneBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  linkAction: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  addressIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  addressDetail: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  orderItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  miniStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    padding: 3,
  },
  miniStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStepBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  miniStepVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
    minWidth: 14,
    textAlign: 'center',
  },
  miniStepBtnAdd: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStepBtnAddText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  noteInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.md,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  noteInput: {
    flex: 1,
    fontSize: 12.5,
    color: theme.colors.ink,
    paddingVertical: 0,
  },
  voucherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: theme.radius.xl,
    padding: 13,
  },
  voucherIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voucherTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  voucherSub: {
    fontSize: 11.5,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  paymentList: {
    gap: 9,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 11,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
  },
  paymentRowSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: '#F5FBF8',
  },
  paymentIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  paymentSub: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
    marginTop: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: theme.colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  priceVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  totalDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  totalVal: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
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
  payBtn: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...theme.shadow.lg,
  },
  payBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  countdownPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  countdownText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.accentAmber,
    fontVariant: ['tabular-nums'],
  },
  qrisCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xxl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
    alignItems: 'center',
    gap: 10,
    ...theme.shadow.md,
  },
  qrisHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  qrisLogo: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  qrisStd: {
    fontSize: 10.5,
    color: theme.colors.textMuted,
  },
  qrisVerified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  qrisVerifiedText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  qrisAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  qrisMerchantSub: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    marginTop: -6,
  },
  qrBox: {
    padding: 14,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  qrCenterBadge: {
    position: 'absolute',
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  qrCenterText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  qrisSupportNote: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
  qrisActions: {
    width: '100%',
    gap: 10,
    marginTop: 6,
  },
  qrisSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
  },
  qrisSecondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  qrisPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primaryDark,
  },
  qrisPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  guideSteps: {
    gap: 7,
  },
  guideStepText: {
    fontSize: 12.5,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  mapHero: {
    position: 'relative',
  },
  mapOverlayHeader: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  etaHeroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.ink,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    ...theme.shadow.md,
  },
  etaHeroText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  trackingSheet: {
    marginTop: -20,
    backgroundColor: theme.colors.bg,
    borderTopLeftRadius: theme.radius.xxl,
    borderTopRightRadius: theme.radius.xxl,
    padding: 16,
    gap: 14,
  },
  orderBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderMiniCode: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.textMuted,
    letterSpacing: 0.4,
  },
  orderMainStatus: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.ink,
    marginTop: 2,
  },
  onTheWayPill: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  onTheWayText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  timelineItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  timelineCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineCircleDone: {
    backgroundColor: theme.colors.primary,
  },
  timelineCircleCurrent: {
    backgroundColor: theme.colors.primaryDark,
    borderWidth: 3,
    borderColor: theme.colors.primarySoft,
  },
  timelineLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 13,
    ...theme.shadow.sm,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  driverStar: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.accentAmber,
  },
  driverVehicle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  chatCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinCard: {
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: theme.radius.xl,
    padding: 16,
    gap: 10,
    alignItems: 'center',
  },
  pinTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pinModeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  pinModeText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.secondary,
  },
  pinSwitchHint: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.accentAmber,
  },
  pinLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  pinDigitsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pinDigitBox: {
    width: 48,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  pinDigitText: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  pinCaption: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  completeOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.primary,
    paddingVertical: 13,
    borderRadius: theme.radius.full,
  },
  completeOrderText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
