import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { softyPuroTokens } from '@puro/ui-softy';

const C = softyPuroTokens.colors;

type DriverTab = 'DUTY' | 'WALLET' | 'SUPPORT';
type ActiveStep = 'IDLE' | 'OFFER_30S' | 'TO_PICKUP' | 'ON_DELIVERY' | 'DONE';

function rp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export default function DriverApp() {
  const [tab, setTab] = useState<DriverTab>('DUTY');
  const [gpsDisclosureAccepted, setGpsDisclosureAccepted] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [step, setStep] = useState<ActiveStep>('IDLE');
  const [pendingBalanceRp] = useState(57_600);
  const [availableBalanceRp] = useState(144_000);
  const [depositBalanceRp] = useState(25_000);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header Kuning Emas Purworejo + Ink Kontras Tinggi */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>PuroDriver</Text>
          <Text style={styles.sub}>Terima 90% Ongkir Bersih · Purworejo</Text>
        </View>
        <Pressable
          onPress={() => {
            if (!gpsDisclosureAccepted) return;
            setIsOnline((v) => !v);
            if (!isOnline) setStep('OFFER_30S');
            else setStep('IDLE');
          }}
          style={[
            styles.statusPill,
            { backgroundColor: isOnline ? C.primary : C.ink },
          ]}
        >
          <Text style={styles.statusText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'DUTY' && (
          <View style={styles.stack}>
            {/* WAJIB GOOGLE PLAY STORE: Prominent Disclosure sebelum Background GPS */}
            {!gpsDisclosureAccepted && (
              <View style={[styles.softyCard, { backgroundColor: C.surfaceYellow }]}>
                <Text style={styles.cardTitle}>
                  Pengungkapan Izin Lokasi Latar Belakang (Wajib)
                </Text>
                <Text style={styles.muted}>
                  PuroDriver mengumpulkan data lokasi bahkan saat aplikasi ditutup atau tidak
                  sedang digunakan, HANYA ketika Anda mengaktifkan status ONLINE atau sedang
                  mengantar pesanan, untuk mencocokkan order terdekat di Purworejo dan menampilkan
                  pelacakan real-time ke Pembeli. Pengumpulan berhenti otomatis saat OFFLINE.
                </Text>
                <Pressable
                  onPress={() => setGpsDisclosureAccepted(true)}
                  style={[styles.softyBtn, { backgroundColor: C.primary, marginTop: 6 }]}
                >
                  <Text style={[styles.btnText, { color: '#fff' }]}>
                    Saya Mengerti &amp; Izinkan GPS Driver
                  </Text>
                </Pressable>
              </View>
            )}

            {gpsDisclosureAccepted && step === 'IDLE' && (
              <View style={styles.softyCard}>
                <Text style={styles.cardTitle}>Siap Narik di Purworejo?</Text>
                <Text style={styles.muted}>
                  Tekan tombol ONLINE di kanan atas untuk mulai menerima auto-offer berantai dari
                  warung &amp; paket terdekat (timer 30 detik).
                </Text>
              </View>
            )}

            {step === 'OFFER_30S' && (
              <View style={[styles.softyCard, { backgroundColor: C.accent }]}>
                <Text style={styles.offerTimer}>TAWARAN AUTO-OFFER · 00:28</Text>
                <Text style={styles.cardTitle}>PuroFood · Warung Bu Siti → Jl. A. Yani</Text>
                <Text style={styles.muted}>
                  Jarak: 3,0 km · Bayar: QRIS Lunas · Ongkir Bersih Driver (90%): Rp7.200
                </Text>
                <View style={styles.row2}>
                  <Pressable
                    onPress={() => setStep('TO_PICKUP')}
                    style={[styles.softyBtn, { flex: 1, backgroundColor: C.primary }]}
                  >
                    <Text style={[styles.btnText, { color: '#fff' }]}>TERIMA ORDER</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setStep('IDLE')}
                    style={[styles.softyBtn, { backgroundColor: '#fff' }]}
                  >
                    <Text style={styles.btnText}>Tolak</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {step === 'TO_PICKUP' && (
              <View style={styles.softyCard}>
                <Text style={styles.cardTitle}>Langkah 1: Menuju Lokasi Pickup</Text>
                <Text style={styles.muted}>Warung Bu Siti, Alun-Alun Purworejo</Text>
                <Pressable
                  onPress={() => setStep('ON_DELIVERY')}
                  style={[styles.softyBtn, { backgroundColor: C.accent, marginTop: 8 }]}
                >
                  <Text style={styles.btnText}>Ambil Foto Bukti Pickup &amp; Mulai Antar</Text>
                </Pressable>
              </View>
            )}

            {step === 'ON_DELIVERY' && (
              <View style={[styles.softyCard, { backgroundColor: C.surfaceGreen }]}>
                <Text style={styles.cardTitle}>Langkah 2: Sedang Mengantar ke Pembeli</Text>
                <Text style={styles.muted}>Jl. Ahmad Yani No. 14, Purworejo</Text>
                <Pressable
                  onPress={() => setStep('DONE')}
                  style={[styles.softyBtn, { backgroundColor: C.primary, marginTop: 8 }]}
                >
                  <Text style={[styles.btnText, { color: '#fff' }]}>
                    Foto Serah Terima &amp; Selesaikan
                  </Text>
                </Pressable>
              </View>
            )}

            {step === 'DONE' && (
              <View style={[styles.softyCard, { backgroundColor: C.surfaceGreen }]}>
                <Text style={styles.cardTitle}>Order Selesai! +Rp7.200 masuk Saldo Tertahan</Text>
                <Text style={styles.muted}>
                  Otomatis berpindah ke Saldo Siap Tarik mengikuti kliring Midtrans H+1–H+2 hari
                  kerja.
                </Text>
                <Pressable
                  onPress={() => setStep('IDLE')}
                  style={[styles.softyBtn, { backgroundColor: C.accent, marginTop: 8 }]}
                >
                  <Text style={styles.btnText}>Kembali Siaga Order Berikutnya</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {tab === 'WALLET' && (
          <View style={styles.stack}>
            <Text style={styles.sectionTitle}>Dompet PuroDriver (3 Kantong)</Text>
            <View style={[styles.softyCard, { backgroundColor: C.surfacePurple }]}>
              <Text style={styles.muted}>Saldo Tertahan (Kliring H+1–H+2 Hari Kerja)</Text>
              <Text style={styles.bigPrice}>{rp(pendingBalanceRp)}</Text>
            </View>
            <View style={[styles.softyCard, { backgroundColor: C.surfaceGreen }]}>
              <Text style={styles.muted}>Saldo Siap Tarik (Available)</Text>
              <Text style={styles.bigPrice}>{rp(availableBalanceRp)}</Text>
            </View>
            <View style={[styles.softyCard, { backgroundColor: C.surfaceYellow }]}>
              <Text style={styles.muted}>Saldo Deposit COD (Minimal Rp10.000 agar COD aktif)</Text>
              <Text style={styles.bigPrice}>{rp(depositBalanceRp)}</Text>
            </View>
          </View>
        )}

        {tab === 'SUPPORT' && (
          <View style={styles.stack}>
            <View style={[styles.softyCard, { backgroundColor: C.surfaceYellow }]}>
              <Text style={styles.cardTitle}>CS Darurat PuroDriver</Text>
              <Text style={styles.muted}>
                Pembeli COD tidak bisa dihubungi &gt; 10 menit, warung tutup mendadak, atau kendala
                di jalan? Buka Tiket Urgent CS atau hubungi WhatsApp CS Darurat segera.
              </Text>
            </View>
            <View style={[styles.softyCard, { backgroundColor: '#FDECEC' }]}>
              <Text style={[styles.cardTitle, { color: C.danger }]}>Hapus Akun PuroDriver</Text>
              <Text style={styles.muted}>
                Ajukan penghapusan akun &amp; dokumen KYC melalui menu ini atau
                puro.id/delete-account.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {(
          [
            ['DUTY', 'Narik'],
            ['WALLET', 'Dompet'],
            ['SUPPORT', 'CS Darurat'],
          ] as const
        ).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
          >
            <Text style={[styles.tabLabel, tab === key && { color: C.ink }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFDF4' },
  header: {
    backgroundColor: C.accent,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: C.ink,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 24, fontWeight: '800', color: C.ink },
  sub: { fontSize: 12, fontWeight: '700', color: C.ink },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: C.ink,
  },
  statusText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  content: { padding: 16, paddingBottom: 32 },
  stack: { gap: 14 },
  row2: { flexDirection: 'row', gap: 10, marginTop: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: C.ink },
  softyCard: {
    backgroundColor: C.bgPage,
    borderWidth: 2,
    borderColor: C.ink,
    borderRadius: 22,
    padding: 16,
    gap: 6,
  },
  offerTimer: { fontSize: 13, fontWeight: '800', color: C.danger },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  bigPrice: { fontSize: 28, fontWeight: '800', color: C.ink },
  muted: { fontSize: 13, color: C.textMuted },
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
  tabBtnActive: { backgroundColor: C.accent, borderWidth: 2, borderColor: C.ink },
  tabLabel: { fontSize: 13, fontWeight: '800', color: C.textMuted },
});
