import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
  type MerchantStore,
  type MenuItem,
} from '../data/sandboxData';
import { formatRp, theme } from '../theme';

/* ============================================================================
 * SCREEN 14: PENCARIAN & DAFTAR TOKO (Stitch Pencarian.html)
 * ============================================================================ */
interface SearchStoresProps {
  merchants?: MerchantStore[];
  menuItems?: MenuItem[];
  initialCategory?: string;
  onBack: () => void;
  onSelectMerchant: (merchant: MerchantStore) => void;
}

const SEARCH_CATS = ['Semua', 'Kuliner', 'Sembako & UMKM', 'Oleh-Oleh'] as const;
const POPULAR_KEYWORDS = ['Dawet Ireng', 'Sate Winong', 'Beras Sindurjan', 'Clorot'] as const;

export function SearchStoresScreen({
  merchants = [],
  menuItems = [],
  initialCategory,
  onBack,
  onSelectMerchant,
}: SearchStoresProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>(
    initialCategory === 'Sembako'
      ? 'Sembako & UMKM'
      : initialCategory === 'Kuliner'
        ? 'Kuliner'
        : 'Semua',
  );
  const [onlyNearest, setOnlyNearest] = useState(false);
  const [onlyTopRated, setOnlyTopRated] = useState(false);
  const [onlySelfPickup, setOnlySelfPickup] = useState(initialCategory === 'Self-Pickup');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = merchants.filter((m) => {
      const catOk =
        cat === 'Semua' ||
        (cat === 'Sembako & UMKM' && (m.category === 'Sembako' || m.service === 'PURO_MART')) ||
        m.category === cat;
      const qOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.tagline.toLowerCase().includes(q) ||
        m.district.toLowerCase().includes(q) ||
        menuItems.some(
          (item) => item.merchantId === m.id && item.name.toLowerCase().includes(q),
        );
      const ratingOk = !onlyTopRated || m.rating >= 4.7;
      const pickupOk = !onlySelfPickup || m.selfPickup;
      return catOk && qOk && ratingOk && pickupOk;
    });
    return onlyNearest ? [...list].sort((a, b) => a.distanceKm - b.distanceKm) : list;
  }, [cat, merchants, menuItems, onlyNearest, onlySelfPickup, onlyTopRated, query]);

  return (
    <View style={styles.root}>
      {/* Sticky Search Header */}
      <View style={[styles.searchHeader, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.searchBarRow}>
          <Pressable style={styles.backBtn} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
          </Pressable>
          <View style={styles.searchInputWrap}>
            <Ionicons name="search" size={18} color={theme.colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder='Cari "dawet ireng", "sate", "beras"...'
              placeholderTextColor={theme.colors.textMuted}
              style={styles.searchInput}
              autoFocus={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Category Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {SEARCH_CATS.map((c) => {
            const active = cat === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCat(c)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Secondary Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <Pressable
            onPress={() => setOnlyNearest((v) => !v)}
            style={[styles.subFilterChip, onlyNearest && styles.subFilterChipActive]}
          >
            <Ionicons
              name="navigate-outline"
              size={13}
              color={onlyNearest ? theme.colors.primaryDark : theme.colors.textSecondary}
            />
            <Text style={[styles.subFilterText, onlyNearest && styles.subFilterTextActive]}>
              Terdekat
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setOnlyTopRated((v) => !v)}
            style={[styles.subFilterChip, onlyTopRated && styles.subFilterChipActive]}
          >
            <Ionicons
              name="star"
              size={13}
              color={onlyTopRated ? theme.colors.accentAmber : theme.colors.accent}
            />
            <Text style={[styles.subFilterText, onlyTopRated && styles.subFilterTextActive]}>
              Rating 4.7+
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setOnlySelfPickup((v) => !v)}
            style={[styles.subFilterChip, onlySelfPickup && styles.subFilterChipActive]}
          >
            <Ionicons
              name="storefront-outline"
              size={13}
              color={onlySelfPickup ? theme.colors.secondary : theme.colors.textSecondary}
            />
            <Text style={[styles.subFilterText, onlySelfPickup && styles.subFilterTextActive]}>
              Bisa Self-Pickup
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.searchBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Popular Keywords */}
        <View style={styles.popularRow}>
          <Text style={styles.popularLabel}>Populer:</Text>
          {POPULAR_KEYWORDS.map((kw) => (
            <Pressable
              key={kw}
              style={styles.popularChip}
              onPress={() => setQuery(kw)}
            >
              <Text style={styles.popularChipText}>{kw}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.resultHeader}>
          <Text style={styles.resultTitle}>Mitra UMKM Terdekat</Text>
          <Text style={styles.resultCount}>{results.length} toko ditemukan</Text>
        </View>

        {results.map((merchant) => (
          <Pressable
            key={merchant.id}
            style={styles.searchStoreCard}
            onPress={() => onSelectMerchant(merchant)}
          >
            <View style={styles.searchCoverWrap}>
              <Image source={{ uri: merchant.coverUrl }} style={styles.searchCover} />
              {merchant.promoLabel && (
                <View style={styles.promoFloat}>
                  <Ionicons name="pricetag" size={11} color={theme.colors.ink} />
                  <Text style={styles.promoFloatText}>{merchant.promoLabel}</Text>
                </View>
              )}
              <View style={styles.etaFloat}>
                <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                <Text style={styles.etaFloatText}>{merchant.etaRange}</Text>
              </View>
            </View>

            <View style={styles.searchCardBody}>
              <View style={styles.searchTitleRow}>
                <Text style={styles.searchStoreName} numberOfLines={1}>
                  {merchant.name}
                </Text>
                <View style={styles.ratingInline}>
                  <Ionicons name="star" size={13} color={theme.colors.accent} />
                  <Text style={styles.ratingInlineVal}>{merchant.rating.toFixed(1)}</Text>
                </View>
              </View>

              <Text style={styles.searchStoreTagline} numberOfLines={1}>
                {merchant.tagline} · {merchant.district}
              </Text>

              <View style={styles.searchCardFooter}>
                <Text style={styles.searchFeeText}>
                  Ongkir {formatRp(merchant.deliveryFeePreviewRp)} · {merchant.distanceKm} km
                </Text>
                {merchant.selfPickup && (
                  <View style={styles.badgePurpleMini}>
                    <Text style={styles.badgePurpleMiniText}>Bisa Self-Pickup</Text>
                  </View>
                )}
              </View>
              <View style={styles.commissionChip}>
                <Ionicons name="checkmark-circle" size={12} color={theme.colors.primaryDark} />
                <Text style={styles.commissionChipText}>Komisi 5% · UMKM Lokal Purworejo</Text>
              </View>
            </View>
          </Pressable>
        ))}

        {results.length === 0 && (
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={32} color={theme.colors.textMuted} />
            <Text style={styles.emptyTitle}>Belum ketemu toko yang cocok</Text>
            <Text style={styles.emptySub}>Coba kata kunci lain seperti &quot;Dawet&quot; atau &quot;Sate&quot;.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* ============================================================================
 * SCREEN 2: DETAIL TOKO & KATALOG MENU (Stitch DetailToko.html)
 * ============================================================================ */
interface DetailProps {
  merchant: MerchantStore;
  menuItems?: MenuItem[];
  cart: Record<string, number>;
  onAddItem: (item: MenuItem) => void;
  onRemoveItem: (itemId: string) => void;
  onBack: () => void;
  onOpenCheckout: () => void;
}

export function MerchantDetailScreen({
  merchant,
  menuItems = [],
  cart,
  onAddItem,
  onRemoveItem,
  onBack,
  onOpenCheckout,
}: DetailProps) {
  const insets = useSafeAreaInsets();
  const [liked, setLiked] = useState(false);

  const items = menuItems.filter((i) => i.merchantId === merchant.id);
  const totalCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalRp = menuItems.reduce(
    (sum, item) => sum + (cart[item.id] ?? 0) * item.priceRp,
    0,
  );

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: totalCount > 0 ? 116 : 40 }}
      >
        {/* Full-bleed Cover + Floating Circular Header Buttons */}
        <View style={[styles.coverWrap, { backgroundColor: merchant.tintBg }]}>
          <Image source={{ uri: merchant.coverUrl }} style={styles.coverImg} />
          <View style={[styles.floatingHeader, { top: Math.max(insets.top, 14) + 6 }]}>
            <Pressable style={styles.roundBtn} onPress={onBack}>
              <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
            </Pressable>
            <View style={styles.rightBtns}>
              <Pressable style={styles.roundBtn} onPress={() => setLiked((v) => !v)}>
                <Ionicons
                  name={liked ? 'heart' : 'heart-outline'}
                  size={20}
                  color={liked ? theme.colors.danger : theme.colors.ink}
                />
              </Pressable>
              <Pressable
                style={styles.roundBtn}
                onPress={() =>
                  Alert.alert('Bagikan Toko', `Tautan ${merchant.name} disalin ke papan klip.`)
                }
              >
                <Ionicons name="share-social-outline" size={19} color={theme.colors.ink} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Overlapping 24px White Sheet */}
        <View style={styles.sheet}>
          <View style={styles.titleRow}>
            <Image source={{ uri: merchant.avatarUrl }} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{merchant.name}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color={theme.colors.accent} />
                <Text style={styles.ratingStrong}>{merchant.rating.toFixed(1)}</Text>
                <Text style={styles.ratingMuted}>
                  ({merchant.reviewCount} ulasan) · {merchant.distanceKm} km
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.tagline}>{merchant.tagline}</Text>

          {/* 3-Column Info Strip */}
          <View style={styles.infoStrip}>
            <View style={styles.infoItem}>
              <Ionicons name="bicycle-outline" size={15} color={theme.colors.primaryDark} />
              <Text style={styles.infoText}>Antar {merchant.etaMins} mnt</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="storefront-outline" size={15} color={theme.colors.secondary} />
              <Text style={styles.infoText}>
                {merchant.selfPickup ? 'Bisa Self-Pickup' : 'Antar Kurir Puro'}
              </Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={15} color={theme.colors.textSecondary} />
              <Text style={styles.infoText}>{merchant.openHours}</Text>
            </View>
          </View>

          {/* Trust Pills */}
          <View style={styles.trustRow}>
            <View style={styles.trustChipGreen}>
              <Ionicons name="checkmark-circle" size={13} color={theme.colors.primaryDark} />
              <Text style={styles.trustChipGreenText}>Halal &amp; Higienis</Text>
            </View>
            <View style={styles.trustChipGold}>
              <Ionicons name="shield-checkmark" size={13} color={theme.colors.accentAmber} />
              <Text style={styles.trustChipGoldText}>Komisi UMKM 5% · Harga Asli</Text>
            </View>
          </View>

          {/* Menu Section */}
          <View style={styles.menuHeaderRow}>
            <Text style={styles.menuHeader}>Menu Favorit</Text>
            <Text style={styles.menuCount}>{items.length} menu tersedia</Text>
          </View>

          <View style={styles.menuList}>
            {items.length === 0 && (
              <View style={styles.emptyBox}>
                <Ionicons name="fast-food-outline" size={28} color={theme.colors.textMuted} />
                <Text style={styles.emptyTitle}>Menu belum tersedia</Text>
                <Text style={styles.emptySub}>
                  Mitra UMKM ini belum menambahkan katalog produk aktif.
                </Text>
              </View>
            )}
            {items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <View key={item.id} style={styles.menuCard}>
                  <Image source={{ uri: item.imageUrl }} style={styles.menuImg} />
                  <View style={styles.menuBody}>
                    <Text style={styles.menuName}>{item.name}</Text>
                    <Text style={styles.menuDesc} numberOfLines={2}>
                      {item.description}
                    </Text>

                    <View style={styles.menuPriceRow}>
                      <View style={styles.priceWrap}>
                        <Text style={styles.menuPrice}>{formatRp(item.priceRp)}</Text>
                        {item.originalPriceRp !== undefined && (
                          <Text style={styles.menuStrike}>
                            {formatRp(item.originalPriceRp)}
                          </Text>
                        )}
                      </View>

                      {qty > 0 ? (
                        <View style={styles.stepper}>
                          <Pressable
                            style={styles.stepBtn}
                            onPress={() => onRemoveItem(item.id)}
                          >
                            <Text style={styles.stepBtnText}>−</Text>
                          </Pressable>
                          <Text style={styles.stepVal}>{qty}</Text>
                          <Pressable
                            style={styles.stepBtnAdd}
                            onPress={() => onAddItem(item)}
                          >
                            <Text style={styles.stepBtnAddText}>+</Text>
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable style={styles.addBtn} onPress={() => onAddItem(item)}>
                          <Ionicons name="add" size={15} color="#FFFFFF" />
                          <Text style={styles.addBtnText}>Tambah</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      {totalCount > 0 && (
        <View style={[styles.bottomBarWrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={styles.checkoutBar} onPress={onOpenCheckout}>
            <View style={styles.checkoutBarLeft}>
              <View style={styles.bagBadge}>
                <Ionicons name="bag-handle" size={16} color={theme.colors.primaryDark} />
              </View>
              <View>
                <Text style={styles.checkoutMeta}>{totalCount} item di keranjang</Text>
                <Text style={styles.checkoutTotal}>{formatRp(totalRp)}</Text>
              </View>
            </View>
            <View style={styles.checkoutCtaPill}>
              <Text style={styles.checkoutCtaText}>Checkout →</Text>
            </View>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  searchHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 10,
    gap: 10,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.full,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: theme.colors.ink,
    paddingVertical: 0,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.bg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  catPillActive: {
    backgroundColor: theme.colors.primaryDark,
    borderColor: theme.colors.primaryDark,
  },
  catPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  catPillTextActive: {
    color: '#FFFFFF',
  },
  subFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  subFilterChipActive: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
  },
  subFilterText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  subFilterTextActive: {
    color: theme.colors.primaryDark,
    fontWeight: '700',
  },
  searchBody: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  popularRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  popularLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  popularChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  popularChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: theme.colors.ink,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  resultCount: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  searchStoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadow.md,
  },
  searchCoverWrap: {
    height: 120,
    position: 'relative',
  },
  searchCover: {
    width: '100%',
    height: '100%',
  },
  promoFloat: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.accent,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  promoFloatText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  etaFloat: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 24, 40, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  etaFloatText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchCardBody: {
    padding: 13,
    gap: 6,
  },
  searchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  searchStoreName: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingInlineVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  searchStoreTagline: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
  },
  searchCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  searchFeeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
    fontVariant: ['tabular-nums'],
  },
  badgePurpleMini: {
    backgroundColor: theme.colors.secondarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  badgePurpleMiniText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.secondary,
  },
  commissionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  commissionChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  emptySub: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  coverWrap: {
    height: 224,
    position: 'relative',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  floatingHeader: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rightBtns: {
    flexDirection: 'row',
    gap: 8,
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
  sheet: {
    marginTop: -24,
    backgroundColor: theme.colors.bg,
    borderTopLeftRadius: theme.radius.xxl,
    borderTopRightRadius: theme.radius.xxl,
    padding: 16,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingStrong: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ratingMuted: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
  },
  tagline: {
    fontSize: 13.5,
    color: theme.colors.text,
    lineHeight: 19,
  },
  infoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  infoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  infoDivider: {
    width: 1,
    height: 18,
    backgroundColor: theme.colors.border,
  },
  infoText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trustChipGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  trustChipGreenText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  trustChipGold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  trustChipGoldText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.accentAmber,
  },
  menuHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  menuHeader: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  menuCount: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  menuList: {
    gap: 12,
  },
  menuCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    gap: 12,
    ...theme.shadow.sm,
  },
  menuImg: {
    width: 84,
    height: 84,
    borderRadius: 12,
  },
  menuBody: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 4,
  },
  menuName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  menuDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 16,
  },
  menuPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.primaryDark,
    fontVariant: ['tabular-nums'],
  },
  menuStrike: {
    fontSize: 11.5,
    color: theme.colors.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
  stepVal: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ink,
    minWidth: 14,
    textAlign: 'center',
  },
  stepBtnAdd: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAddText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomBarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: 'rgba(246, 248, 247, 0.94)',
  },
  checkoutBar: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.lg,
  },
  checkoutBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bagBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutMeta: {
    fontSize: 11,
    color: '#D1FADF',
    fontWeight: '600',
  },
  checkoutTotal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  checkoutCtaPill: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.radius.full,
  },
  checkoutCtaText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ink,
  },
});
