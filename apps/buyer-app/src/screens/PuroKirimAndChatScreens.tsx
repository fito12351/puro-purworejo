import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { calculateOrderBreakdown } from '@puro/shared';
import {
  INITIAL_DRIVER_CHAT,
  type ChatMessage,
  type OrderHistoryEntry,
} from '../data/sandboxData';
import { formatRp, theme } from '../theme';

/* ============================================================================
 * SCREEN 8: PUROKIRIM · KURIR INSTAN (Stitch PuroKirim.html)
 * ============================================================================ */
const PKG_CATS = ['Makanan', 'Dokumen', 'Pakaian', 'Barang UMKM'] as const;
const WEIGHT_OPTS = ['≤ 5 kg', '5–10 kg', '10–20 kg'] as const;

export function PuroKirimScreen({
  onBack,
  onCreateParcelOrder,
}: {
  onBack: () => void;
  onCreateParcelOrder: (summary: {
    pickup: string;
    dropoff: string;
    pkgType: string;
    totalRp: number;
  }) => void;
}) {
  const insets = useSafeAreaInsets();
  const [pickup, setPickup] = useState('Jl. Ahmad Yani No. 14, Purworejo Kota');
  const [dropoff, setDropoff] = useState('Stasiun Kutoarjo, Jl. P. Diponegoro');
  const [senderInfo, setSenderInfo] = useState('Fito Pratama · 0812-3456-7890');
  const [receiverInfo, setReceiverInfo] = useState('Mas Dimas · 0857-2811-0092');
  const [pkgCat, setPkgCat] = useState<string>('Makanan');
  const [weight, setWeight] = useState<string>('≤ 5 kg');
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
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>PuroKirim · Kurir Instan</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Gold Info Banner */}
        <View style={styles.goldBanner}>
          <View style={styles.goldBannerIcon}>
            <MaterialCommunityIcons name="truck-fast" size={20} color={theme.colors.accentAmber} />
          </View>
          <Text style={styles.goldBannerText}>
            Kirim Paket Cepat Se-Purworejo · Maks 12 km &amp; 20 kg
          </Text>
        </View>

        {/* Mini Route Map Card */}
        <View style={styles.mapCard}>
          <Svg width="100%" height={128} viewBox="0 0 360 128">
            <Rect x="0" y="0" width="360" height="128" fill="#ECF4EE" />
            <Line x1="0" y1="64" x2="360" y2="64" stroke="#FFFFFF" strokeWidth="10" />
            <Line x1="90" y1="0" x2="90" y2="128" stroke="#FFFFFF" strokeWidth="8" />
            <Line x1="270" y1="0" x2="270" y2="128" stroke="#FFFFFF" strokeWidth="8" />
            <Path
              d="M 78 78 Q 180 28 282 70"
              stroke="#168A52"
              strokeWidth="4"
              strokeDasharray="6 4"
              fill="none"
            />
            <Circle cx="78" cy="78" r="8" fill="#168A52" stroke="#FFFFFF" strokeWidth="2.5" />
            <Circle cx="282" cy="70" r="8" fill="#6D3BB3" stroke="#FFFFFF" strokeWidth="2.5" />
            <SvgText x="78" y="102" fill="#101828" fontSize="10" fontWeight="700" textAnchor="middle">
              Purworejo Kota
            </SvgText>
            <SvgText x="282" y="96" fill="#101828" fontSize="10" fontWeight="700" textAnchor="middle">
              Stasiun Kutoarjo
            </SvgText>
          </Svg>
          <View style={styles.routeEtaPill}>
            <Text style={styles.routeEtaText}>
              {distanceKm} km · ~{Math.round(distanceKm * 3.8)} mnt
            </Text>
          </View>
        </View>

        {/* Dual Pickup / Dropoff Card */}
        <View style={styles.card}>
          <View style={styles.pointRow}>
            <View style={[styles.pointDot, { backgroundColor: theme.colors.primary }]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.pointLabel}>Titik Jemput</Text>
              <TextInput
                value={pickup}
                onChangeText={setPickup}
                style={styles.pointInput}
                placeholder="Alamat jemput..."
              />
            </View>
          </View>

          <View style={styles.pointDivider} />

          <View style={styles.pointRow}>
            <View style={[styles.pointDot, { backgroundColor: theme.colors.secondary }]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.pointLabel}>Titik Tujuan (Kab. Purworejo)</Text>
              <TextInput
                value={dropoff}
                onChangeText={setDropoff}
                style={styles.pointInput}
                placeholder="Alamat penerima..."
              />
            </View>
          </View>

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

        {/* Sender & Receiver Contacts */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kontak Pengirim &amp; Penerima</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Pengirim (Nama &amp; No. HP)</Text>
            <TextInput
              value={senderInfo}
              onChangeText={setSenderInfo}
              style={styles.fieldInput}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Penerima (Nama &amp; No. HP)</Text>
            <TextInput
              value={receiverInfo}
              onChangeText={setReceiverInfo}
              style={styles.fieldInput}
            />
          </View>
        </View>

        {/* Parcel Category & Weight */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kategori Paket</Text>
          <View style={styles.chipRow}>
            {PKG_CATS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setPkgCat(c)}
                style={[styles.chip, pkgCat === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, pkgCat === c && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.cardTitle, { marginTop: 4 }]}>Perkiraan Berat</Text>
          <View style={styles.chipRow}>
            {WEIGHT_OPTS.map((w) => (
              <Pressable
                key={w}
                onPress={() => setWeight(w)}
                style={[styles.chip, weight === w && styles.chipActivePurple]}
              >
                <Text style={[styles.chipText, weight === w && styles.chipTextActive]}>{w}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Price Summary */}
        <View style={styles.card}>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Ongkir ({distanceKm} km)</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.deliveryFeeRp)}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Biaya Layanan Aplikasi</Text>
            <Text style={styles.kvVal}>{formatRp(breakdown.buyerPlatformFeeRp)}</Text>
          </View>
          <View style={styles.totalDivider} />
          <View style={styles.kvRow}>
            <Text style={styles.totalLabel}>Total Ongkir</Text>
            <Text style={styles.totalVal}>{formatRp(breakdown.grandTotalRp)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Pressable
          style={styles.primaryPillBtn}
          onPress={() =>
            onCreateParcelOrder({
              pickup,
              dropoff,
              pkgType: `${pkgCat} (${weight})`,
              totalRp: breakdown.grandTotalRp,
            })
          }
        >
          <Text style={styles.primaryPillText}>
            Cari Driver Sekarang · {formatRp(breakdown.grandTotalRp)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 10: IN-APP CHAT REALTIME (Stitch InAppChat.html)
 * ============================================================================ */
const DRIVER_QUICK_REPLIES = ['Sudah dekat?', 'Titip di pagar ya', 'Terima kasih'] as const;

export function InAppChatScreen({
  orderCode,
  onBack,
}: {
  orderCode: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_DRIVER_CHAT);
  const [draft, setDraft] = useState('');

  const sendText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        sender: 'USER',
        text: clean,
        time: 'Baru saja',
        read: true,
      },
    ]);
    setDraft('');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <Pressable style={styles.iconBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
        </Pressable>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.chatHeaderName}>Budi Santoso · Driver Puro</Text>
          <Text style={styles.chatHeaderCode}>{orderCode} · Online</Text>
        </View>
        <Pressable
          style={styles.callPillBtn}
          onPress={() => Alert.alert('Telepon Driver', 'Menghubungi Budi Santoso...')}
        >
          <Ionicons name="call" size={17} color={theme.colors.primaryDark} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.chatBody}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.chatDateBadge}>
          <Text style={styles.chatDateText}>Hari ini · 11.42 WIB</Text>
        </View>

        {messages.map((m) => {
          const isUser = m.sender === 'USER';
          return (
            <View
              key={m.id}
              style={[styles.bubbleWrap, isUser ? styles.bubbleWrapUser : styles.bubbleWrapAgent]}
            >
              <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAgent]}>
                {m.imageUrl && (
                  <Image source={{ uri: m.imageUrl }} style={styles.bubbleImg} />
                )}
                <Text style={[styles.bubbleText, isUser && { color: '#FFFFFF' }]}>{m.text}</Text>
                <View style={styles.bubbleMetaRow}>
                  <Text style={[styles.bubbleTime, isUser && { color: '#D1FADF' }]}>
                    {m.time}
                  </Text>
                  {isUser && m.read && (
                    <Ionicons name="checkmark-done" size={13} color="#D1FADF" />
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Quick Replies + Composer */}
      <View style={[styles.chatFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickReplyRow}
        >
          {DRIVER_QUICK_REPLIES.map((qr) => (
            <Pressable key={qr} style={styles.quickReplyChip} onPress={() => sendText(qr)}>
              <Text style={styles.quickReplyText}>{qr}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.composerRow}>
          <Pressable
            style={styles.cameraBtn}
            onPress={() =>
              Alert.alert('Kirim Foto Patokan', 'Pilih foto pagar/patokan rumah dari galeri.')
            }
          >
            <Ionicons name="camera-outline" size={20} color={theme.colors.textSecondary} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Tulis pesan untuk driver..."
            placeholderTextColor={theme.colors.textMuted}
            style={styles.composerInput}
          />
          <Pressable style={styles.sendBtn} onPress={() => sendText(draft)}>
            <Ionicons name="send" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/* ============================================================================
 * SCREEN 11: RIWAYAT ORDER & MODAL RATING (Stitch RiwayatOrder.html)
 * ============================================================================ */
const COMPLIMENTS = ['Rasa Mantap', 'Driver Ramah', 'Cepat', 'Porsi Pas'] as const;

export function OrdersHistoryScreen({
  activeOrder,
  history,
  onOpenTracking,
  onReorder,
  onSubmitRating,
}: {
  activeOrder: {
    code: string;
    merchantName: string;
    itemsSummary: string;
    totalRp: number;
  };
  history: OrderHistoryEntry[];
  onOpenTracking: () => void;
  onReorder: (merchantId: string) => void;
  onSubmitRating: (orderId: string, merchantStars: number, driverStars: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'ACTIVE' | 'DONE'>('DONE');
  const [ratingTarget, setRatingTarget] = useState<OrderHistoryEntry | null>(null);
  const [merchantStars, setMerchantStars] = useState(5);
  const [driverStars, setDriverStars] = useState(5);
  const [tags, setTags] = useState<string[]>(['Rasa Mantap', 'Driver Ramah']);

  const toggleTag = (t: string) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  return (
    <View style={styles.root}>
      <View style={[styles.ordersHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.ordersTitle}>Pesanan Saya</Text>
        <View style={styles.segTabs}>
          <Pressable
            style={[styles.segBtn, tab === 'ACTIVE' && styles.segBtnActive]}
            onPress={() => setTab('ACTIVE')}
          >
            <Text style={[styles.segText, tab === 'ACTIVE' && styles.segTextActive]}>Aktif (1)</Text>
          </Pressable>
          <Pressable
            style={[styles.segBtn, tab === 'DONE' && styles.segBtnActive]}
            onPress={() => setTab('DONE')}
          >
            <Text style={[styles.segText, tab === 'DONE' && styles.segTextActive]}>
              Selesai ({history.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollBody, { paddingBottom: 112 }]}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'ACTIVE' ? (
          <Pressable style={styles.activeOrderCard} onPress={onOpenTracking}>
            <View style={styles.histTopRow}>
              <Text style={styles.histCode}>Aktif · {activeOrder.code}</Text>
              <View style={styles.badgeActive}>
                <Text style={styles.badgeActiveText}>Sedang Diantar</Text>
              </View>
            </View>
            <Text style={styles.histMerchant}>{activeOrder.merchantName}</Text>
            <Text style={styles.histItems}>{activeOrder.itemsSummary}</Text>
            <View style={styles.histBottomRow}>
              <Text style={styles.histPrice}>{formatRp(activeOrder.totalRp)}</Text>
              <View style={styles.trackMiniBtn}>
                <Text style={styles.trackMiniBtnText}>Lacak Live →</Text>
              </View>
            </View>
          </Pressable>
        ) : (
          history.map((item) => (
            <View key={item.id} style={styles.histCard}>
              <View style={styles.histTopRow}>
                <Text style={styles.histCode}>
                  {item.dateLabel} · {item.code}
                </Text>
                <View style={styles.badgeDone}>
                  <Text style={styles.badgeDoneText}>Selesai</Text>
                </View>
              </View>

              <View style={styles.histMainRow}>
                <Image source={{ uri: item.imageUrl }} style={styles.histThumb} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.histMerchant}>{item.merchantName}</Text>
                  <Text style={styles.histItems} numberOfLines={2}>
                    {item.itemsSummary}
                  </Text>
                  <Text style={styles.histPrice}>{formatRp(item.totalRp)}</Text>
                </View>
              </View>

              <View style={styles.histActionsRow}>
                {!item.rated ? (
                  <Pressable
                    style={styles.rateOutlineBtn}
                    onPress={() => {
                      setRatingTarget(item);
                      setMerchantStars(5);
                      setDriverStars(5);
                    }}
                  >
                    <Ionicons name="star-outline" size={14} color={theme.colors.accentAmber} />
                    <Text style={styles.rateOutlineText}>Beri Ulasan</Text>
                  </Pressable>
                ) : (
                  <View style={styles.ratedBadge}>
                    <Ionicons name="star" size={13} color={theme.colors.accent} />
                    <Text style={styles.ratedBadgeText}>Sudah Diulas</Text>
                  </View>
                )}

                <Pressable
                  style={styles.reorderBtn}
                  onPress={() => onReorder(item.merchantId)}
                >
                  <Text style={styles.reorderText}>Pesan Lagi</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Rating Modal — Separate Toko & Driver Stars per PRD & Stitch */}
      <Modal
        visible={ratingTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setRatingTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bagaimana pesananmu?</Text>
              <Pressable onPress={() => setRatingTarget(null)}>
                <Ionicons name="close" size={22} color={theme.colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.ratingBlock}>
              <Text style={styles.ratingBlockLabel}>
                Penilaian Toko ({ratingTarget?.merchantName})
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setMerchantStars(s)}>
                    <Ionicons
                      name={s <= merchantStars ? 'star' : 'star-outline'}
                      size={32}
                      color={theme.colors.accent}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.ratingBlock}>
              <Text style={styles.ratingBlockLabel}>
                Penilaian Driver ({ratingTarget?.driverName})
              </Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setDriverStars(s)}>
                    <Ionicons
                      name={s <= driverStars ? 'star' : 'star-outline'}
                      size={32}
                      color={theme.colors.accent}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.chipRow}>
              {COMPLIMENTS.map((c) => {
                const active = tags.includes(c);
                return (
                  <Pressable
                    key={c}
                    onPress={() => toggleTag(c)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={styles.primaryPillBtn}
              onPress={() => {
                if (ratingTarget) {
                  onSubmitRating(ratingTarget.id, merchantStars, driverStars);
                }
                setRatingTarget(null);
              }}
            >
              <Text style={styles.primaryPillText}>Kirim Ulasan</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  goldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: theme.radius.lg,
    padding: 12,
  },
  goldBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  mapCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  routeEtaPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: theme.colors.ink,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  routeEtaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 11,
    ...theme.shadow.sm,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pointDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  pointLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  pointInput: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
    backgroundColor: theme.colors.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pointDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  fieldInput: {
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primaryDark,
    borderColor: theme.colors.primaryDark,
  },
  chipActivePurple: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.secondary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kvLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  kvVal: {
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
    fontWeight: '900',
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
  primaryPillBtn: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.md,
  },
  primaryPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  chatHeaderName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  chatHeaderCode: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.primaryDark,
  },
  callPillBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBody: {
    padding: 16,
    gap: 10,
    paddingBottom: 24,
  },
  chatDateBadge: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginBottom: 4,
  },
  chatDateText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleWrapUser: {
    justifyContent: 'flex-end',
  },
  bubbleWrapAgent: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  bubbleUser: {
    backgroundColor: theme.colors.primaryDark,
    borderBottomRightRadius: 4,
  },
  bubbleAgent: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleImg: {
    width: 210,
    height: 125,
    borderRadius: 12,
  },
  bubbleText: {
    fontSize: 13.5,
    color: theme.colors.ink,
    lineHeight: 19,
  },
  bubbleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  bubbleTime: {
    fontSize: 10.5,
    color: theme.colors.textMuted,
  },
  chatFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 8,
    gap: 8,
  },
  quickReplyRow: {
    paddingHorizontal: 14,
    gap: 8,
  },
  quickReplyChip: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  quickReplyText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  cameraBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingHorizontal: 14,
    height: 40,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ordersHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  ordersTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  segTabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.full,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: theme.colors.primaryDark,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  activeOrderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    padding: 15,
    gap: 8,
    ...theme.shadow.md,
  },
  histCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 11,
    ...theme.shadow.sm,
  },
  histTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  histCode: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  badgeActive: {
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  badgeActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.accentAmber,
  },
  badgeDone: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  badgeDoneText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  histMainRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  histThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  histMerchant: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  histItems: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
  },
  histPrice: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  histBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  trackMiniBtn: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  trackMiniBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  histActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    paddingTop: 10,
  },
  rateOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  rateOutlineText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ratedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  reorderBtn: {
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  reorderText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: theme.radius.xxl,
    borderTopRightRadius: theme.radius.xxl,
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  ratingBlock: {
    gap: 8,
    alignItems: 'center',
  },
  ratingBlockLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.text,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
