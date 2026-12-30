import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  calculateOrderBreakdown,
  canUseCod,
  type FulfillmentType,
  type PaymentMethod,
} from '@puro/shared';
import {
  MERCHANTS,
  MENU_ITEMS,
  PROMO_VOUCHERS,
  type MerchantStore,
  type MenuItem,
  type PromoVoucher,
  type SavedAddress,
} from '../data/sandboxData';
import { PurworejoLiveMap } from '../components/PurworejoLiveMap';
import { formatRp, theme } from '../theme';

interface CheckoutProps {
  cart: Record<string, number>;
  selectedAddress: SavedAddress;
  waVerified: boolean;
  onVerifyWa: () => void;
  onAddItem: (item: MenuItem) => void;
  onRemoveItem: (itemId: string) => void;
  onOpenAddressModal: () => void;
  onBack: () => void;
  onPlaceOrder: (payload: {
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
  }) => void;
}

export function CheckoutScreen({
  cart,
  selectedAddress,
  waVerified,
  onVerifyWa,
  onAddItem,
  onRemoveItem,
  onOpenAddressModal,
  onBack,
  onPlaceOrder,
}: CheckoutProps) {
  const insets = useSafeAreaInsets();
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MIDTRANS_QRIS');
  const [note, setNote] = useState('');
  const [selectedVoucher, setSelectedVoucher] = useState<PromoVoucher | null>(
    PROMO_VOUCHERS[0] ?? null,
  );
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [qrisTimer, setQrisTimer] = useState(898);

  useEffect(() => {
    if (!qrisModalOpen) return;
    const t = setInterval(() => setQrisTimer((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [qrisModalOpen]);

  const cartEntries = MENU_ITEMS.filter((i) => (cart[i.id] ?? 0) > 0).map((item) => ({
    item,
    qty: cart[item.id] ?? 0,
  }));

  const fallbackEntries: Array<{ item: MenuItem; qty: number }> =
    cartEntries.length > 0 ? cartEntries : [{ item: MENU_ITEMS[0]!, qty: 1 }];

  const firstMerchant: MerchantStore =
    MERCHANTS.find((m) => m.id === fallbackEntries[0]!.item.merchantId) ?? MERCHANTS[0]!;

  const itemsSubtotalRp = fallbackEntries.reduce(
    (sum, e) => sum + e.item.priceRp * e.qty,
    0,
  );

  const breakdown = calculateOrderBreakdown({
    serviceType: firstMerchant.service,
    fulfillmentType: fulfillment,
    itemsSubtotalRp,
    distanceMeters: Math.round(selectedAddress.distanceKm * 1000),
  });

  const voucherDiscount =
    selectedVoucher && itemsSubtotalRp >= selectedVoucher.minOrderRp
      ? selectedVoucher.discountRp
      : 0;
  const finalPayableRp = Math.max(0, breakdown.grandTotalRp - voucherDiscount);

  const codCheck = canUseCod({
    fulfillmentType: fulfillment,
    grandTotalRp: finalPayableRp,
    phoneVerified: waVerified,
    codBlocked: false,
  });

  const handleConfirm = () => {
    if (paymentMethod === 'COD') {
      onPlaceOrder({
        fulfillment,
        paymentMethod,
        totalRp: finalPayableRp,
        merchantName: firstMerchant.name,
        items: fallbackEntries,
      });
      return;
    }
    setQrisTimer(898);
    setQrisModalOpen(true);
  };

  const mins = String(Math.floor(qrisTimer / 60)).padStart(2, '0');
  const secs = String(qrisTimer % 60).padStart(2, '0');

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 12) + 6 },
        ]}
      >
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="chevron-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topBarTitle}>Checkout Pesanan</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Fulfillment Switch: Antar Driver vs Ambil Sendiri */}
        <View style={styles.segmentWrap}>
          {(
            [
              { key: 'DELIVERY' as const, label: 'Antar Driver', icon: 'bicycle' as const },
              { key: 'SELF_PICKUP' as const, label: 'Ambil Sendiri', icon: 'walk' as const },
            ]
          ).map((opt) => {
            const active = fulfillment === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setFulfillment(opt.key)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Ionicons
                  name={opt.icon}
                  size={16}
                  color={active ? '#FFFFFF' : theme.colors.textSecondary}
                />
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Address / Pickup Card */}
        <Pressable style={styles.card} onPress={onOpenAddressModal}>
          <View style={styles.rowBetween}>
            <View style={styles.rowGap8}>
              <View style={styles.greenDotIcon}>
                <Ionicons
                  name={fulfillment === 'DELIVERY' ? 'location' : 'storefront'}
                  size={16}
                  color={theme.colors.primary}
                />
              </View>
              <View>
                <Text style={styles.cardEyebrow}>
                  {fulfillment === 'DELIVERY' ? 'ALAMAT PENGANTARAN' : 'LOKASI AMBIL SENDIRI'}
                </Text>
                <Text style={styles.cardTitle}>
                  {fulfillment === 'DELIVERY'
                    ? `${selectedAddress.label} · ${selectedAddress.district}`
                    : firstMerchant.name}
                </Text>
              </View>
            </View>
            {fulfillment === 'DELIVERY' && (
              <Text style={styles.linkText}>Ubah</Text>
            )}
          </View>
          <Text style={styles.mutedText}>
            {fulfillment === 'DELIVERY'
              ? `${selectedAddress.address} (${selectedAddress.detail})`
              : `${firstMerchant.address} · Gratis ongkir & tanpa antre`}
          </Text>
        </Pressable>

        {/* Cart Items Summary */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{firstMerchant.name}</Text>
            <Text style={styles.greenChip}>Harga Warung</Text>
          </View>
          {fallbackEntries.map(({ item, qty }) => (
            <View key={item.id} style={styles.cartRow}>
              <Image source={{ uri: item.imageUrl }} style={styles.cartThumb} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cartItemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.cartItemPrice}>{formatRp(item.priceRp)}</Text>
              </View>
              <View style={styles.qtyBox}>
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => onRemoveItem(item.id)}
                >
                  <Ionicons name="remove" size={14} color={theme.colors.ink} />
                </Pressable>
                <Text style={styles.qtyText}>{qty}</Text>
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => onAddItem(item)}
                >
                  <Ionicons name="add" size={14} color={theme.colors.ink} />
                </Pressable>
              </View>
            </View>
          ))}
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Catatan untuk warung / driver (cth: tidak pedas)..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.noteInput}
          />
        </View>

        {/* Promo Vouchers */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Voucher Hemat Purworejo</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {PROMO_VOUCHERS.map((v) => {
              const active = selectedVoucher?.code === v.code;
              const eligible = itemsSubtotalRp >= v.minOrderRp;
              return (
                <Pressable
                  key={v.code}
                  onPress={() => setSelectedVoucher(active ? null : v)}
                  style={[
                    styles.voucherCard,
                    active && styles.voucherCardActive,
                    !eligible && { opacity: 0.5 },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.voucherCode}>{v.code}</Text>
                    {active && (
                      <Ionicons name="checkmark-circle" size={15} color={theme.colors.primary} />
                    )}
                  </View>
                  <Text style={styles.voucherTitle}>{v.title}</Text>
                  <Text style={styles.voucherSub}>Min. {formatRp(v.minOrderRp)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Payment Method Selector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Metode Pembayaran</Text>
          {(
            [
              {
                key: 'MIDTRANS_QRIS' as PaymentMethod,
                title: 'QRIS Midtrans (Instan)',
                sub: 'Bebas biaya tambahan QRIS · Scan dari GoPay, Dana, ShopeePay, m-Banking',
                icon: 'qr-code-outline' as const,
                allowed: true,
              },
              {
                key: 'MIDTRANS_VA' as PaymentMethod,
                title: 'Virtual Account (BRI / BCA / Mandiri)',
                sub: 'Verifikasi otomatis via Midtrans Sandbox',
                icon: 'card-outline' as const,
                allowed: true,
              },
              {
                key: 'COD' as PaymentMethod,
                title: 'Bayar Tunai / COD',
                sub: codCheck.allowed
                  ? 'Siapkan uang pas saat driver tiba (maks Rp50.000)'
                  : codCheck.reason ?? 'Tidak tersedia untuk pesanan ini',
                icon: 'cash-outline' as const,
                allowed: codCheck.allowed,
              },
            ]
          ).map((opt) => {
            const active = paymentMethod === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  if (opt.allowed) setPaymentMethod(opt.key);
                  else if (!waVerified && opt.key === 'COD') setWaModalOpen(true);
                }}
                style={[
                  styles.payRow,
                  active && styles.payRowActive,
                  !opt.allowed && { opacity: 0.65 },
                ]}
              >
                <View style={styles.payIconWrap}>
                  <Ionicons
                    name={opt.icon}
                    size={18}
                    color={active ? theme.colors.primary : theme.colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payTitle}>{opt.title}</Text>
                  <Text style={styles.paySub}>{opt.sub}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioInner} />}
                </View>
              </Pressable>
            );
          })}

          {!waVerified && (
            <Pressable style={styles.waBanner} onPress={() => setWaModalOpen(true)}>
              <Ionicons name="logo-whatsapp" size={18} color={theme.colors.whatsapp} />
              <Text style={styles.waBannerText}>
                Verifikasi WhatsApp Rp0 (1 ketuk) agar fitur COD aktif
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.primaryDark} />
            </Pressable>
          )}
        </View>

        {/* Transparent Breakdown (Zero QRIS Surcharge - BI Compliant) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rincian Pembayaran</Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Subtotal Produk</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.itemsSubtotalRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              {fulfillment === 'DELIVERY' ? 'Ongkir Driver' : 'Ongkir (Self-Pickup)'}
            </Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.deliveryFeeRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya Layanan Aplikasi</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.buyerPlatformFeeRp)}</Text>
          </View>
          {voucherDiscount > 0 && (
            <View style={styles.kvRow}>
              <Text style={[styles.kvLabel, { color: theme.colors.primary }]}>
                Voucher ({selectedVoucher?.code})
              </Text>
              <Text style={[styles.kvVal, { color: theme.colors.primary }]}>
                -{formatRp(voucherDiscount)}
              </Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Bayar</Text>
            <Text style={styles.totalVal}>{formatRp(finalPayableRp)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Confirm Bar */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 12) + 4 },
        ]}
      >
        <View>
          <Text style={styles.footerLabel}>Total Tagihan</Text>
          <Text style={styles.footerPrice}>{formatRp(finalPayableRp)}</Text>
        </View>
        <Pressable style={styles.footerCta} onPress={handleConfirm}>
          <Text style={styles.footerCtaText}>
            {paymentMethod === 'COD' ? 'Pesan COD Sekarang' : 'Bayar & Pesan'}
          </Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Midtrans QRIS Sandbox Payment Modal */}
      <Modal visible={qrisModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.modalBadge}>MIDTRANS SANDBOX · QRIS</Text>
                <Text style={styles.modalTitle}>Selesaikan Pembayaran</Text>
              </View>
              <Pressable onPress={() => setQrisModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.ink} />
              </Pressable>
            </View>

            <View style={styles.qrisBox}>
              <Ionicons name="qr-code" size={136} color={theme.colors.ink} />
              <Text style={styles.qrisAmount}>{formatRp(finalPayableRp)}</Text>
              <Text style={styles.qrisTimer}>
                Kedaluwarsa dalam {mins}:{secs} · NMID ID1026000018829
              </Text>
            </View>

            <Text style={styles.modalNote}>
              Mode Sandbox: klik tombol hijau di bawah untuk mensimulasikan webhook Midtrans
              &quot;settlement&quot; berhasil secara instan.
            </Text>

            <Pressable
              style={styles.modalPrimaryBtn}
              onPress={() => {
                setQrisModalOpen(false);
                onPlaceOrder({
                  fulfillment,
                  paymentMethod,
                  totalRp: finalPayableRp,
                  merchantName: firstMerchant.name,
                  items: fallbackEntries,
                });
              }}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.modalPrimaryText}>Simulasi Bayar Lunas (Sandbox)</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Reverse WhatsApp Rp0 Verification Modal */}
      <Modal visible={waModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalBadge}>VERIFIKASI WHATSAPP RP0</Text>
            <Text style={styles.modalTitle}>Aktifkan COD Tanpa Biaya OTP</Text>
            <Text style={styles.modalNote}>
              Di mode produksi, kamu cukup mengirim 1 pesan kode otomatis ke WhatsApp Resmi
              Puro (Rp0 biaya OTP). Di sandbox ini, ketuk tombol di bawah untuk langsung
              memverifikasi akunmu.
            </Text>
            <Pressable
              style={styles.modalPrimaryBtn}
              onPress={() => {
                onVerifyWa();
                setWaModalOpen(false);
              }}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
              <Text style={styles.modalPrimaryText}>Verifikasi WA Sekarang (Simulasi)</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

interface TrackingProps {
  order: {
    code: string;
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
  };
  onOpenSupport: () => void;
  onGoHome: () => void;
}

const STEPS = ['Dikonfirmasi', 'Disiapkan', 'Di Jalan', 'Selesai'];

export function TrackingScreen({ order, onOpenSupport, onGoHome }: TrackingProps) {
  const insets = useSafeAreaInsets();
  const [stepIndex, setStepIndex] = useState(2);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [driverMsgs, setDriverMsgs] = useState([
    { id: 'd1', from: 'DRIVER', text: 'Halo kak, pesanan sudah saya ambil dari warung. OTW Jl. A. Yani ya!', time: '09:24' },
  ]);
  const [rating, setRating] = useState(0);

  const etaMins = Math.max(0, (3 - stepIndex) * 5 + 1);
  const distKm = Math.max(0.1, (3 - stepIndex) * 0.9 + 0.3);

  const sendDriverMsg = () => {
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    setDriverMsgs((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, from: 'USER', text, time: 'Baru saja' },
      { id: `d-${Date.now() + 1}`, from: 'DRIVER', text: 'Siap kak, sebentar lagi sampai depan pagar hijau!', time: 'Baru saja' },
    ]);
  };

  return (
    <View style={styles.root}>
      {/* Floating Header over Live Map */}
      <View
        style={[
          styles.trackHeader,
          { paddingTop: Math.max(insets.top, 12) + 6 },
        ]}
      >
        <Pressable style={styles.iconBtn} onPress={onGoHome}>
          <Ionicons name="chevron-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={styles.orderCodePill}>
          <Text style={styles.orderCodeText}>Order #{order.code}</Text>
        </View>
        <Pressable style={styles.iconBtn} onPress={onOpenSupport}>
          <Ionicons name="headset-outline" size={19} color={theme.colors.ink} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Live Purworejo Map OR Self-Pickup PIN Card */}
        {order.fulfillment === 'DELIVERY' ? (
          <PurworejoLiveMap
            stepIndex={stepIndex}
            merchantName={order.merchantName}
            etaMins={etaMins}
            distanceKm={distKm}
          />
        ) : (
          <View style={styles.pickupPinBanner}>
            <Text style={styles.pickupPinEyebrow}>PIN PENGAMBILAN SELF-PICKUP</Text>
            <Text style={styles.pickupPinCode}>4 8 2 9</Text>
            <Text style={styles.pickupPinSub}>
              Tunjukkan PIN ini ke kasir {order.merchantName} saat mengambil pesananmu.
            </Text>
          </View>
        )}

        {/* Bottom Sheet Style Status Card (Modeled on Reference 3) */}
        <View style={styles.trackSheet}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.trackSub}>
                {stepIndex >= 3 ? 'Pesanan telah diterima' : 'Estimasi tiba dalam'}
              </Text>
              <Text style={styles.trackBigEta}>
                {stepIndex >= 3 ? 'Selesai!' : `${etaMins} menit`}
              </Text>
            </View>
            <View style={styles.onTimeBadge}>
              <Text style={styles.onTimeText}>
                {stepIndex >= 3 ? 'Lunas' : 'Tepat Waktu'}
              </Text>
            </View>
          </View>

          {/* 4-Segment Progress Stepper */}
          <View style={styles.stepBarRow}>
            {STEPS.map((label, idx) => {
              const done = idx <= stepIndex;
              return (
                <View key={label} style={styles.stepCol}>
                  <View style={[styles.stepTrack, done && styles.stepTrackActive]} />
                  <Text style={[styles.stepLabel, done && styles.stepLabelActive]}>
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Sandbox Step Simulator Control */}
          <Pressable
            style={styles.simBtn}
            onPress={() => setStepIndex((i) => (i >= 3 ? 0 : i + 1))}
          >
            <Ionicons name="play-skip-forward-outline" size={15} color={theme.colors.primaryDark} />
            <Text style={styles.simBtnText}>
              Simulasi Sandbox: {stepIndex >= 3 ? 'Ulangi dari Dikonfirmasi' : `Lanjut ke "${STEPS[stepIndex + 1]}"`}
            </Text>
          </Pressable>

          {/* Driver Card (Modeled on Reference 3) */}
          {order.fulfillment === 'DELIVERY' && (
            <View style={styles.driverCard}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>BS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>Budi Santoso</Text>
                <View style={styles.rowGap8}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.driverMeta}>4.9 · Honda Beat AA 4512 CL</Text>
                </View>
              </View>
              <Pressable style={styles.driverActionOutline} onPress={() => setChatOpen(true)}>
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.colors.ink} />
              </Pressable>
              <Pressable style={styles.driverActionGreen} onPress={() => setChatOpen(true)}>
                <Ionicons name="call" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          )}

          {/* Rating Prompt when Completed */}
          {stepIndex >= 3 && (
            <View style={styles.rateCard}>
              <Text style={styles.cardTitle}>Beri Rating untuk Warung &amp; Driver</Text>
              <View style={styles.starPickRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setRating(s)}>
                    <Ionicons
                      name={s <= rating ? 'star' : 'star-outline'}
                      size={30}
                      color="#F59E0B"
                    />
                  </Pressable>
                ))}
              </View>
              {rating > 0 && (
                <Text style={styles.rateThanks}>
                  Terima kasih! Ulasan {rating}★ tersimpan untuk {order.merchantName}.
                </Text>
              )}
            </View>
          )}

          {/* Ordered Items Summary */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Ringkasan Pesanan</Text>
              <Text style={styles.mutedText}>{order.paymentMethod.replace('MIDTRANS_', '')}</Text>
            </View>
            {order.items.map(({ item, qty }) => (
              <View key={item.id} style={styles.orderItemRow}>
                <Image source={{ uri: item.imageUrl }} style={styles.orderItemThumb} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderItemName}>{item.name}</Text>
                  <Text style={styles.mutedText}>{qty}× · {item.unitLabel}</Text>
                </View>
                <Text style={styles.kvVal}>{formatRp(item.priceRp * qty)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Dibayar</Text>
              <Text style={styles.totalVal}>{formatRp(order.totalRp)}</Text>
            </View>
          </View>

          <Pressable style={styles.helpBtn} onPress={onOpenSupport}>
            <Ionicons name="shield-checkmark-outline" size={16} color={theme.colors.purple} />
            <Text style={styles.helpBtnText}>Ada kendala pesanan? Hubungi CS Puro</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* In-App Driver Chat Modal */}
      <Modal visible={chatOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Chat Driver · Budi Santoso</Text>
              <Pressable onPress={() => setChatOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.ink} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 240 }} contentContainerStyle={{ gap: 8 }}>
              {driverMsgs.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.chatBubble,
                    m.from === 'USER' ? styles.chatBubbleUser : styles.chatBubbleDriver,
                  ]}
                >
                  <Text
                    style={[
                      styles.chatText,
                      m.from === 'USER' && { color: '#FFFFFF' },
                    ]}
                  >
                    {m.text}
                  </Text>
                  <Text
                    style={[
                      styles.chatTime,
                      m.from === 'USER' && { color: '#D1FADF' },
                    ]}
                  >
                    {m.time}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <View style={styles.chatInputRow}>
              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="Tulis pesan untuk driver..."
                placeholderTextColor={theme.colors.textMuted}
                style={styles.chatInput}
              />
              <Pressable style={styles.chatSendBtn} onPress={sendDriverMsg}>
                <Ionicons name="send" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  topBarTitle: { fontSize: 16.5, fontWeight: '800', color: theme.colors.ink },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: { padding: 16, gap: 12, paddingBottom: 110 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E9EFEC',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: theme.colors.primary,
    ...theme.shadow.sm,
  },
  segmentText: { fontSize: 13.5, fontWeight: '700', color: theme.colors.textSecondary },
  segmentTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  greenDotIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardEyebrow: { fontSize: 10, fontWeight: '800', color: theme.colors.primary, letterSpacing: 0.5 },
  cardTitle: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  mutedText: { fontSize: 12, color: theme.colors.textMuted, lineHeight: 17 },
  linkText: { fontSize: 13, fontWeight: '800', color: theme.colors.primary },
  greenChip: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  cartThumb: { width: 46, height: 46, borderRadius: 10 },
  cartItemName: { fontSize: 13.5, fontWeight: '700', color: theme.colors.ink },
  cartItemPrice: { fontSize: 12.5, fontWeight: '700', color: theme.colors.primary },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  qtyBtn: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 13, fontWeight: '800', color: theme.colors.ink },
  noteInput: {
    backgroundColor: theme.colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
    color: theme.colors.ink,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  voucherCard: {
    width: 196,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
    gap: 3,
  },
  voucherCardActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  voucherCode: { fontSize: 11, fontWeight: '800', color: theme.colors.primaryDark },
  voucherTitle: { fontSize: 12.5, fontWeight: '800', color: theme.colors.ink },
  voucherSub: { fontSize: 11, color: theme.colors.textMuted },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
  },
  payRowActive: {
    borderColor: theme.colors.primary,
    backgroundColor: '#F5FCF8',
  },
  payIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payTitle: { fontSize: 13.5, fontWeight: '700', color: theme.colors.ink },
  paySub: { fontSize: 11, color: theme.colors.textMuted, marginTop: 1 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: theme.colors.primary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.primary },
  waBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.primaryLight,
    padding: 10,
    borderRadius: 10,
  },
  waBannerText: { flex: 1, fontSize: 12, fontWeight: '700', color: theme.colors.primaryDark },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between' },
  kvLabel: { fontSize: 13, color: theme.colors.textSecondary },
  kvVal: { fontSize: 13, fontWeight: '700', color: theme.colors.ink },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    paddingTop: 10,
    marginTop: 2,
  },
  totalLabel: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  totalVal: { fontSize: 16.5, fontWeight: '800', color: theme.colors.primaryDark },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerLabel: { fontSize: 11, color: theme.colors.textMuted, fontWeight: '600' },
  footerPrice: { fontSize: 17, fontWeight: '800', color: theme.colors.ink },
  footerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
  },
  footerCtaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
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
    gap: 14,
  },
  modalBadge: { fontSize: 10.5, fontWeight: '800', color: theme.colors.primary, letterSpacing: 0.6 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: theme.colors.ink },
  qrisBox: {
    alignItems: 'center',
    backgroundColor: theme.colors.bg,
    borderRadius: 16,
    padding: 18,
    gap: 6,
  },
  qrisAmount: { fontSize: 22, fontWeight: '800', color: theme.colors.ink },
  qrisTimer: { fontSize: 12, color: theme.colors.textMuted, fontWeight: '600' },
  modalNote: { fontSize: 12.5, color: theme.colors.textSecondary, lineHeight: 18 },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  modalPrimaryText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
  trackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  orderCodePill: {
    backgroundColor: theme.colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  orderCodeText: { fontSize: 12.5, fontWeight: '800', color: theme.colors.ink },
  pickupPinBanner: {
    backgroundColor: '#0F663C',
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  pickupPinEyebrow: { color: '#D1FADF', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  pickupPinCode: { color: '#F5B82E', fontSize: 36, fontWeight: '900', letterSpacing: 6 },
  pickupPinSub: { color: '#FFFFFF', fontSize: 12.5, textAlign: 'center' },
  trackSheet: {
    marginTop: -14,
    backgroundColor: theme.colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    gap: 14,
  },
  trackSub: { fontSize: 12.5, color: theme.colors.textMuted, fontWeight: '600' },
  trackBigEta: { fontSize: 26, fontWeight: '800', color: theme.colors.ink },
  onTimeBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
  },
  onTimeText: { fontSize: 12, fontWeight: '800', color: theme.colors.primaryDark },
  stepBarRow: { flexDirection: 'row', gap: 6 },
  stepCol: { flex: 1, gap: 5 },
  stepTrack: { height: 5, borderRadius: 3, backgroundColor: '#DCE4DF' },
  stepTrackActive: { backgroundColor: theme.colors.primary },
  stepLabel: { fontSize: 10.5, fontWeight: '600', color: theme.colors.textMuted },
  stepLabelActive: { color: theme.colors.primaryDark, fontWeight: '800' },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.primaryLight,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BEE3CE',
  },
  simBtnText: { fontSize: 12, fontWeight: '700', color: theme.colors.primaryDark },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarText: { fontSize: 15, fontWeight: '800', color: theme.colors.amber },
  driverName: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  driverMeta: { fontSize: 12, color: theme.colors.textMuted },
  driverActionOutline: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverActionGreen: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  starPickRow: { flexDirection: 'row', gap: 10 },
  rateThanks: { fontSize: 12, fontWeight: '700', color: theme.colors.primary },
  orderItemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  orderItemThumb: { width: 42, height: 42, borderRadius: 9 },
  orderItemName: { fontSize: 13.5, fontWeight: '700', color: theme.colors.ink },
  helpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: theme.colors.purpleLight,
    paddingVertical: 12,
    borderRadius: 12,
  },
  helpBtnText: { fontSize: 13, fontWeight: '800', color: theme.colors.purple },
  chatBubble: { padding: 10, borderRadius: 12, maxWidth: '82%' },
  chatBubbleDriver: { alignSelf: 'flex-start', backgroundColor: theme.colors.bg },
  chatBubbleUser: { alignSelf: 'flex-end', backgroundColor: theme.colors.primary },
  chatText: { fontSize: 13, color: theme.colors.ink, lineHeight: 18 },
  chatTime: { fontSize: 10, color: theme.colors.textMuted, marginTop: 3 },
  chatInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chatInput: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: theme.colors.ink,
  },
  chatSendBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
