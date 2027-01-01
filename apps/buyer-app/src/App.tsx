import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import {
  createPuroApiClient,
  type ApiAuthUserDto,
  type FulfillmentType,
  type PaymentMethod,
} from '@puro/shared';
import {
  SoftyPopBadge,
  SoftyPressable,
  SoftyPulseDot,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDER_HISTORY,
  MERCHANTS,
  MENU_ITEMS,
  PROMO_VOUCHERS,
  SAVED_ADDRESSES,
  type BuyerNotification,
  type MerchantStore,
  type MenuItem,
  type OrderHistoryEntry,
  type PromoVoucher,
  type SavedAddress,
} from './data/sandboxData';
import { HomeScreen } from './screens/HomeScreen';
import { MerchantDetailScreen, SearchStoresScreen } from './screens/MerchantDetailScreen';
import {
  CheckoutScreen,
  QrisPaymentScreen,
  TrackingScreen,
} from './screens/CheckoutAndTrackingScreens';
import {
  LocationPermissionScreen,
  LoginScreen,
  NotificationPermissionScreen,
  OnboardingScreen,
  RegisterScreen,
  WhatsappVerifyScreen,
} from './screens/AuthAndOnboardingScreens';
import {
  InAppChatScreen,
  OrdersHistoryScreen,
  PuroKirimScreen,
} from './screens/PuroKirimAndChatScreens';
import {
  AddAddressScreen,
  LegalAccountScreen,
  LiveChatCsScreen,
  NotificationsScreen,
  ProfileScreen,
  SupportScreen,
  VoucherScreen,
} from './screens/SecondaryScreens';
import { formatRp, theme } from './theme';

type Route =
  | 'HOME'
  | 'SEARCH'
  | 'MERCHANT'
  | 'CHECKOUT'
  | 'QRIS'
  | 'TRACKING'
  | 'ORDERS'
  | 'PURO_KIRIM'
  | 'DRIVER_CHAT'
  | 'SUPPORT'
  | 'LIVE_CHAT_CS'
  | 'PROFILE'
  | 'VOUCHER'
  | 'ADD_ADDRESS'
  | 'NOTIFICATIONS'
  | 'LEGAL'
  | 'ONBOARDING'
  | 'LOGIN'
  | 'REGISTER'
  | 'WA_VERIFY'
  | 'PERM_GPS'
  | 'PERM_NOTIF';

const DEFAULT_MERCHANT = MERCHANTS[0]!;
const DEFAULT_ITEM_0 = MENU_ITEMS[0]!;
const DEFAULT_ITEM_1 = MENU_ITEMS[1]!;

const BUYER_TOKEN_KEY = 'puro_buyer_jwt_token';

function BuyerAppShell() {
  const insets = useSafeAreaInsets();
  const tokenRef = useRef<string | null>(null);
  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://puro-api-purworejo.vercel.app';
  const api = useMemo(
    () =>
      createPuroApiClient({
        baseUrl: apiUrl,
        getToken: () => tokenRef.current,
      }),
    [apiUrl],
  );
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ApiAuthUserDto | null>(null);
  const [route, setRoute] = useState<Route>('LOGIN');
  const [returnRoute, setReturnRoute] = useState<Route>('HOME');
  const [searchInitCat, setSearchInitCat] = useState<string | undefined>(undefined);
  const [legalTab, setLegalTab] = useState<'PRIVACY' | 'TERMS' | 'DELETE'>('PRIVACY');

  useEffect(() => {
    void AsyncStorage.getItem(BUYER_TOKEN_KEY)
      .then(async (saved) => {
        if (!saved) return;
        tokenRef.current = saved;
        const me = await api.getMe();
        setCurrentUser(me);
        setWaVerified(me.phoneVerified);
        setRoute('HOME');
      })
      .catch(() => {
        tokenRef.current = null;
        void AsyncStorage.removeItem(BUYER_TOKEN_KEY);
      })
      .finally(() => setAuthReady(true));
  }, [api]);

  useEffect(() => {
    if (!currentUser) return;
    void api
      .getOrders()
      .then((liveOrders) => {
        if (liveOrders.length > 0) {
          setHistory(
            liveOrders.map((o) => ({
              id: o.id,
              code: o.code,
              dateLabel: new Date(o.createdAt).toLocaleDateString('id-ID'),
              merchantId: o.merchantId ?? DEFAULT_MERCHANT.id,
              merchantName: o.merchantName,
              driverName: o.driverName ?? 'Menunggu Driver',
              itemsSummary: o.itemsSummary,
              totalRp: o.breakdown.grandTotalRp,
              status: o.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
              rated: false,
              imageUrl: DEFAULT_MERCHANT.coverUrl,
            })),
          );
        }
      })
      .catch(() => {});

    if (apiUrl.includes('.vercel.app')) {
      const pollId = setInterval(() => {
        void api.getOrders().catch(() => {});
      }, 15_000);
      return () => clearInterval(pollId);
    }

    const socket = io(apiUrl, { transports: ['websocket', 'polling'] });
    socket.on('order:status:changed', () => {
      void api.getOrders().catch(() => {});
    });
    return () => {
      socket.disconnect();
    };
  }, [currentUser, api, apiUrl]);

  const handleBuyerLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(BUYER_TOKEN_KEY, session.accessToken);
      setCurrentUser(session.user);
      setWaVerified(session.user.phoneVerified);
      setRoute('HOME');
    } catch (err) {
      setAuthError((err as Error).message || 'Login gagal. Periksa email & kata sandi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleBuyerRegister = async (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.register({ ...payload, role: 'BUYER' });
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(BUYER_TOKEN_KEY, session.accessToken);
      setCurrentUser(session.user);
      setWaVerified(session.user.phoneVerified);
      setReturnRoute('HOME');
      setRoute('WA_VERIFY');
    } catch (err) {
      setAuthError((err as Error).message || 'Pendaftaran gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const [addresses, setAddresses] = useState<SavedAddress[]>(SAVED_ADDRESSES);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress>(SAVED_ADDRESSES[0]!);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [selectedMerchant, setSelectedMerchant] = useState<MerchantStore>(DEFAULT_MERCHANT);
  const [selectedVoucher, setSelectedVoucher] = useState<PromoVoucher | null>(
    PROMO_VOUCHERS[0] ?? null,
  );
  const [waVerified, setWaVerified] = useState(true);

  const [notifications, setNotifications] = useState<BuyerNotification[]>(INITIAL_NOTIFICATIONS);
  const [history, setHistory] = useState<OrderHistoryEntry[]>(INITIAL_ORDER_HISTORY);

  const [cart, setCart] = useState<Record<string, number>>({
    'item-1': 1,
    'item-2': 1,
  });

  const [pendingQris, setPendingQris] = useState<{
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
  } | null>(null);

  const [activeOrder, setActiveOrder] = useState<{
    code: string;
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    itemsSummary: string;
  }>({
    code: 'PURO-0048',
    fulfillment: 'DELIVERY',
    paymentMethod: 'MIDTRANS_QRIS',
    totalRp: 32000,
    merchantName: DEFAULT_MERCHANT.name,
    itemsSummary: `${DEFAULT_ITEM_0.name}, ${DEFAULT_ITEM_1.name}`,
  });

  const unreadNotif = notifications.filter((n) => n.unread).length;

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

  const finalizeOrder = (payload: {
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    items: Array<{ item: MenuItem; qty: number }>;
  }) => {
    const code = `PURO-${Math.floor(1050 + Math.random() * 8900)}`;
    setActiveOrder({
      code,
      fulfillment: payload.fulfillment,
      paymentMethod: payload.paymentMethod,
      totalRp: payload.totalRp,
      merchantName: payload.merchantName,
      itemsSummary: payload.items.map((x) => `${x.qty}× ${x.item.name}`).join(', '),
    });
    void api
      .createOrder(
        {
          serviceType: selectedMerchant.service,
          fulfillmentType: payload.fulfillment,
          paymentMethod: payload.paymentMethod,
          merchantId: selectedMerchant.id,
          items: payload.items.map((x) => ({ productId: x.item.id, quantity: x.qty })),
          dropoffAddress: selectedAddress.address,
        },
        `buyer-${code}`,
      )
      .then((res) => {
        setActiveOrder((prev) => ({ ...prev, code: res.code }));
      })
      .catch((err: Error) => {
        Alert.alert('Info Server Puro', `Order gagal dikirim ke server: ${err.message}`);
      });
    setCart({});
    setRoute('TRACKING');
  };

  if (!authReady) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ fontWeight: '700', color: theme.colors.textSecondary }}>
          Menghubungkan ke Puro Purworejo...
        </Text>
      </View>
    );
  }

  const showBottomTabs =
    route === 'HOME' || route === 'ORDERS' || route === 'SUPPORT' || route === 'PROFILE';

  const statusBarStyle = route === 'HOME' || route === 'PROFILE' ? 'light' : 'dark';

  return (
    <View style={styles.root}>
      <StatusBar style={statusBarStyle} />
      <SoftyScreenTransition routeKey={route}>

      {/* 1. BERANDA */}
      {route === 'HOME' && (
        <HomeScreen
          selectedAddress={selectedAddress}
          unreadNotifications={unreadNotif}
          cartCount={totalCartItems}
          onOpenAddressModal={() => setAddressModalOpen(true)}
          onOpenNotifications={() => {
            setReturnRoute('HOME');
            setRoute('NOTIFICATIONS');
          }}
          onOpenSearch={(cat) => {
            setSearchInitCat(cat);
            setRoute('SEARCH');
          }}
          onSelectMerchant={(m) => {
            setSelectedMerchant(m);
            setRoute('MERCHANT');
          }}
          onOpenPuroKirim={() => setRoute('PURO_KIRIM')}
        />
      )}

      {/* 14. PENCARIAN & DAFTAR TOKO */}
      {route === 'SEARCH' && (
        <SearchStoresScreen
          initialCategory={searchInitCat}
          onBack={() => setRoute('HOME')}
          onSelectMerchant={(m) => {
            setSelectedMerchant(m);
            setRoute('MERCHANT');
          }}
        />
      )}

      {/* 2. DETAIL TOKO & KATALOG MENU */}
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

      {/* 3. CHECKOUT PESANAN */}
      {route === 'CHECKOUT' && (
        <CheckoutScreen
          cart={cart}
          selectedAddress={selectedAddress}
          selectedVoucher={selectedVoucher}
          waVerified={waVerified}
          onAddItem={addItem}
          onRemoveItem={removeItem}
          onOpenAddressModal={() => setAddressModalOpen(true)}
          onOpenVoucherPicker={() => {
            setReturnRoute('CHECKOUT');
            setRoute('VOUCHER');
          }}
          onOpenWaVerify={() => {
            setReturnRoute('CHECKOUT');
            setRoute('WA_VERIFY');
          }}
          onBack={() => setRoute('MERCHANT')}
          onProceedQris={(payload) => {
            setPendingQris(payload);
            setRoute('QRIS');
          }}
          onPlaceOrderDirectly={finalizeOrder}
        />
      )}

      {/* 9. PEMBAYARAN MIDTRANS QRIS */}
      {route === 'QRIS' && pendingQris && (
        <QrisPaymentScreen
          amountRp={pendingQris.totalRp}
          merchantName={pendingQris.merchantName}
          onBack={() => setRoute('CHECKOUT')}
          onPaymentConfirmed={() => {
            const payload = pendingQris;
            setPendingQris(null);
            finalizeOrder(payload);
          }}
        />
      )}

      {/* 4. LIVE ORDER TRACKING */}
      {route === 'TRACKING' && (
        <TrackingScreen
          orderCode={activeOrder.code}
          merchantName={activeOrder.merchantName}
          fulfillment={activeOrder.fulfillment}
          totalRp={activeOrder.totalRp}
          onBack={() => setRoute('ORDERS')}
          onOpenChat={() => setRoute('DRIVER_CHAT')}
          onOrderCompleted={() => {
            setHistory((prev) => [
              {
                id: `hist-${Date.now()}`,
                code: activeOrder.code,
                dateLabel: 'Baru saja',
                merchantId: selectedMerchant.id,
                merchantName: activeOrder.merchantName,
                driverName: 'Budi Santoso',
                itemsSummary: activeOrder.itemsSummary,
                totalRp: activeOrder.totalRp,
                status: 'COMPLETED',
                rated: false,
                imageUrl: selectedMerchant.coverUrl,
              },
              ...prev,
            ]);
            setRoute('ORDERS');
          }}
        />
      )}

      {/* 11. RIWAYAT ORDER & MODAL RATING */}
      {route === 'ORDERS' && (
        <OrdersHistoryScreen
          activeOrder={activeOrder}
          history={history}
          onOpenTracking={() => setRoute('TRACKING')}
          onReorder={(merchantId) => {
            const found = MERCHANTS.find((m) => m.id === merchantId) ?? DEFAULT_MERCHANT;
            setSelectedMerchant(found);
            setRoute('MERCHANT');
          }}
          onSubmitRating={(orderId, mStars, dStars) => {
            setHistory((prev) =>
              prev.map((h) => (h.id === orderId ? { ...h, rated: true } : h)),
            );
            Alert.alert(
              'Ulasan Terkirim',
              `Terima kasih! Toko ★${mStars} · Driver ★${dStars} membantu UMKM & kurir Purworejo.`,
            );
          }}
        />
      )}

      {/* 8. PUROKIRIM · KURIR INSTAN */}
      {route === 'PURO_KIRIM' && (
        <PuroKirimScreen
          onBack={() => setRoute('HOME')}
          onCreateParcelOrder={(summary) => {
            setActiveOrder({
              code: `PKR-${Math.floor(1000 + Math.random() * 8900)}`,
              fulfillment: 'DELIVERY',
              paymentMethod: 'MIDTRANS_QRIS',
              totalRp: summary.totalRp,
              merchantName: `PuroKirim · ${summary.pkgType}`,
              itemsSummary: `${summary.pickup} → ${summary.dropoff}`,
            });
            setRoute('TRACKING');
          }}
        />
      )}

      {/* 10. IN-APP CHAT DRIVER */}
      {route === 'DRIVER_CHAT' && (
        <InAppChatScreen
          orderCode={activeOrder.code}
          onBack={() => setRoute('TRACKING')}
        />
      )}

      {/* 13. PUSAT BANTUAN & CS */}
      {route === 'SUPPORT' && (
        <SupportScreen onOpenLiveChatCs={() => setRoute('LIVE_CHAT_CS')} />
      )}

      {/* 18. LIVE CHAT CS IN-APP */}
      {route === 'LIVE_CHAT_CS' && (
        <LiveChatCsScreen onBack={() => setRoute('SUPPORT')} />
      )}

      {/* 12. PROFIL & ALAMAT */}
      {route === 'PROFILE' && (
        <ProfileScreen
          addresses={addresses}
          selectedAddressId={selectedAddress.id}
          waVerified={waVerified}
          onSelectAddress={(addr) => setSelectedAddress(addr)}
          onOpenAddAddress={() => {
            setReturnRoute('PROFILE');
            setRoute('ADD_ADDRESS');
          }}
          onOpenVoucher={() => {
            setReturnRoute('PROFILE');
            setRoute('VOUCHER');
          }}
          onOpenSupport={() => setRoute('SUPPORT')}
          onOpenLegal={(t) => {
            setLegalTab(t);
            setRoute('LEGAL');
          }}
          onOpenDeleteAccount={() => {
            setLegalTab('DELETE');
            setRoute('LEGAL');
          }}
          onOpenWaVerify={() => {
            setReturnRoute('PROFILE');
            setRoute('WA_VERIFY');
          }}
          onOpenOnboardingDemo={() => setRoute('ONBOARDING')}
          onLogout={() => setRoute('LOGIN')}
        />
      )}

      {/* 15. VOUCHER & PROMO SAYA */}
      {route === 'VOUCHER' && (
        <VoucherScreen
          selectedCode={selectedVoucher?.code}
          onBack={() => setRoute(returnRoute)}
          onApplyVoucher={(v) => {
            setSelectedVoucher(v);
            setRoute(returnRoute);
          }}
        />
      )}

      {/* 16. TAMBAH & ATUR ALAMAT */}
      {route === 'ADD_ADDRESS' && (
        <AddAddressScreen
          onBack={() => setRoute(returnRoute)}
          onSaveAddress={(addr) => {
            setAddresses((prev) => [addr, ...prev]);
            setSelectedAddress(addr);
            setRoute(returnRoute);
          }}
        />
      )}

      {/* 17. NOTIFIKASI & STATUS PEMBAYARAN */}
      {route === 'NOTIFICATIONS' && (
        <NotificationsScreen
          notifications={notifications}
          onBack={() => setRoute(returnRoute)}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
          onAction={(target) => {
            if (target === 'VOUCHER') {
              setReturnRoute('NOTIFICATIONS');
              setRoute('VOUCHER');
            } else {
              setRoute(target);
            }
          }}
        />
      )}

      {/* 19. PRIVASI, KETENTUAN & HAPUS AKUN */}
      {route === 'LEGAL' && (
        <LegalAccountScreen
          initialTab={legalTab}
          onBack={() => setRoute('PROFILE')}
          onAccountDeleted={() => setRoute('LOGIN')}
        />
      )}

      {/* 5, 6, 7, 20, 21, 22 — ONBOARDING, AUTH & PERMISSIONS */}
      {route === 'ONBOARDING' && (
        <OnboardingScreen
          onFinish={() => setRoute('LOGIN')}
          onSkip={() => setRoute('HOME')}
        />
      )}

      {route === 'LOGIN' && (
        <LoginScreen
          onLoginEmail={handleBuyerLogin}
          onGoRegister={() => {
            setAuthError(null);
            setRoute('REGISTER');
          }}
          loading={authLoading}
          error={authError}
        />
      )}

      {route === 'REGISTER' && (
        <RegisterScreen
          onBack={() => {
            setAuthError(null);
            setRoute('LOGIN');
          }}
          onRegister={handleBuyerRegister}
          loading={authLoading}
          error={authError}
          onOpenLegal={() => {
            setLegalTab('TERMS');
            setRoute('LEGAL');
          }}
        />
      )}

      {route === 'WA_VERIFY' && (
        <WhatsappVerifyScreen
          onBack={() => setRoute(returnRoute)}
          onVerified={() => {
            setWaVerified(true);
            setRoute(returnRoute);
          }}
        />
      )}

      {route === 'PERM_GPS' && (
        <LocationPermissionScreen
          onBack={() => setRoute('LOGIN')}
          onAllow={() => setRoute('PERM_NOTIF')}
          onManualAddress={() => {
            setReturnRoute('HOME');
            setRoute('ADD_ADDRESS');
          }}
        />
      )}

      {route === 'PERM_NOTIF' && (
        <NotificationPermissionScreen
          onBack={() => setRoute('PERM_GPS')}
          onDone={() => setRoute('HOME')}
        />
      )}
      </SoftyScreenTransition>

      {/* Floating Emerald Bottom Cart Pill Bar on Beranda (Tactile Spring Bounce) */}
      {route === 'HOME' && totalCartItems > 0 && (
        <SoftyPopBadge
          triggerKey={totalCartItems}
          style={[
            styles.floatingCartWrap,
            { bottom: Math.max(insets.bottom, 10) + 68 },
          ]}
        >
          <SoftyPressable style={styles.floatingCart} onPress={() => setRoute('CHECKOUT')}>
            <View style={styles.floatingCartLeft}>
              <View style={styles.cartQtyBadge}>
                <Text style={styles.cartQtyText}>{totalCartItems}</Text>
              </View>
              <Text style={styles.floatingCartLabel}>
                {totalCartItems} item · {formatRp(totalCartRp)}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <SoftyPulseDot color="#F6C945" size={8} />
              <Text style={styles.floatingCartCta}>Lihat Keranjang →</Text>
            </View>
          </SoftyPressable>
        </SoftyPopBadge>
      )}

      {/* 4-Tab Bottom Navigation Bar — Stitch Beranda/Pesanan/Bantuan/Profil */}
      {showBottomTabs && (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {(
            [
              ['HOME', 'Beranda', 'home', 'home-outline'],
              ['ORDERS', 'Pesanan', 'receipt', 'receipt-outline'],
              ['SUPPORT', 'Bantuan', 'headset', 'headset-outline'],
              ['PROFILE', 'Profil', 'person', 'person-outline'],
            ] as const
          ).map(([key, label, activeIcon, idleIcon]) => {
            const active = route === key;
            return (
              <SoftyPressable
                key={key}
                style={styles.tabItem}
                scaleTo={0.92}
                onPress={() => setRoute(key)}
              >
                <Ionicons
                  name={active ? activeIcon : idleIcon}
                  size={21}
                  color={active ? theme.colors.primaryDark : theme.colors.textMuted}
                />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {label}
                </Text>
              </SoftyPressable>
            );
          })}
        </View>
      )}

      {/* Address Selector Bottom Sheet Modal */}
      <Modal
        visible={addressModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddressModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Pilih Alamat Antar (Purworejo)</Text>
              <Pressable onPress={() => setAddressModalOpen(false)}>
                <Ionicons name="close" size={22} color={theme.colors.textMuted} />
              </Pressable>
            </View>

            {addresses.map((addr) => {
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
                    color={active ? theme.colors.primaryDark : theme.colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addrOptTitle}>
                      {addr.label} · {addr.district}
                    </Text>
                    <Text style={styles.addrOptSub}>{addr.address}</Text>
                  </View>
                  {active && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={theme.colors.primaryDark}
                    />
                  )}
                </Pressable>
              );
            })}

            <Pressable
              style={styles.addAddrBtn}
              onPress={() => {
                setAddressModalOpen(false);
                setReturnRoute(route);
                setRoute('ADD_ADDRESS');
              }}
            >
              <Ionicons name="add-circle-outline" size={18} color={theme.colors.primaryDark} />
              <Text style={styles.addAddrBtnText}>Tambah Alamat Baru di Peta</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <BuyerAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  floatingCartWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
  },
  floatingCart: {
    backgroundColor: theme.colors.primaryDark,
    borderRadius: theme.radius.full,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.lg,
  },
  floatingCartLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cartQtyBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartQtyText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  floatingCartLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  floatingCartCta: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.accent,
  },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 9,
    ...theme.shadow.md,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  tabLabelActive: {
    color: theme.colors.primaryDark,
    fontWeight: '800',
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
    gap: 12,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '900',
    color: theme.colors.ink,
  },
  addrOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
  },
  addrOptionActive: {
    borderColor: theme.colors.primary,
    backgroundColor: '#F4FBF7',
  },
  addrOptTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  addrOptSub: {
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  addAddrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySoft,
    marginTop: 4,
  },
  addAddrBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.primaryDark,
  },
});
