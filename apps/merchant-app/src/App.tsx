import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { OrderStatus } from '@puro/shared';
import { softyPuroTokens } from '@puro/ui-softy';

const C = softyPuroTokens.colors;

type MerchantTab = 'ORDERS' | 'CATALOG' | 'WALLET' | 'SUPPORT';

function rp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export default function MerchantApp() {
  const [tab, setTab] = useState<MerchantTab>('ORDERS');
  const [isOpen, setIsOpen] = useState(true);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('WAITING_MERCHANT');
  const [pickupPinInput, setPickupPinInput] = useState('');
  const [pendingBalanceRp] = useState(142_500);
  const [availableBalanceRp, setAvailableBalanceRp] = useState(285_000);
  const [withdrawMsg, setWithdrawMsg] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header Ungu Manggis Kaligesing */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>PuroMitra</Text>
          <Text style={styles.sub}>Warung Bu Siti · Komisi Ringan 5%</Text>
        </View>
        <Pressable
          onPress={() => setIsOpen((v) => !v)}
          style={[styles.statusPill, { backgroundColor: isOpen ? C.primary : C.danger }]}
        >
          <Text style={styles.statusText}>{isOpen ? 'TOKO BUKA' : 'TOKO TUTUP'}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'ORDERS' && (
          <View style={styles.stack}>
            <Text style={styles.sectionTitle}>Pesanan Masuk Real-Time</Text>
            <View style={[styles.softyCard, { backgroundColor: C.surfaceYellow }]}>
              <Text style={styles.cardTitle}>PURO-20261230-0042 · Self-Pickup (QRIS Lunas)</Text>
              <Text style={styles.muted}>1× Nasi Goreng + 1× Dawet Ireng · Bersih: Rp28.500</Text>
              <Text style={styles.statusTag}>Status: {orderStatus}</Text>

              {orderStatus === 'WAITING_MERCHANT' && (
                <View style={styles.row2}>
                  <Pressable
                    onPress={() => setOrderStatus('MERCHANT_PREPARING')}
                    style={[styles.softyBtn, { flex: 1, backgroundColor: C.primary }]}
                  >
                    <Text style={[styles.btnText, { color: '#fff' }]}>Terima Pesanan</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setOrderStatus('CANCELLED')}
                    style={[styles.softyBtn, { backgroundColor: '#fff' }]}
                  >
                    <Text style={styles.btnText}>Tolak</Text>
                  </Pressable>
                </View>
              )}

              {orderStatus === 'MERCHANT_PREPARING' && (
                <Pressable
                  onPress={() => setOrderStatus('READY_FOR_PICKUP')}
                  style={[styles.softyBtn, { backgroundColor: C.accent }]}
                >
                  <Text style={styles.btnText}>Tandai Pesanan Siap Diambil</Text>
                </Pressable>
              )}

              {orderStatus === 'READY_FOR_PICKUP' && (
                <View style={styles.stack}>
                  <TextInput
                    value={pickupPinInput}
                    onChangeText={setPickupPinInput}
                    placeholder="Masukkan PIN 4-digit Pembeli (cth: 4829)"
                    keyboardType="number-pad"
                    maxLength={4}
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => {
                      if (pickupPinInput.length === 4) setOrderStatus('COMPLETED');
                    }}
                    style={[styles.softyBtn, { backgroundColor: C.primary }]}
                  >
                    <Text style={[styles.btnText, { color: '#fff' }]}>
                      Verifikasi PIN &amp; Selesaikan
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        )}

        {tab === 'CATALOG' && (
          <View style={styles.stack}>
            <Text style={styles.sectionTitle}>Katalog Menu &amp; Stok</Text>
            {[
              { name: 'Nasi Goreng Kampung', price: 18_000, available: true },
              { name: 'Dawet Ireng Purworejo Asli', price: 12_000, available: true },
            ].map((item) => (
              <View key={item.name} style={styles.softyCard}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.muted}>{rp(item.price)} · Tersedia</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'WALLET' && (
          <View style={styles.stack}>
            <Text style={styles.sectionTitle}>Dompet PuroMitra</Text>
            <View style={[styles.softyCard, { backgroundColor: C.surfacePurple }]}>
              <Text style={styles.muted}>Saldo Tertahan (Pending Kliring)</Text>
              <Text style={styles.bigPrice}>{rp(pendingBalanceRp)}</Text>
              <Text style={styles.muted}>
                Dana transaksi non-tunai siap ditarik H+1 s/d H+2 hari kerja (Senin–Jumat)
                mengikuti kliring bank Midtrans.
              </Text>
            </View>

            <View style={[styles.softyCard, { backgroundColor: C.surfaceGreen }]}>
              <Text style={styles.muted}>Saldo Siap Tarik (Available Balance)</Text>
              <Text style={styles.bigPrice}>{rp(availableBalanceRp)}</Text>
              <Pressable
                onPress={() => {
                  if (availableBalanceRp >= 20_000) {
                    setWithdrawMsg(
                      `Pengajuan tarik saldo ${rp(availableBalanceRp)} masuk antrean transfer hari kerja!`,
                    );
                    setAvailableBalanceRp(0);
                  }
                }}
                style={[styles.softyBtn, { backgroundColor: C.accent, marginTop: 8 }]}
              >
                <Text style={styles.btnText}>Tarik Saldo ke Rekening BRI</Text>
              </Pressable>
              {withdrawMsg && <Text style={styles.statusTag}>{withdrawMsg}</Text>}
            </View>
          </View>
        )}

        {tab === 'SUPPORT' && (
          <View style={styles.stack}>
            <View style={[styles.softyCard, { backgroundColor: C.surfacePurple }]}>
              <Text style={styles.cardTitle}>Pusat Bantuan &amp; CS PuroMitra</Text>
              <Text style={styles.muted}>
                Hubungi Live Chat CS Puro atau WhatsApp CS Resmi setiap hari pukul 08.00 – 21.00
                WIB untuk kendala pesanan, stok, atau pencairan saldo.
              </Text>
            </View>
            <View style={[styles.softyCard, { backgroundColor: '#FDECEC' }]}>
              <Text style={[styles.cardTitle, { color: C.danger }]}>Hapus Akun PuroMitra</Text>
              <Text style={styles.muted}>
                Pastikan saldo Pending &amp; Available Rp0 sebelum menghapus akun permanen.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {(
          [
            ['ORDERS', 'Pesanan'],
            ['CATALOG', 'Menu'],
            ['WALLET', 'Dompet'],
            ['SUPPORT', 'CS'],
          ] as const
        ).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
          >
            <Text style={[styles.tabLabel, tab === key && { color: '#fff' }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9F6FE' },
  header: {
    backgroundColor: C.secondary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: C.ink,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 24, fontWeight: '800', color: '#fff' },
  sub: { fontSize: 12, fontWeight: '700', color: '#EADCF9' },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: C.ink,
  },
  statusText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  content: { padding: 16, paddingBottom: 32 },
  stack: { gap: 14 },
  row2: { flexDirection: 'row', gap: 10, marginTop: 6 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: C.ink },
  softyCard: {
    backgroundColor: C.bgPage,
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 22,
    padding: 16,
    gap: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  bigPrice: { fontSize: 28, fontWeight: '800', color: C.ink },
  muted: { fontSize: 13, color: C.textMuted },
  statusTag: { fontSize: 13, fontWeight: '800', color: C.primaryDeep, marginTop: 4 },
  input: {
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#fff',
    fontWeight: '700',
  },
  softyBtn: {
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  btnText: { fontSize: 15, fontWeight: '800', color: C.ink },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 2,
    borderTopColor: C.ink,
  },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: 'center' },
  tabBtnActive: { backgroundColor: C.secondary, borderWidth: 2, borderColor: C.ink },
  tabLabel: { fontSize: 13, fontWeight: '800', color: C.ink },
});
