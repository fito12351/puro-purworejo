import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MENU_ITEMS, type MerchantStore, type MenuItem } from '../data/sandboxData';
import { formatRp, theme } from '../theme';

interface Props {
  merchant: MerchantStore;
  cart: Record<string, number>;
  onAddItem: (item: MenuItem) => void;
  onRemoveItem: (itemId: string) => void;
  onBack: () => void;
  onOpenCheckout: () => void;
}

export function MerchantDetailScreen({
  merchant,
  cart,
  onAddItem,
  onRemoveItem,
  onBack,
  onOpenCheckout,
}: Props) {
  const insets = useSafeAreaInsets();
  const [liked, setLiked] = useState(false);

  const items = MENU_ITEMS.filter((i) => i.merchantId === merchant.id);
  const totalCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalRp = MENU_ITEMS.reduce(
    (sum, item) => sum + (cart[item.id] ?? 0) * item.priceRp,
    0,
  );
  const totalReviews =
    merchant.ratingBreakdown.star5 +
    merchant.ratingBreakdown.star4 +
    merchant.ratingBreakdown.star3;

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 112 }}
      >
        {/* Hero Cover Photo (Modeled on Reference 1 Center Screen) */}
        <View style={[styles.coverWrap, { backgroundColor: merchant.tintBg }]}>
          <Image source={{ uri: merchant.coverUrl }} style={styles.coverImg} />
          <View
            style={[
              styles.floatingHeader,
              { top: Math.max(insets.top, 14) + 6 },
            ]}
          >
            <Pressable style={styles.roundBtn} onPress={onBack}>
              <Ionicons name="chevron-back" size={21} color={theme.colors.ink} />
            </Pressable>
            <View style={styles.rightBtns}>
              <Pressable style={styles.roundBtn} onPress={() => setLiked((v) => !v)}>
                <Ionicons
                  name={liked ? 'heart' : 'heart-outline'}
                  size={20}
                  color={liked ? theme.colors.danger : theme.colors.ink}
                />
              </Pressable>
              <Pressable style={styles.roundBtn}>
                <Ionicons name="share-social-outline" size={19} color={theme.colors.ink} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Overlapping Main Sheet */}
        <View style={styles.sheet}>
          <View style={styles.titleRow}>
            <Image source={{ uri: merchant.avatarUrl }} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{merchant.name}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.ratingStrong}>{merchant.rating.toFixed(1)}</Text>
                <Text style={styles.ratingMuted}>
                  ({merchant.reviewCount} ulasan) · {merchant.distanceKm} km
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.tagline}>{merchant.tagline}</Text>

          {/* Info Strip */}
          <View style={styles.infoStrip}>
            <View style={styles.infoItem}>
              <Ionicons name="bicycle-outline" size={15} color={theme.colors.primary} />
              <Text style={styles.infoText}>Antar {merchant.etaMins} mnt</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="walk-outline" size={15} color={theme.colors.purple} />
              <Text style={styles.infoText}>Bisa Self-Pickup</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={15} color={theme.colors.textSecondary} />
              <Text style={styles.infoText}>{merchant.openHours.split(' ')[0]}</Text>
            </View>
          </View>

          {/* Trust Badges */}
          <View style={styles.trustRow}>
            <View style={styles.trustChip}>
              <Ionicons name="checkmark-circle" size={14} color={theme.colors.primary} />
              <Text style={styles.trustText}>Halal &amp; Higienis</Text>
            </View>
            <View style={styles.trustChip}>
              <Ionicons name="pricetag" size={13} color={theme.colors.purple} />
              <Text style={styles.trustText}>Harga Warung Asli (Komisi 5%)</Text>
            </View>
          </View>

          {/* Menu List */}
          <Text style={styles.sectionTitle}>Daftar Menu ({items.length})</Text>
          <View style={styles.menuStack}>
            {items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <View key={item.id} style={styles.menuCard}>
                  <Image source={{ uri: item.imageUrl }} style={styles.menuImg} />
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuName}>{item.name}</Text>
                    <Text style={styles.menuDesc} numberOfLines={2}>
                      {item.description}
                    </Text>
                    <View style={styles.menuBottom}>
                      <View>
                        <Text style={styles.menuPrice}>{formatRp(item.priceRp)}</Text>
                        {item.originalPriceRp && (
                          <Text style={styles.menuOrig}>
                            {formatRp(item.originalPriceRp)}
                          </Text>
                        )}
                      </View>
                      {qty === 0 ? (
                        <Pressable
                          style={styles.addBtn}
                          onPress={() => onAddItem(item)}
                        >
                          <Ionicons name="add" size={15} color={theme.colors.primaryDark} />
                          <Text style={styles.addBtnText}>Tambah</Text>
                        </Pressable>
                      ) : (
                        <View style={styles.stepper}>
                          <Pressable
                            style={styles.stepBtn}
                            onPress={() => onRemoveItem(item.id)}
                          >
                            <Ionicons name="remove" size={14} color="#FFFFFF" />
                          </Pressable>
                          <Text style={styles.stepQty}>{qty}</Text>
                          <Pressable
                            style={styles.stepBtn}
                            onPress={() => onAddItem(item)}
                          >
                            <Ionicons name="add" size={14} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Ratings & Reviews Breakdown (Modeled directly on Reference 1) */}
          <View style={styles.reviewCard}>
            <View style={styles.reviewHead}>
              <Text style={styles.sectionTitle}>Rating &amp; Ulasan Pembeli</Text>
              <Text style={styles.reviewAddr}>{merchant.district}</Text>
            </View>
            <View style={styles.reviewBody}>
              <View style={styles.reviewScoreBox}>
                <Text style={styles.bigRating}>{merchant.rating.toFixed(1)}</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Ionicons key={s} name="star" size={12} color="#F59E0B" />
                  ))}
                </View>
                <Text style={styles.reviewCountSub}>{merchant.reviewCount} ulasan</Text>
              </View>
              <View style={styles.barsCol}>
                {[
                  { label: '5', count: merchant.ratingBreakdown.star5 },
                  { label: '4', count: merchant.ratingBreakdown.star4 },
                  { label: '3', count: merchant.ratingBreakdown.star3 },
                ].map((row) => {
                  const pct = totalReviews > 0 ? (row.count / totalReviews) * 100 : 0;
                  return (
                    <View key={row.label} style={styles.barRow}>
                      <Text style={styles.barLabel}>{row.label}★</Text>
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${pct}%` }]} />
                      </View>
                      <Text style={styles.barNum}>{row.count}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Checkout CTA */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, 12) + 4 },
        ]}
      >
        <View style={styles.cartIconBox}>
          <Ionicons name="bag-handle" size={20} color={theme.colors.primaryDark} />
          {totalCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{totalCount}</Text>
            </View>
          )}
        </View>
        <Pressable
          style={[styles.primaryCta, totalCount === 0 && styles.primaryCtaDisabled]}
          onPress={() => {
            if (totalCount === 0 && items[0]) {
              onAddItem(items[0]);
            }
            onOpenCheckout();
          }}
        >
          <Text style={styles.primaryCtaText}>
            {totalCount > 0
              ? `Lanjut Checkout · ${formatRp(totalRp)}`
              : `Pesan Menu Populer · ${items[0] ? formatRp(items[0].priceRp) : ''}`}
          </Text>
          <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  coverWrap: { width: '100%', height: 240, position: 'relative' },
  coverImg: { width: '100%', height: '100%' },
  floatingHeader: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rightBtns: { flexDirection: 'row', gap: 8 },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.sm,
  },
  sheet: {
    marginTop: -24,
    backgroundColor: theme.colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  name: { fontSize: 19, fontWeight: '800', color: theme.colors.ink },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  ratingStrong: { fontSize: 13, fontWeight: '800', color: theme.colors.ink },
  ratingMuted: { fontSize: 12.5, color: theme.colors.textMuted },
  tagline: { fontSize: 13, color: theme.colors.textSecondary, lineHeight: 19 },
  infoStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoText: { fontSize: 12, fontWeight: '700', color: theme.colors.text },
  infoDivider: { width: 1, height: 18, backgroundColor: theme.colors.border },
  trustRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  trustText: { fontSize: 11.5, fontWeight: '700', color: theme.colors.textSecondary },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: theme.colors.ink },
  menuStack: { gap: 10 },
  menuCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  menuImg: { width: 88, height: 88, borderRadius: 12 },
  menuInfo: { flex: 1, justifyContent: 'space-between' },
  menuName: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  menuDesc: { fontSize: 11.5, color: theme.colors.textMuted, lineHeight: 16 },
  menuBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  menuPrice: { fontSize: 14.5, fontWeight: '800', color: theme.colors.ink },
  menuOrig: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: theme.colors.primaryDark },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 9,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 8,
  },
  stepBtn: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  stepQty: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  reviewHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewAddr: { fontSize: 12, fontWeight: '700', color: theme.colors.primary },
  reviewBody: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  reviewScoreBox: { alignItems: 'center', width: 76 },
  bigRating: { fontSize: 28, fontWeight: '800', color: theme.colors.ink },
  starsRow: { flexDirection: 'row', gap: 2, marginTop: 2 },
  reviewCountSub: { fontSize: 11, color: theme.colors.textMuted, marginTop: 3 },
  barsCol: { flex: 1, gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 22, fontSize: 11.5, fontWeight: '700', color: theme.colors.textSecondary },
  barTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: theme.colors.ink,
  },
  barNum: { width: 26, textAlign: 'right', fontSize: 11, color: theme.colors.textMuted },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    ...theme.shadow.md,
  },
  cartIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' },
  primaryCta: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryCtaDisabled: { backgroundColor: theme.colors.primaryDark },
  primaryCtaText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
});
