import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { calculateOrderBreakdown } from '@puro/shared';
import {
  INITIAL_CS_MESSAGES,
  type ChatMessage,
  type SavedAddress,
} from '../data/sandboxData';
import { formatRp, theme } from '../theme';

interface PuroKirimProps {
  onBack: () => void;
  onCreateParcelOrder: (summary: {
    pickup: string;
    dropoff: string;
    pkgType: string;
    totalRp: number;
  }) => void;
}

const PKG_TYPES = ['Makanan / Kue', 'Dokumen', 'Pakaian', 'Barang UMKM'];

export function PuroKirimScreen({ onBack, onCreateParcelOrder }: PuroKirimProps) {
  const insets = useSafeAreaInsets();
  const [pickup, setPickup] = useState('Jl. Ahmad Yani No. 14, Purworejo Kota');
  const [dropoff, setDropoff] = useState('Stasiun Kutoarjo, Jl. P. Diponegoro');
  const [pkgType, setPkgType] = useState<string>(PKG_TYPES[0] ?? 'Makanan / Kue');
  const [distanceKm, setDistanceKm] = useState(4.2);

  const breakdown = calculateOrderBreakdown({
    serviceType: 'PURO_KIRIM',
    fulfillmentType: 'DELIVERY',
    itemsSubtotalRp: 0,
    distanceMeters: Math.round(distanceKm * 1000),
  });

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="chevron-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topBarTitle}>PuroKirim · Kurir Instan</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.bannerCard}>
          <MaterialCommunityIcons name="cube-send" size={28} color={theme.colors.amber} />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Kirim Paket Cepat Se-Purworejo</Text>
            <Text style={styles.bannerSub}>
              Jarak maks 12 km · Driver terdekat langsung jemput dalam 5–10 menit.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Lokasi Penjemputan</Text>
          <TextInput
            value={pickup}
            onChangeText={setPickup}
            style={styles.input}
            placeholder="Alamat jemput paket..."
          />
          <Text style={styles.label}>Lokasi Tujuan (Kab. Purworejo)</Text>
          <TextInput
            value={dropoff}
            onChangeText={setDropoff}
            style={styles.input}
            placeholder="Alamat penerima..."
          />

          <Text style={styles.label}>Estimasi Jarak Rute (Simulasi OSRM)</Text>
          <View style={styles.chipRow}>
            {[2.0, 4.2, 7.5, 10.5].map((km) => (
              <Pressable
                key={km}
                onPress={() => setDistanceKm(km)}
                style={[styles.chip, distanceKm === km && styles.chipActive]}
              >
                <Text style={[styles.chipText, distanceKm === km && styles.chipTextActive]}>
                  {km} km
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Jenis Paket</Text>
          <View style={styles.chipRow}>
            {PKG_TYPES.map((p) => (
              <Pressable
                key={p}
                onPress={() => setPkgType(p)}
                style={[styles.chip, pkgType === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, pkgType === p && styles.chipTextActive]}>
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Ongkir Driver ({distanceKm} km)</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.deliveryFeeRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya Layanan Aplikasi</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.buyerPlatformFeeRp)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Pengiriman</Text>
            <Text style={styles.totalVal}>{formatRp(breakdown.grandTotalRp)}</Text>
          </View>
        </View>

        <Pressable
          style={styles.primaryBtn}
          onPress={() =>
            onCreateParcelOrder({
              pickup,
              dropoff,
              pkgType,
              totalRp: breakdown.grandTotalRp,
            })
          }
        >
          <Ionicons name="bicycle" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>
            Panggil Driver PuroKirim · {formatRp(breakdown.grandTotalRp)}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

export function SupportScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CS_MESSAGES);
  const [draft, setDraft] = useState('');

  const sendMessage = (textOverride?: string) => {
    const content = (textOverride ?? draft).trim();
    if (!content) return;
    if (!textOverride) setDraft('');
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'USER', text: content, time: 'Baru saja' },
      {
        id: `a-${Date.now() + 1}`,
        sender: 'AGENT',
        text: `Terima kasih Fit! Laporan "${content}" sudah kami catat di tiket #CS-0109 (SLA respon < 3 menit). Tim CS Purworejo sedang menindaklanjuti.`,
        time: 'Baru saja',
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View>
          <Text style={styles.topBarTitle}>Pusat Bantuan &amp; CS Puro</Text>
          <Text style={styles.subOnline}>● Online · 08.00 – 21.00 WIB</Text>
        </View>
        <View style={styles.csTag}>
          <Ionicons name="headset" size={15} color={theme.colors.purple} />
          <Text style={styles.csTagText}>Live</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Pilih Kendala Cepat</Text>
        <View style={styles.chipRow}>
          {[
            'Pesanan belum diantar',
            'Menu kurang / tumpah',
            'Kendala QRIS Midtrans',
            'Driver tidak bisa dihubungi',
          ].map((q) => (
            <Pressable key={q} style={styles.quickChip} onPress={() => sendMessage(q)}>
              <Text style={styles.quickChipText}>{q}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.chatBox}>
          {messages.map((m) => (
            <View
              key={m.id}
              style={[
                styles.bubble,
                m.sender === 'USER' ? styles.bubbleUser : styles.bubbleAgent,
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  m.sender === 'USER' && { color: '#FFFFFF' },
                ]}
              >
                {m.text}
              </Text>
              <Text
                style={[
                  styles.bubbleTime,
                  m.sender === 'USER' && { color: '#D1FADF' },
                ]}
              >
                {m.time}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.chatComposer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Tulis pesan ke CS Puro..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => sendMessage()}>
            <Ionicons name="send" size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

interface ProfileProps {
  selectedAddress: SavedAddress;
  waVerified: boolean;
  onToggleWa: () => void;
  onOpenAddressModal: () => void;
}

export function ProfileScreen({
  selectedAddress,
  waVerified,
  onToggleWa,
  onOpenAddressModal,
}: ProfileProps) {
  const insets = useSafeAreaInsets();
  const [deleteRequested, setDeleteRequested] = useState(false);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.profileHeader, { paddingTop: Math.max(insets.top, 14) + 12 }]}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileInitial}>FT</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>Fito Pratama</Text>
          <Text style={styles.profileSub}>gaulduos41@gmail.com · Google Sign-In</Text>
          <View style={styles.verifiedRow}>
            <Ionicons
              name={waVerified ? 'checkmark-circle' : 'alert-circle'}
              size={13}
              color={waVerified ? '#D1FADF' : theme.colors.gold}
            />
            <Text style={styles.verifiedText}>
              {waVerified ? 'WhatsApp Terverifikasi (COD Aktif)' : 'WA Belum Diverifikasi'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.statsStrip}>
          <View style={styles.statCell}>
            <Text style={styles.statVal}>12</Text>
            <Text style={styles.statLbl}>Pesanan</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statVal}>Rp75rb</Text>
            <Text style={styles.statLbl}>PuroSaldo</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statVal}>3</Text>
            <Text style={styles.statLbl}>Voucher</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Pengaturan Akun</Text>
          <Pressable style={styles.menuRow} onPress={onOpenAddressModal}>
            <Ionicons name="location-outline" size={19} color={theme.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Alamat Tersimpan</Text>
              <Text style={styles.menuSub}>{selectedAddress.address}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={theme.colors.textMuted} />
          </Pressable>

          <Pressable style={styles.menuRow} onPress={onToggleWa}>
            <Ionicons name="logo-whatsapp" size={19} color={theme.colors.whatsapp} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Reverse WhatsApp Rp0 (Status COD)</Text>
              <Text style={styles.menuSub}>
                {waVerified ? 'Aktif — ketuk untuk uji nonaktif' : 'Ketuk untuk verifikasi instan'}
              </Text>
            </View>
            <Text style={styles.badgeAction}>{waVerified ? 'Aktif' : 'Verifikasi'}</Text>
          </Pressable>

          <View style={styles.menuRow}>
            <Ionicons name="shield-checkmark-outline" size={19} color={theme.colors.purple} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Mode Aplikasi</Text>
              <Text style={styles.menuSub}>Production Sandbox · Kab. Purworejo (Wave 1)</Text>
            </View>
          </View>
        </View>

        {/* Play Store Mandatory Account Deletion Card */}
        <View style={[styles.card, { borderColor: '#FECDD3', backgroundColor: '#FFF5F6' }]}>
          <Text style={[styles.menuTitle, { color: theme.colors.danger }]}>
            Hapus Akun Permanen (Kepatuhan Google Play)
          </Text>
          <Text style={styles.menuSub}>
            Data pribadi akan dianonimkan secara permanen. Riwayat pembukuan finansial tetap
            disimpan anonim sesuai regulasi audit.
          </Text>
          <Pressable
            style={styles.deleteBtn}
            onPress={() => {
              setDeleteRequested(true);
              Alert.alert(
                'Permintaan Penghapusan (Sandbox)',
                'Di mode produksi, permintaan ini mengirim konfirmasi ke puro.id/delete-account.',
              );
            }}
          >
            <Ionicons name="trash-outline" size={15} color={theme.colors.danger} />
            <Text style={styles.deleteBtnText}>
              {deleteRequested ? 'Permintaan Hapus Dicatat (Sandbox)' : 'Ajukan Hapus Akun'}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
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
  subOnline: { fontSize: 11.5, fontWeight: '700', color: theme.colors.primary, marginTop: 2 },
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
  body: { padding: 16, gap: 12, paddingBottom: 96 },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.goldLight,
    borderRadius: 16,
    padding: 14,
  },
  bannerTitle: { fontSize: 15, fontWeight: '800', color: theme.colors.ink },
  bannerSub: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  label: { fontSize: 13, fontWeight: '800', color: theme.colors.ink },
  input: {
    backgroundColor: theme.colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: theme.colors.ink,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: theme.colors.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between' },
  kvLabel: { fontSize: 13, color: theme.colors.textSecondary },
  kvVal: { fontSize: 13, fontWeight: '700', color: theme.colors.ink },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    paddingTop: 10,
  },
  totalLabel: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  totalVal: { fontSize: 16.5, fontWeight: '800', color: theme.colors.primaryDark },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  csTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.purpleLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  csTagText: { fontSize: 12, fontWeight: '800', color: theme.colors.purple },
  quickChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  quickChipText: { fontSize: 12, fontWeight: '600', color: theme.colors.text },
  chatBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    gap: 10,
    minHeight: 260,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  bubble: { padding: 11, borderRadius: 13, maxWidth: '84%' },
  bubbleAgent: { alignSelf: 'flex-start', backgroundColor: theme.colors.bg },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: theme.colors.primary },
  bubbleText: { fontSize: 13, color: theme.colors.ink, lineHeight: 18 },
  bubbleTime: { fontSize: 10, color: theme.colors.textMuted, marginTop: 4 },
  chatComposer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  composerInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeader: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: { fontSize: 20, fontWeight: '900', color: theme.colors.ink },
  profileName: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  profileSub: { fontSize: 12, color: '#D1FADF', marginTop: 2 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  verifiedText: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 17, fontWeight: '800', color: theme.colors.ink },
  statLbl: { fontSize: 11.5, color: theme.colors.textMuted, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: theme.colors.borderLight },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  menuTitle: { fontSize: 13.5, fontWeight: '700', color: theme.colors.ink },
  menuSub: { fontSize: 12, color: theme.colors.textMuted, marginTop: 1 },
  badgeAction: {
    fontSize: 11.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#FDA4AF',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 10,
  },
  deleteBtnText: { fontSize: 12.5, fontWeight: '800', color: theme.colors.danger },
});
