import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { FulfillmentType, PaymentMethod } from '@puro/shared';
import {
  MERCHANTS,
  MENU_ITEMS,
  SAVED_ADDRESSES,
  type MerchantStore,
  type MenuItem,
  type SavedAddress,
} from './data/sandboxData';
import { HomeScreen } from './screens/HomeScreen';
import { MerchantDetailScreen } from './screens/MerchantDetailScreen';
import { CheckoutScreen, TrackingScreen } from './screens/CheckoutAndTrackingScreens';
import { PuroKirimScreen, ProfileScreen, SupportScreen } from './screens/SecondaryScreens';
import { formatRp, theme } from './theme';

type Route =
  | 'HOME'
  | 'MERCHANT'
  | 'CHECKOUT'
  | 'TRACKING'
  | 'PURO_KIRIM'
  | 'SUPPORT'
  | 'PROFILE';

const DEFAULT_MERCHANT = MERCHANTS[0]!;
const DEFAULT_ADDRESS = SAVED_ADDRESSES[0]!;
const DEFAULT_ITEM_0 = MENU_ITEMS[0]!;
const DEFAULT_ITEM_1 = MENU_ITEMS[1]!;

function BuyerAppShell() {
  const insets = useSafeAreaInsets();
  const [route, setRoute] = useState<Route>('HOME');
  const [selectedMerchant, setSelectedMerchant] = useState<MerchantStore>(DEFAULT_MERCHANT);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress>(DEFAULT_ADDRESS);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [unreadNotif, setUnreadNotif] = useState(2);
  const [waVerified, setWaVerified] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({
    'item-1': 1,
    'item-2': 1,
  });

  const [activeOrder, setActiveOrder] = useState<{
    code: string;
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
  }>({
    code: 'PURO-0048',
    fulfillment: 'DELIVERY',
    paymentMethod: 'MIDTRANS_QRIS',
    totalRp: 34000,
    merchantName: DEFAULT_MERCHANT.name,
    items: [
      { item: DEFAULT_ITEM_0, qty: 1 },
      { item: DEFAULT_ITEM_1, qty: 1 },
    ],
  });

  const addItem = (item: MenuItem) => {
    setCart((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
  };

  const removeItem = (itemId: string) => {
    setCart((prev) => {
      const next = (prev[itemId] ?? 0) - 1;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const totalCartItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalCartRp = MENU_ITEMS.reduce(
    (sum, i) => sum + (cart[i.id] ?? 0) * i.priceRp,
    0,
  );

  const showBottomTabs =
    route === 'HOME' || route === 'TRACKING' || route === 'SUPPORT' || route === 'PROFILE';

  return (
    <View style={styles.root}>
      <StatusBar style={route === 'HOME' || route === 'PROFILE' ? 'light' : 'dark'} />

      {route === 'HOME' && (
        <HomeScreen
          selectedAddress={selectedAddress}
          onOpenAddressModal={() => setAddressModalOpen(true)}
          onOpenNotifications={() => {
            setUnreadNotif(0);
            setNotifModalOpen(true);
          }}
          unreadNotifications={unreadNotif}
          cart={cart}
          onAddItem={addItem}
          onRemoveItem={removeItem}
          onSelectMerchant={(m) => {
            setSelectedMerchant(m);
            setRoute('MERCHANT');
          }}
          onOpenPuroKirim={() => setRoute('PURO_KIRIM')}
          onOpenCart={() => setRoute('CHECKOUT')}
        />
      )}

      {route === 'MERCHANT' && (
        <MerchantDetailScreen
          merchant={selectedMerchant}
          cart={cart}
          onAddItem={addItem}
          onRemoveItem={removeItem}
          onBack={() => setRoute('HOME')}
          onOpenCheckout={() => setRoute('CHECKOUT')}
        />
      )}

      {route === 'CHECKOUT' && (
        <CheckoutScreen
          cart={cart}
          selectedAddress={selectedAddress}
          waVerified={waVerified}
          onVerifyWa={() => setWaVerified(true)}
          onAddItem={addItem}
          onRemoveItem={removeItem}
          onOpenAddressModal={() => setAddressModalOpen(true)}
          onBack={() => setRoute('HOME')}
          onPlaceOrder={(payload) => {
            setActiveOrder({
              code: `PURO-${Math.floor(1000 + Math.random() * 9000)}`,
              ...payload,
            });
            setCart({});
            setRoute('TRACKING');
          }}
        />
      )}

      {route === 'TRACKING' && (
        <TrackingScreen
          order={activeOrder}
          onOpenSupport={() => setRoute('SUPPORT')}
          onGoHome={() => setRoute('HOME')}
        />
      )}

      {route === 'PURO_KIRIM' && (
        <PuroKirimScreen
          onBack={() => setRoute('HOME')}
          onCreateParcelOrder={(summary) => {
            setActiveOrder({
              code: `KIRIM-${Math.floor(1000 + Math.random() * 9000)}`,
              fulfillment: 'DELIVERY',
              paymentMethod: 'MIDTRANS_QRIS',
              totalRp: summary.totalRp,
              merchantName: `PuroKirim (${summary.pkgType})`,
              items: [
                {
                  item: {
                    ...DEFAULT_ITEM_0,
                    id: 'parcel-1',
                    name: `Paket ${summary.pkgType}`,
                    unitLabel: summary.dropoff,
                    priceRp: summary.totalRp,
                  },
                  qty: 1,
                },
              ],
            });
            setRoute('TRACKING');
          }}
        />
      )}

      {route === 'SUPPORT' && <SupportScreen />}

      {route === 'PROFILE' && (
        <ProfileScreen
          selectedAddress={selectedAddress}
          waVerified={waVerified}
          onToggleWa={() => setWaVerified((v) => !v)}
          onOpenAddressModal={() => setAddressModalOpen(true)}
        />
      )}

      {/* Floating Sticky Cart Bar on Home (Modeled directly on Reference 3) */}
      {route === 'HOME' && totalCartItems > 0 && (
        <Pressable
          style={[styles.floatingCart, { bottom: Math.max(insets.bottom, 10) + 68 }]}
          onPress={() => setRoute('CHECKOUT')}
        >
          <View style={styles.floatingCartLeft}>
            <View style={styles.floatingCartIcon}>
              <Ionicons name="bag-handle" size={18} color={theme.colors.primaryDark} />
            </View>
            <View>
              <Text style={styles.floatingCartTitle}>
                {totalCartItems} item · {formatRp(totalCartRp)}
              </Text>
              <Text style={styles.floatingCartSub}>Harga warung asli Purworejo</Text>
            </View>
          </View>
          <View style={styles.floatingCartCta}>
            <Text style={styles.floatingCartCtaText}>Keranjang</Text>
            <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />
          </View>
        </Pressable>
      )}

      {/* Clean Modern Bottom Navigation Bar (Modeled on Reference 2) */}
      {showBottomTabs && (
        <View
          style={[
            styles.tabBar,
            { paddingBottom: Math.max(insets.bottom, 10) },
          ]}
        >
          {(
            [
              { key: 'HOME' as Route, label: 'Beranda', icon: 'home' as const, iconOff: 'home-outline' as const },
              { key: 'TRACKING' as Route, label: 'Pesanan', icon: 'bicycle' as const, iconOff: 'bicycle-outline' as const },
              { key: 'CHECKOUT' as Route, label: 'Keranjang', icon: 'bag-handle' as const, iconOff: 'bag-handle-outline' as const, center: true },
              { key: 'SUPPORT' as Route, label: 'Bantuan', icon: 'chatbubbles' as const, iconOff: 'chatbubbles-outline' as const },
              { key: 'PROFILE' as Route, label: 'Profil', icon: 'person' as const, iconOff: 'person-outline' as const },
            ]
          ).map((t) => {
            const active = route === t.key;
            if (t.center) {
              return (
                <Pressable
                  key={t.key}
                  style={styles.centerFabWrap}
                  onPress={() => setRoute('CHECKOUT')}
                >
                  <View style={styles.centerFab}>
                    <Ionicons name="bag-handle" size={21} color="#FFFFFF" />
                    {totalCartItems > 0 && (
                      <View style={styles.fabBadge}>
                        <Text style={styles.fabBadgeText}>{totalCartItems}</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            }
            return (
              <Pressable
                key={t.key}
                style={styles.tabItem}
                onPress={() => setRoute(t.key)}
              >
                <Ionicons
                  name={active ? t.icon : t.iconOff}
                  size={21}
                  color={active ? theme.colors.primary : theme.colors.textMuted}
                />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Address Picker Modal */}
      <Modal visible={addressModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Pilih Alamat Pengantaran</Text>
              <Pressable onPress={() => setAddressModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.ink} />
              </Pressable>
            </View>
            {SAVED_ADDRESSES.map((addr) => {
              const active = addr.id === selectedAddress.id;
              return (
                <Pressable
                  key={addr.id}
                  style={[styles.addrOption, active && styles.addrOptionActive]}
                  onPress={() => {
                    setSelectedAddress(addr);
                    setAddressModalOpen(false);
                  }}
                >
                  <Ionicons
                    name="location"
                    size={18}
                    color={active ? theme.colors.primary : theme.colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addrLabel}>
                      {addr.label} · {addr.district}
                    </Text>
                    <Text style={styles.addrText}>{addr.address}</Text>
                  </View>
                  {active && (
                    <Ionicons name="checkmark-circle" size={19} color={theme.colors.primary} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={notifModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Notifikasi Puro</Text>
              <Pressable onPress={() => setNotifModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.ink} />
              </Pressable>
            </View>
            <View style={styles.notifCard}>
              <Text style={styles.addrLabel}>Voucher PUROHEMAT aktif!</Text>
              <Text style={styles.addrText}>
                Hemat ongkir Rp4.000 untuk pesanan di Purworejo Kota, Banyuurip, Bayan, dan Kutoarjo.
              </Text>
            </View>
            <View style={styles.notifCard}>
              <Text style={styles.addrLabel}>Pesanan #PURO-0048 sedang diantar</Text>
              <Text style={styles.addrText}>
                Driver Budi Santoso sedang menuju Jl. Ahmad Yani No. 14.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function BuyerApp() {
  return (
    <SafeAreaProvider>
      <BuyerAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  floatingCart: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: theme.colors.primary,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.lg,
  },
  floatingCartLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  floatingCartIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCartTitle: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  floatingCartSub: { color: '#D1FADF', fontSize: 11 },
  floatingCartCta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  floatingCartCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingHorizontal: 6,
    ...theme.shadow.md,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: { fontSize: 10.5, fontWeight: '600', color: theme.colors.textMuted },
  tabLabelActive: { color: theme.colors.primary, fontWeight: '800' },
  centerFabWrap: { flex: 1, alignItems: 'center', marginTop: -22 },
  centerFab: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    position: 'relative',
    ...theme.shadow.lg,
  },
  fabBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: theme.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  fabBadgeText: { fontSize: 10, fontWeight: '900', color: theme.colors.ink },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16,24,40,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: theme.colors.ink },
  addrOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  addrOptionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  addrLabel: { fontSize: 13.5, fontWeight: '800', color: theme.colors.ink },
  addrText: { fontSize: 12, color: theme.colors.textMuted, marginTop: 2 },
  notifCard: {
    backgroundColor: theme.colors.bg,
    borderRadius: 12,
    padding: 12,
  },
});
