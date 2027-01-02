import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  PROMO_SLIDES,
  type MerchantStore,
  type PromoSlide,
  type SavedAddress,
} from '../data/sandboxData';
import { SoftyFadeIn, SoftyPressable, SoftyPulseDot } from '../components/SoftyMotion';
import { theme } from '../theme';

interface Props {
  merchants?: MerchantStore[];
  selectedAddress: SavedAddress;
  unreadNotifications: number;
  cartCount: number;
  onOpenAddressModal: () => void;
  onOpenNotifications: () => void;
  onOpenSearch: (initialCategory?: string) => void;
  onSelectMerchant: (merchant: MerchantStore) => void;
  onOpenPuroKirim: () => void;
  onOpenVoucher?: () => void;
}

const SLIDE_WIDTH = 360;

const CATEGORY_CHIPS = ['Semua', 'Kuliner', 'Minuman', 'Oleh-Oleh', 'Sembako'] as const;

export function HomeScreen({
  merchants = [],
  selectedAddress,
  unreadNotifications,
  cartCount,
  onOpenAddressModal,
  onOpenNotifications,
  onOpenSearch,
  onSelectMerchant,
  onOpenPuroKirim,
  onOpenVoucher,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const slideWidth = Math.min(screenWidth, 430) - 32;
  const carouselRef = useRef<ScrollView>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('Semua');

  const filteredMerchants = useMemo(() => {
    if (activeCategory === 'Semua') return merchants;
    if (activeCategory === 'Minuman') {
      return merchants.filter(
        (m) => m.category === 'Minuman' || m.tagline.toLowerCase().includes('dawet'),
      );
    }
    return merchants.filter((m) => m.category === activeCategory);
  }, [activeCategory, merchants]);

  const handlePromoAction = (slide: PromoSlide) => {
    if (slide.action === 'PURO_KIRIM') {
      onOpenPuroKirim();
      return;
    }
    if (slide.action === 'VOUCHER') {
      if (onOpenVoucher) {
        onOpenVoucher();
      } else {
        onOpenSearch();
      }
      return;
    }
    onOpenSearch('Self-Pickup');
  };

  const handleCarouselScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (slideWidth + 12));
    if (idx >= 0 && idx < PROMO_SLIDES.length) {
      setActiveSlide(idx);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingBottom: cartCount > 0 ? 156 : 104 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Curved Emerald Gradient Top Header — Stitch Beranda.html */}
      <LinearGradient
        colors={[theme.colors.primaryDeep, theme.colors.primary, theme.colors.primaryMid]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroHeader, { paddingTop: Math.max(insets.top, 14) + 10 }]}
      >
        <View style={styles.topRow}>
          <View style={styles.brandCol}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.wordmark}>puro</Text>
              <SoftyPulseDot color="#F6C945" size={8} />
            </View>
            <SoftyPressable style={styles.addressBtn} onPress={onOpenAddressModal}>
              <Ionicons name="location" size={15} color={theme.colors.accent} />
              <Text style={styles.addressText} numberOfLines={1}>
                {selectedAddress.label} · {selectedAddress.district}
              </Text>
              <Ionicons name="chevron-down" size={15} color="#FFFFFF" />
            </SoftyPressable>
          </View>

          <SoftyPressable
            style={styles.bellBtn}
            onPress={onOpenNotifications}
            accessibilityLabel="Notifikasi"
          >
            <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
            {unreadNotifications > 0 && <View style={styles.bellDot} />}
          </SoftyPressable>
        </View>

        <SoftyFadeIn delay={40}>
          <Text style={styles.heroHeadline}>Mau pesan apa hari ini?</Text>
        </SoftyFadeIn>

        {/* Integrated White Pill Search Bar */}
        <SoftyPressable style={styles.searchBar} onPress={() => onOpenSearch()}>
          <Ionicons name="search" size={19} color={theme.colors.textMuted} />
          <Text style={styles.searchPlaceholder} numberOfLines={1}>
            Cari &quot;dawet ireng&quot;, &quot;sate&quot;, &quot;clorot&quot;...
          </Text>
          <View style={styles.filterIconPill}>
            <Ionicons name="options-outline" size={17} color={theme.colors.primaryDark} />
          </View>
        </SoftyPressable>
      </LinearGradient>

      <View style={styles.body}>
        {/* Promo Hero Slideshow — 3 Slides + Dots */}
        <View style={styles.promoSection}>
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled={false}
            snapToInterval={SLIDE_WIDTH + 12}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
            onMomentumScrollEnd={handleCarouselScroll}
          >
            {PROMO_SLIDES.map((slide) => (
              <LinearGradient
                key={slide.id}
                colors={[slide.gradient[0], slide.gradient[1]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0.4 }}
                style={[styles.promoSlide, { width: SLIDE_WIDTH }]}
              >
                <View style={styles.promoLeft}>
                  <Text style={styles.promoTitle}>{slide.title}</Text>
                  <Text style={styles.promoSub}>{slide.subtitle}</Text>
                  <Pressable
                    style={styles.promoCta}
                    onPress={() => handlePromoAction(slide)}
                  >
                    <Text style={styles.promoCtaText}>{slide.ctaLabel} →</Text>
                  </Pressable>
                </View>
                <Image source={{ uri: slide.imageUrl }} style={styles.promoImage} />
              </LinearGradient>
            ))}
          </ScrollView>

          <View style={styles.dotsRow}>
            {PROMO_SLIDES.map((slide, i) => (
              <Pressable
                key={slide.id}
                onPress={() => {
                  setActiveSlide(i);
                  carouselRef.current?.scrollTo({ x: i * (SLIDE_WIDTH + 12), animated: true });
                }}
                style={[
                  styles.dot,
                  activeSlide === i ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Layanan Puro Asymmetric Bento Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Layanan Puro</Text>
          </View>

          <View style={styles.bentoGrid}>
            <Pressable
              style={styles.bentoLarge}
              onPress={() => onOpenSearch('Kuliner')}
            >
              <View style={styles.bentoLargeTop}>
                <View style={styles.bentoIconLg}>
                  <Ionicons name="restaurant" size={21} color={theme.colors.primaryDark} />
                </View>
                <View style={styles.bentoPill}>
                  <Text style={styles.bentoPillText}>Antar / Ambil</Text>
                </View>
              </View>
              <View style={styles.bentoLargeBottom}>
                <Text style={styles.bentoTitleLg}>PuroFood</Text>
                <Text style={styles.bentoSub}>Kuliner &amp; jajanan UMKM lokal</Text>
              </View>
            </Pressable>

            <View style={styles.bentoRightCol}>
              <Pressable
                style={[styles.bentoSmall, { backgroundColor: theme.colors.secondarySoft }]}
                onPress={() => onOpenSearch('Sembako')}
              >
                <View style={styles.bentoIconSm}>
                  <Ionicons name="storefront" size={18} color={theme.colors.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bentoTitleSm}>PuroMart</Text>
                  <Text style={styles.bentoSubSm}>Pasar &amp; oleh-oleh</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.bentoSmall, { backgroundColor: theme.colors.accentSoft }]}
                onPress={onOpenPuroKirim}
              >
                <View style={styles.bentoIconSm}>
                  <MaterialCommunityIcons
                    name="truck-fast"
                    size={19}
                    color={theme.colors.accentAmber}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bentoTitleSm}>PuroKirim</Text>
                  <Text style={styles.bentoSubSm}>Kurir instan lokal</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Horizontal Category Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {CATEGORY_CHIPS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* UMKM Pilihan Terdekat */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>UMKM Pilihan Terdekat</Text>
            <Pressable onPress={() => onOpenSearch()}>
              <Text style={styles.seeAllText}>Lihat semua</Text>
            </Pressable>
          </View>

          <View style={styles.merchantList}>
            {filteredMerchants.length === 0 ? (
              <View
                style={[
                  styles.merchantCard,
                  { padding: 24, alignItems: 'center', gap: 8 },
                ]}
              >
                <Ionicons name="storefront-outline" size={30} color={theme.colors.textMuted} />
                <Text style={styles.merchantName}>Belum ada warung buka saat ini</Text>
                <Text
                  style={[styles.merchantMeta, { textAlign: 'center', lineHeight: 18 }]}
                >
                  Mitra UMKM Purworejo yang sudah terdaftar dan buka akan langsung tampil di sini.
                </Text>
              </View>
            ) : (
              filteredMerchants.map((merchant) => (
                <Pressable
                  key={merchant.id}
                  style={styles.merchantCard}
                  onPress={() => onSelectMerchant(merchant)}
                >
                  <View style={styles.merchantCoverWrap}>
                    <Image source={{ uri: merchant.coverUrl }} style={styles.merchantCover} />
                    <View style={styles.avatarRing}>
                      <Image source={{ uri: merchant.avatarUrl }} style={styles.merchantAvatar} />
                    </View>
                    <View style={styles.ratingFloat}>
                      <Ionicons name="star" size={12} color={theme.colors.accent} />
                      <Text style={styles.ratingFloatText}>
                        {merchant.rating.toFixed(1)} ({merchant.reviewCount})
                      </Text>
                    </View>
                  </View>

                  <View style={styles.merchantBody}>
                    <Text style={styles.merchantName}>{merchant.name}</Text>
                    <Text style={styles.merchantMeta} numberOfLines={1}>
                      {merchant.tagline.split('&')[0]?.trim()} · {merchant.distanceKm} km ·{' '}
                      {merchant.etaMins} mnt
                    </Text>

                    <View style={styles.badgeRow}>
                      <View style={styles.badgeGreen}>
                        <Ionicons
                          name="checkmark-circle"
                          size={12}
                          color={theme.colors.primaryDark}
                        />
                        <Text style={styles.badgeGreenText}>Harga Warung Asli</Text>
                      </View>
                      {merchant.selfPickup && (
                        <View style={styles.badgePurple}>
                          <Ionicons name="storefront" size={12} color={theme.colors.secondary} />
                          <Text style={styles.badgePurpleText}>Bisa Self-Pickup</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  heroHeader: {
    paddingHorizontal: 16,
    paddingBottom: 22,
    borderBottomLeftRadius: theme.radius.hero,
    borderBottomRightRadius: theme.radius.hero,
    ...theme.shadow.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  brandCol: {
    flex: 1,
    minWidth: 0,
  },
  wordmark: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 28,
  },
  addressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  addressText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primaryHero,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: theme.colors.danger,
    borderWidth: 1.5,
    borderColor: theme.colors.primaryHero,
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.full,
    paddingLeft: 16,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
    ...theme.shadow.md,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  filterIconPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingTop: 16,
    gap: 20,
  },
  promoSection: {
    gap: 8,
  },
  carouselContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  promoSlide: {
    borderRadius: theme.radius.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    ...theme.shadow.md,
  },
  promoLeft: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  promoTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  promoSub: {
    fontSize: 12,
    color: '#E8F6EE',
    lineHeight: 17,
  },
  promoCta: {
    marginTop: 4,
    backgroundColor: theme.colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  promoCtaText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  promoImage: {
    width: 92,
    height: 108,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 20,
    backgroundColor: theme.colors.primaryDark,
  },
  dotInactive: {
    width: 6,
    backgroundColor: theme.colors.border,
  },
  section: {
    paddingHorizontal: 16,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  bentoGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  bentoLarge: {
    flex: 1,
    backgroundColor: theme.colors.primaryBento,
    borderWidth: 1,
    borderColor: theme.colors.primarySoft,
    borderRadius: theme.radius.xl,
    padding: 13,
    justifyContent: 'space-between',
    minHeight: 148,
  },
  bentoLargeTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  bentoIconLg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  bentoPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  bentoPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  bentoLargeBottom: {
    gap: 3,
  },
  bentoTitleLg: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  bentoSub: {
    fontSize: 12,
    color: theme.colors.text,
    lineHeight: 16,
  },
  bentoRightCol: {
    flex: 1,
    gap: 12,
  },
  bentoSmall: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bentoIconSm: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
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
    fontSize: 11.5,
    color: theme.colors.text,
    lineHeight: 15,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  catChipActive: {
    backgroundColor: theme.colors.primaryDark,
    borderColor: theme.colors.primaryDark,
  },
  catChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.text,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  merchantList: {
    gap: 14,
  },
  merchantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadow.md,
  },
  merchantCoverWrap: {
    height: 132,
    width: '100%',
    position: 'relative',
  },
  merchantCover: {
    width: '100%',
    height: '100%',
  },
  avatarRing: {
    position: 'absolute',
    bottom: 8,
    left: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    ...theme.shadow.sm,
  },
  merchantAvatar: {
    width: '100%',
    height: '100%',
  },
  ratingFloat: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    ...theme.shadow.sm,
  },
  ratingFloatText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: theme.colors.ink,
    fontVariant: ['tabular-nums'],
  },
  merchantBody: {
    padding: 13,
    gap: 6,
  },
  merchantName: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  merchantMeta: {
    fontSize: 12.5,
    color: theme.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  badgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  badgeGreenText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  badgePurple: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.secondarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  badgePurpleText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.secondary,
  },
});
