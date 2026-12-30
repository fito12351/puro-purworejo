import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MERCHANTS,
  MENU_ITEMS,
  type MerchantStore,
  type MenuItem,
  type SavedAddress,
} from '../data/sandboxData';
import { formatRp, theme } from '../theme';

interface Props {
  selectedAddress: SavedAddress;
  onOpenAddressModal: () => void;
  onOpenNotifications: () => void;
  unreadNotifications: number;
  cart: Record<string, number>;
  onAddItem: (item: MenuItem) => void;
  onRemoveItem: (itemId: string) => void;
  onSelectMerchant: (merchant: MerchantStore) => void;
  onOpenPuroKirim: () => void;
  onOpenCart: () => void;
}

const CATEGORY_TABS = [
  { id: 'ALL', label: 'Semua', icon: 'apps-outline' as const },
  { id: 'Kuliner', label: 'Kuliner', icon: 'restaurant-outline' as const },
  { id: 'Minuman', label: 'Minuman', icon: 'cafe-outline' as const },
  { id: 'Oleh-Oleh', label: 'Oleh-Oleh', icon: 'gift-outline' as const },
  { id: 'Sembako', label: 'Sembako', icon: 'basket-outline' as const },
];

export function HomeScreen({
  selectedAddress,
  onOpenAddressModal,
  onOpenNotifications,
  unreadNotifications,
  cart,
  onAddItem,
  onRemoveItem,
  onSelectMerchant,
  onOpenPuroKirim,
  onOpenCart,
}: Props) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MENU_ITEMS.filter((item) => {
      const catOk = activeCategory === 'ALL' || item.category === activeCategory;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [activeCategory, query]);

  const filteredMerchants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MERCHANTS.filter((m) => {
      const catOk = activeCategory === 'ALL' || m.category === activeCategory;
      const qOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.tagline.toLowerCase().includes(q) ||
        m.district.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [activeCategory, query]);

  const totalCartItems = Object.values(cart).reduce((acc, n) => acc + n, 0);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: totalCartItems > 0 ? 156 : 96 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Curved Emerald Header (Inspired by Reference 2 & 3) */}
      <LinearGradient
        colors={['#0F6D40', '#168A52', '#1FA062']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroHeader, { paddingTop: Math.max(insets.top, 14) + 8 }]}
      >
        {/* Top Row: Delivery ETA + Address + Notification */}
        <View style={styles.topRow}>
          <Pressable style={styles.locationBtn} onPress={onOpenAddressModal}>
            <View style={styles.etaBadgeRow}>
              <Text style={styles.etaSuper}>ANTAR CEPAT · PURWOREJO</Text>
              <Ionicons name="flash" size={12} color={theme.colors.gold} />
            </View>
            <View style={styles.addressLine}>
              <Ionicons name="location" size={15} color="#FFFFFF" />
              <Text style={styles.addressText} numberOfLines={1}>
                {selectedAddress.label} · {selectedAddress.district}
              </Text>
              <Ionicons name="chevron-down" size={15} color="#D1FADF" />
            </View>
          </Pressable>

          <View style={styles.topRightActions}>
            <View style={styles.saldoChip}>
              <Ionicons name="wallet-outline" size={14} color={theme.colors.primaryDark} />
              <Text style={styles.saldoChipText}>Rp75rb</Text>
            </View>
            <Pressable style={styles.bellBtn} onPress={onOpenNotifications}>
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
              {unreadNotifications > 0 && <View style={styles.bellDot} />}
            </Pressable>
          </View>
        </View>

        {/* Greeting Headline */}
        <Text style={styles.heroHeadline}>Mau pesan apa hari ini, Fit?</Text>

        {/* Integrated Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={19} color={theme.colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder='Cari "dawet ireng", "sate", "clorot"...'
            placeholderTextColor={theme.colors.textMuted}
            style={styles.searchInput}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
            </Pressable>
          ) : (
            <Pressable style={styles.filterBtn} onPress={() => setActiveCategory('ALL')}>
              <Ionicons name="options-outline" size={17} color="#FFFFFF" />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* Promo Hero Banner (Modeled on Reference 1 & 3) */}
        <LinearGradient
          colors={['#123D29', '#168A52']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.6 }}
          style={styles.promoCard}
        >
          <View style={styles.promoLeft}>
            <View style={styles.promoTag}>
              <Text style={styles.promoTagText}>KOMISI UMKM CUMA 5%</Text>
            </View>
            <Text style={styles.promoTitle}>Harga Warung Asli{'\n'}Purworejo!</Text>
            <Text style={styles.promoSub}>
              Antar cepat atau Self-Pickup bebas ongkir. Pakai kode PUROHEMAT.
            </Text>
            <Pressable
              style={styles.promoCta}
              onPress={() => {
                if (MERCHANTS[0]) onSelectMerchant(MERCHANTS[0]);
              }}
            >
              <Text style={styles.promoCtaText}>Pesan Sekarang</Text>
              <Ionicons name="arrow-forward" size={14} color={theme.colors.ink} />
            </Pressable>
          </View>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
            }}
            style={styles.promoImage}
          />
        </LinearGradient>

        {/* Bento 3 Layanan Utama Puro (Modeled on Reference 2 Bento Cards) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Layanan Puro</Text>
          <Text style={styles.sectionMeta}>Wave 1 Aktif</Text>
        </View>

        <View style={styles.bentoRow}>
          {/* Big Left Bento: PuroFood */}
          <Pressable
            style={[styles.bentoLarge, { backgroundColor: '#E9F7EF' }]}
            onPress={() => setActiveCategory('Kuliner')}
          >
            <View style={styles.bentoIconCircle}>
              <Ionicons name="fast-food" size={22} color={theme.colors.primary} />
            </View>
            <Text style={styles.bentoTitle}>PuroFood</Text>
            <Text style={styles.bentoSub}>Kuliner &amp; jajanan{'\n'}120+ warung</Text>
            <View style={styles.bentoMiniTag}>
              <Text style={styles.bentoMiniTagText}>Antar / Ambil</Text>
            </View>
          </Pressable>

          {/* Right Stack: PuroMart + PuroKirim */}
          <View style={styles.bentoRightCol}>
            <Pressable
              style={[styles.bentoSmall, { backgroundColor: '#F3ECFC' }]}
              onPress={() => setActiveCategory('Sembako')}
            >
              <View style={[styles.bentoSmallIcon, { backgroundColor: '#FFFFFF' }]}>
                <Ionicons name="basket" size={19} color={theme.colors.purple} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bentoTitleSm}>PuroMart</Text>
                <Text style={styles.bentoSubSm}>Pasar &amp; oleh-oleh</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.purple} />
            </Pressable>

            <Pressable
              style={[styles.bentoSmall, { backgroundColor: '#FEF7E0' }]}
              onPress={onOpenPuroKirim}
            >
              <View style={[styles.bentoSmallIcon, { backgroundColor: '#FFFFFF' }]}>
                <MaterialCommunityIcons
                  name="cube-send"
                  size={20}
                  color={theme.colors.amber}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bentoTitleSm}>PuroKirim</Text>
                <Text style={styles.bentoSubSm}>Kurir instan lokal</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.amber} />
            </Pressable>
          </View>
        </View>

        {/* Horizontal Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORY_TABS.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setActiveCategory(cat.id)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Ionicons
                  name={cat.icon}
                  size={15}
                  color={active ? '#FFFFFF' : theme.colors.textSecondary}
                />
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Best Sellers 2-Column Grid (Modeled directly on Reference 3) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Terlaris di Purworejo</Text>
          <Pressable onPress={() => setActiveCategory('ALL')}>
            <Text style={styles.seeAll}>Lihat semua</Text>
          </Pressable>
        </View>

        <View style={styles.productGrid}>
          {filteredItems.slice(0, 6).map((item) => {
            const qty = cart[item.id] ?? 0;
            const discountPct =
              item.originalPriceRp && item.originalPriceRp > item.priceRp
                ? Math.round(
                    ((item.originalPriceRp - item.priceRp) / item.originalPriceRp) * 100,
                  )
                : 0;
            const merchant = MERCHANTS.find((m) => m.id === item.merchantId);

            return (
              <Pressable
                key={item.id}
                style={styles.productCard}
                onPress={() => merchant && onSelectMerchant(merchant)}
              >
                <View style={[styles.productImgWrap, { backgroundColor: item.tintBg }]}>
                  <Image source={{ uri: item.imageUrl }} style={styles.productImg} />
                  {discountPct > 0 && (
                    <View style={styles.discountBadge}>
                      <Text style={styles.discountBadgeText}>{discountPct}% OFF</Text>
                    </View>
                  )}
                </View>

                <View style={styles.productInfo}>
                  <View style={styles.etaInline}>
                    <Ionicons name="time-outline" size={11} color={theme.colors.primary} />
                    <Text style={styles.etaInlineText}>
                      {item.etaMins} mnt · {item.unitLabel}
                    </Text>
                  </View>
                  <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                  </Text>

                  <View style={styles.priceActionRow}>
                    <View>
                      <Text style={styles.productPrice}>{formatRp(item.priceRp)}</Text>
                      {item.originalPriceRp && (
                        <Text style={styles.originalPrice}>
                          {formatRp(item.originalPriceRp)}
                        </Text>
                      )}
                    </View>

                    {qty === 0 ? (
                      <Pressable
                        style={styles.addBtn}
                        onPress={(e) => {
                          e.stopPropagation();
                          onAddItem(item);
                        }}
                      >
                        <Text style={styles.addBtnText}>TAMBAH</Text>
                      </Pressable>
                    ) : (
                      <View style={styles.stepper}>
                        <Pressable
                          style={styles.stepBtn}
                          onPress={(e) => {
                            e.stopPropagation();
                            onRemoveItem(item.id);
                          }}
                        >
                          <Ionicons name="remove" size={14} color="#FFFFFF" />
                        </Pressable>
                        <Text style={styles.stepQty}>{qty}</Text>
                        <Pressable
                          style={styles.stepBtn}
                          onPress={(e) => {
                            e.stopPropagation();
                            onAddItem(item);
                          }}
                        >
                          <Ionicons name="add" size={14} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* UMKM Pilihan Terdekat */}
        <View style={[styles.sectionHeader, { marginTop: 8 }]}>
          <Text style={styles.sectionTitle}>UMKM Terdekat</Text>
          <Text style={styles.sectionMeta}>{filteredMerchants.length} mitra buka</Text>
        </View>

        <View style={styles.merchantList}>
          {filteredMerchants.map((m) => (
            <Pressable
              key={m.id}
              style={styles.merchantCard}
              onPress={() => onSelectMerchant(m)}
            >
              <View style={[styles.merchantThumbWrap, { backgroundColor: m.tintBg }]}>
                <Image source={{ uri: m.coverUrl }} style={styles.merchantThumb} />
                {m.promoLabel && (
                  <View style={styles.merchantPromoPill}>
                    <Text style={styles.merchantPromoText}>{m.promoLabel}</Text>
                  </View>
                )}
              </View>

              <View style={styles.merchantMeta}>
                <View style={styles.merchantTitleRow}>
                  <Text style={styles.merchantName} numberOfLines={1}>
                    {m.name}
                  </Text>
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text style={styles.ratingText}>{m.rating.toFixed(1)}</Text>
                  </View>
                </View>
                <Text style={styles.merchantTagline} numberOfLines={1}>
                  {m.tagline}
                </Text>
                <View style={styles.merchantFooterRow}>
                  <View style={styles.metaChip}>
                    <Ionicons name="location-outline" size={12} color={theme.colors.textMuted} />
                    <Text style={styles.metaChipText}>
                      {m.distanceKm} km · {m.etaMins} mnt
                    </Text>
                  </View>
                  {m.selfPickup && (
                    <View style={styles.pickupTag}>
                      <Ionicons name="walk-outline" size={12} color={theme.colors.primaryDark} />
                      <Text style={styles.pickupTagText}>Self-Pickup</Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          ))}
        </View>

        {totalCartItems > 0 && (
          <Pressable style={styles.inlineHint} onPress={onOpenCart}>
            <Ionicons name="checkmark-circle" size={16} color={theme.colors.primary} />
            <Text style={styles.inlineHintText}>
              {totalCartItems} item siap di keranjang — ketuk bar hijau di bawah untuk checkout.
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  heroHeader: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  locationBtn: { flex: 1 },
  etaBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  etaSuper: {
    color: '#D1FADF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  addressLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  addressText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  topRightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  saldoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  saldoChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.gold,
    borderWidth: 1.5,
    borderColor: '#168A52',
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 6,
    height: 48,
    gap: 8,
    ...theme.shadow.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.ink,
    fontWeight: '500',
  },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  promoCard: {
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    ...theme.shadow.md,
  },
  promoLeft: { flex: 1, gap: 6 },
  promoTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245,184,46,0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  promoTagText: {
    color: theme.colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  promoTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  promoSub: {
    color: '#D1FADF',
    fontSize: 11.5,
    lineHeight: 16,
  },
  promoCta: {
    alignSelf: 'flex-start',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  promoCtaText: {
    color: theme.colors.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  promoImage: {
    width: 96,
    height: 96,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.2,
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  seeAll: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bentoLarge: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
    minHeight: 132,
  },
  bentoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  bentoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ink,
    marginTop: 8,
  },
  bentoSub: {
    fontSize: 11.5,
    color: theme.colors.textSecondary,
    lineHeight: 15,
    marginTop: 2,
  },
  bentoMiniTag: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bentoMiniTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  bentoRightCol: {
    flex: 1.15,
    gap: 10,
  },
  bentoSmall: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bentoSmallIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  bentoTitleSm: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  bentoSubSm: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  catScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  catChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  catChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  productCard: {
    width: '48.3%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  productImgWrap: {
    width: '100%',
    height: 114,
    position: 'relative',
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: theme.colors.gold,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountBadgeText: {
    color: theme.colors.ink,
    fontSize: 10,
    fontWeight: '800',
  },
  productInfo: {
    padding: 10,
    gap: 4,
  },
  etaInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  etaInlineText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
    lineHeight: 18,
    minHeight: 36,
  },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  originalPrice: {
    fontSize: 10.5,
    color: theme.colors.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  addBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 6,
  },
  stepBtn: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQty: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  merchantList: { gap: 10 },
  merchantCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  merchantThumbWrap: {
    width: 84,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  merchantThumb: { width: '100%', height: '100%' },
  merchantPromoPill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(16,24,40,0.78)',
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 5,
    alignItems: 'center',
  },
  merchantPromoText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  merchantMeta: { flex: 1, justifyContent: 'space-between' },
  merchantTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  merchantName: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF7E0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: { fontSize: 11.5, fontWeight: '800', color: theme.colors.ink },
  merchantTagline: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  merchantFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaChipText: { fontSize: 11.5, fontWeight: '600', color: theme.colors.textSecondary },
  pickupTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pickupTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  inlineHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.primaryLight,
    padding: 12,
    borderRadius: 12,
  },
  inlineHintText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primaryDark,
  },
});
