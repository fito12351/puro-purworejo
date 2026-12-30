import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  calculateOrderBreakdown,
  canUseCod,
  type FulfillmentType,
  type PaymentMethod,
  type ServiceType,
} from '@puro/shared';
import { softyPuroTokens } from '@puro/ui-softy';

const C = softyPuroTokens.colors;

type BuyerScreen = 'HOME' | 'CHECKOUT' | 'TRACKING' | 'SUPPORT' | 'PROFILE';

const DEMO_MERCHANTS = [
  {
    id: 'm-1',
    name: 'Warung Bu Siti — Dawet Ireng & Nasi Goreng',
    service: 'PURO_FOOD' as ServiceType,
    area: 'Alun-Alun Purworejo · 1,4 km',
    rating: '4,9',
    selfPickup: true,
    samplePriceRp: 30_000,
  },
  {
    id: 'm-2',
    name: 'Toko Oleh-Oleh Clorot & Geblek Mbak Sari',
    service: 'PURO_MART' as ServiceType,
    area: 'Bayan, Purworejo · 3,1 km',
    rating: '4,8',
    selfPickup: true,
    samplePriceRp: 24_000,
  },
];

function rp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export default function BuyerApp() {
  const [screen, setScreen] = useState<BuyerScreen>('HOME');
  const [serviceType, setServiceType] = useState<ServiceType>('PURO_FOOD');
  const [fulfillment, setFulfillment] = useState<FulfillmentType>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MIDTRANS_QRIS');
  const [waVerified, setWaVerified] = useState(false);

  const breakdown = calculateOrderBreakdown({
    serviceType,
    fulfillmentType: serviceType === 'PURO_KIRIM' ? 'DELIVERY' : fulfillment,
    itemsSubtotalRp: serviceType === 'PURO_KIRIM' ? 0 : 30_000,
    distanceMeters: 3000,
    deliveryFeeOverrideRp: serviceType === 'PURO_KIRIM' ? undefined : 8_000,
  });

  const codCheck = canUseCod({
    fulfillmentType: serviceType === 'PURO_KIRIM' ? 'DELIVERY' : fulfillment,
    grandTotalRp: breakdown.grandTotalRp,
    phoneVerified: waVerified,
    codBlocked: false,
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header Puro Hijau Purworejo */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>puro</Text>
          <Text style={styles.zoneText}>Wave 1 Aktif · Purworejo Kota – Kutoarjo</Text>
        </View>
        <View style={styles.badgePill}>
          <Text style={styles.badgeText}>Komisi UMKM 5%</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {screen === 'HOME' && (
          <View style={styles.stack}>
            {/* 3 Layanan Utama */}
            <Text style={styles.sectionTitle}>Layanan Purworejo</Text>
            <View style={styles.row3}>
              {[
                { type: 'PURO_FOOD' as ServiceType, label: 'PuroFood', bg: C.surfaceYellow },
                { type: 'PURO_MART' as ServiceType, label: 'PuroMart', bg: C.surfacePurple },
                { type: 'PURO_KIRIM' as ServiceType, label: 'PuroKirim', bg: C.surfaceGreen },
              ].map((svc) => (
                <Pressable
                  key={svc.type}
                  onPress={() => {
                    setServiceType(svc.type);
                    if (svc.type === 'PURO_KIRIM') setFulfillment('DELIVERY');
                    setScreen('CHECKOUT');
                  }}
                  style={[styles.softyCard, styles.serviceTile, { backgroundColor: svc.bg }]}
                >
                  <Text style={styles.serviceLabel}>{svc.label}</Text>
                  <Text style={styles.serviceSub}>
                    {svc.type === 'PURO_KIRIM' ? 'Kirim Paket' : 'Antar / Ambil'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Daftar UMKM Terdekat */}
            <Text style={styles.sectionTitle}>UMKM Pilihan Purworejo</Text>
            {DEMO_MERCHANTS.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  setServiceType(m.service);
                  setScreen('CHECKOUT');
                }}
                style={styles.softyCard}
              >
                <Text style={styles.cardTitle}>{m.name}</Text>
                <Text style={styles.muted}>{m.area} · ★ {m.rating}</Text>
                <View style={styles.tagRow}>
                  <Text style={styles.tagGreen}>Bisa Self-Pickup</Text>
                  <Text style={styles.tagPurple}>Harga Warung Asli</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {screen === 'CHECKOUT' && (
          <View style={styles.stack}>
            <Text style={styles.sectionTitle}>Checkout · {serviceType.replace('_', ' ')}</Text>

            {serviceType !== 'PURO_KIRIM' && (
              <View style={styles.row2}>
                {(['DELIVERY', 'SELF_PICKUP'] as const).map((mode) => (
                  <Pressable
                    key={mode}
                    onPress={() => setFulfillment(mode)}
                    style={[
                      styles.softyBtn,
                      {
                        flex: 1,
                        backgroundColor: fulfillment === mode ? C.accent : C.bgPage,
                      },
                    ]}
                  >
                    <Text style={styles.btnText}>
                      {mode === 'DELIVERY' ? 'Antar Driver' : 'Ambil Sendiri'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Rincian Biaya Transparan (Tanpa Surcharge QRIS!) */}
            <View style={styles.softyCard}>
              <Text style={styles.cardTitle}>Rincian Pembayaran</Text>
              <View style={styles.kvRow}>
                <Text>Subtotal Produk</Text>
                <Text style={styles.price}>{rp(breakdown.itemsSubtotalRp)}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text>Ongkir Driver</Text>
                <Text style={styles.price}>{rp(breakdown.deliveryFeeRp)}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text>Biaya Layanan Aplikasi</Text>
                <Text style={styles.price}>{rp(breakdown.buyerPlatformFeeRp)}</Text>
              </View>
              <View style={[styles.kvRow, styles.totalDivider]}>
                <Text style={styles.cardTitle}>Total Bayar</Text>
                <Text style={[styles.price, { fontSize: 18 }]}>{rp(breakdown.grandTotalRp)}</Text>
              </View>
            </View>

            {/* Metode Bayar: QRIS Default + COD Guard */}
            <View style={styles.softyCard}>
              <Text style={styles.cardTitle}>Metode Pembayaran</Text>
              <Pressable
                onPress={() => setPaymentMethod('MIDTRANS_QRIS')}
                style={[
                  styles.payOption,
                  paymentMethod === 'MIDTRANS_QRIS' && styles.payOptionActive,
                ]}
              >
                <Text style={styles.btnText}>QRIS Midtrans (Direkomendasikan)</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  if (codCheck.allowed) setPaymentMethod('COD');
                }}
                style={[
                  styles.payOption,
                  paymentMethod === 'COD' && styles.payOptionActive,
                  !codCheck.allowed && { opacity: 0.55 },
                ]}
              >
                <Text style={styles.btnText}>Tunai / COD (Maks Rp50.000)</Text>
                {!codCheck.allowed && <Text style={styles.muted}>{codCheck.reason}</Text>}
              </Pressable>

              {!waVerified && (
                <Pressable
                  onPress={() => setWaVerified(true)}
                  style={[styles.softyBtn, { backgroundColor: C.surfaceGreen, marginTop: 8 }]}
                >
                  <Text style={styles.btnText}>Verifikasi WhatsApp Rp0 (Aktifkan COD)</Text>
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={() => setScreen('TRACKING')}
              style={[styles.softyBtn, { backgroundColor: C.accent }]}
            >
              <Text style={styles.btnText}>Konfirmasi &amp; Bayar {rp(breakdown.grandTotalRp)}</Text>
            </Pressable>
          </View>
        )}

        {screen === 'TRACKING' && (
          <View style={styles.stack}>
            <View style={[styles.softyCard, { backgroundColor: C.surfaceYellow }]}>
              <Text style={styles.cardTitle}>
                {fulfillment === 'SELF_PICKUP'
                  ? 'Pesanan Siap Diambil! PIN: 4829'
                  : 'Driver Menuju Alamatmu (Live Map)'}
              </Text>
              <Text style={styles.muted}>
                {fulfillment === 'SELF_PICKUP'
                  ? 'Tunjukkan PIN 4-digit ini ke kasir warung saat mengambil pesanan.'
                  : 'Budi Santoso · Honda Beat AA 4512 CL · Estimasi 6 menit'}
              </Text>
            </View>
            <Pressable
              onPress={() => setScreen('SUPPORT')}
              style={[styles.softyBtn, { backgroundColor: C.bgPage }]}
            >
              <Text style={styles.btnText}>Laporkan Masalah Order Ini (CS Puro)</Text>
            </Pressable>
          </View>
        )}

        {screen === 'SUPPORT' && (
          <View style={styles.stack}>
            <View style={[styles.softyCard, { backgroundColor: C.surfacePurple }]}>
              <Text style={styles.cardTitle}>Pusat Bantuan &amp; Customer Service</Text>
              <Text style={styles.muted}>
                Jam layanan 08.00 – 21.00 WIB. Laporkan kendala pesanan, makanan tumpah, atau
                selisih pembayaran langsung via Live Chat CS atau WhatsApp Resmi Puro.
              </Text>
            </View>
          </View>
        )}

        {screen === 'PROFILE' && (
          <View style={styles.stack}>
            <View style={styles.softyCard}>
              <Text style={styles.cardTitle}>Akun Pembeli Puro</Text>
              <Text style={styles.muted}>
                Login Google Sign-In aktif · Status WA:{' '}
                {waVerified ? 'Terverifikasi (COD Aktif)' : 'Belum Verifikasi'}
              </Text>
            </View>
            <View style={[styles.softyCard, { backgroundColor: '#FDECEC' }]}>
              <Text style={[styles.cardTitle, { color: C.danger }]}>Hapus Akun Permanen</Text>
              <Text style={styles.muted}>
                Kepatuhan Google Play Store: ajukan penghapusan akun &amp; data pribadi Anda kapan
                saja melalui menu ini atau puro.id/delete-account.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Navigation */}
      <View style={styles.tabBar}>
        {(
          [
            ['HOME', 'Beranda'],
            ['TRACKING', 'Pesanan'],
            ['SUPPORT', 'CS'],
            ['PROFILE', 'Profil'],
          ] as const
        ).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setScreen(key)}
            style={[styles.tabBtn, screen === key && styles.tabBtnActive]}
          >
            <Text style={[styles.tabLabel, screen === key && { color: '#fff' }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F6FBF8' },
  header: {
    backgroundColor: C.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: C.ink,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 28, fontWeight: '800', color: '#fff' },
  zoneText: { fontSize: 12, fontWeight: '700', color: '#DDF6EA' },
  badgePill: {
    backgroundColor: C.accent,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: C.ink,
  },
  badgeText: { fontSize: 12, fontWeight: '800', color: C.ink },
  content: { padding: 16, paddingBottom: 32 },
  stack: { gap: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: C.ink },
  row3: { flexDirection: 'row', gap: 10 },
  row2: { flexDirection: 'row', gap: 10 },
  softyCard: {
    backgroundColor: C.bgPage,
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 22,
    padding: 16,
    gap: 6,
  },
  serviceTile: { flex: 1, alignItems: 'center', paddingVertical: 18 },
  serviceLabel: { fontSize: 16, fontWeight: '800', color: C.ink },
  serviceSub: { fontSize: 11, fontWeight: '700', color: C.textMuted },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  muted: { fontSize: 13, color: C.textMuted },
  tagRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  tagGreen: {
    backgroundColor: C.surfaceGreen,
    color: C.primaryDeep,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagPurple: {
    backgroundColor: C.surfacePurple,
    color: C.secondary,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  softyBtn: {
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  btnText: { fontSize: 15, fontWeight: '800', color: C.ink },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalDivider: { borderTopWidth: 1, borderTopColor: C.divider, marginTop: 6, paddingTop: 8 },
  price: { fontWeight: '800', color: C.ink },
  payOption: {
    borderWidth: 2,
    borderColor: C.divider,
    borderRadius: 14,
    padding: 12,
    marginTop: 6,
  },
  payOptionActive: { borderColor: C.ink, backgroundColor: C.surfaceYellow },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 2,
    borderTopColor: C.ink,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: C.primary,
    borderWidth: 2,
    borderColor: C.ink,
  },
  tabLabel: { fontSize: 13, fontWeight: '800', color: C.ink },
});
