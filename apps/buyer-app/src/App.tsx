import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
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
  type ApiMerchantDto,
  type ApiProductDto,
  type ApiVoiceTokenDto,
  type FulfillmentType,
  type LatLng,
  type OrderStatus,
  type PaymentMethod,
} from '@puro/shared';
import {
  SoftyPopBadge,
  SoftyPressable,
  SoftyPulseDot,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import { VoiceCallModal } from './components/VoiceCallModal';
import {
  DEFAULT_MENU_IMAGE_URL,
  DEFAULT_MERCHANT_AVATAR_URL,
  DEFAULT_MERCHANT_COVER_URL,
  INITIAL_NOTIFICATIONS,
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
import { signInWithGoogleOAuth } from './utils/googleSignIn';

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

const BUYER_TOKEN_KEY = 'puro_buyer_jwt_token';
const BUYER_ONBOARDING_KEY = 'puro_buyer_onboarding_done';
const BUYER_PERMS_KEY = 'puro_buyer_perms_done';

function mapApiMerchantToStore(m: ApiMerchantDto): MerchantStore {
  const cat: MerchantStore['category'] =
    m.category === 'Sembako' || m.service === 'PURO_MART'
      ? 'Sembako'
      : m.category === 'Oleh-Oleh'
        ? 'Oleh-Oleh'
        : m.category === 'Minuman'
          ? 'Minuman'
          : 'Kuliner';
  return {
    id: m.id,
    name: m.name,
    tagline: m.tagline || 'Mitra UMKM Lokal Purworejo',
    service: m.service,
    category: cat,
    address: m.address,
    district: m.district,
    lat: m.lat,
    lng: m.lng,
    distanceKm: 1.5,
    etaMins: 15,
    etaRange: '15–20 mnt',
    deliveryFeePreviewRp: 4000,
    rating: m.rating || 5.0,
    reviewCount: m.reviewCount || 0,
    ratingBreakdown: { star5: m.reviewCount || 0, star4: 0, star3: 0 },
    selfPickup: m.selfPickup,
    openHours: m.openHours || '08:00 - 21:00',
    coverUrl: DEFAULT_MERCHANT_COVER_URL,
    avatarUrl: DEFAULT_MERCHANT_AVATAR_URL,
    tintBg: cat === 'Sembako' ? '#F3ECFC' : '#E8F6EE',
    promoLabel: 'Harga Warung Asli',
  };
}

function mapApiProductToMenuItem(p: ApiProductDto): MenuItem {
  return {
    id: p.id,
    merchantId: p.merchantId,
    name: p.name,
    description: p.description || 'Produk UMKM lokal Kabupaten Purworejo',
    priceRp: p.priceRp,
    unitLabel: '1 porsi',
    etaMins: 12,
    category: p.category || 'Menu Utama',
    imageUrl: p.imageUrl || DEFAULT_MENU_IMAGE_URL,
    tintBg: '#E8F6EE',
    halal: true,
  };
}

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
    void Promise.all([
      AsyncStorage.getItem(BUYER_TOKEN_KEY),
      AsyncStorage.getItem(BUYER_ONBOARDING_KEY),
      AsyncStorage.getItem(BUYER_PERMS_KEY),
    ])
      .then(async ([savedToken, onboardingDone, permsDone]) => {
        if (!savedToken) {
          setRoute(onboardingDone === '1' ? 'LOGIN' : 'ONBOARDING');
          return;
        }
        tokenRef.current = savedToken;
        const me = await api.getMe();
        setCurrentUser(me);
        setWaVerified(me.phoneVerified);
        setRoute(permsDone === '1' ? 'HOME' : 'PERM_GPS');
      })
      .catch(() => {
        tokenRef.current = null;
        void AsyncStorage.removeItem(BUYER_TOKEN_KEY);
        setRoute('ONBOARDING');
      })
      .finally(() => setAuthReady(true));
  }, [api]);

  const refreshOrders = useCallback(async () => {
    try {
      const liveOrders = await api.getOrders();
      setHistory(
        liveOrders.map((o) => ({
          id: o.id,
          code: o.code,
          dateLabel: new Date(o.createdAt).toLocaleDateString('id-ID'),
          merchantId: o.merchantId ?? '',
          merchantName: o.merchantName,
          driverName: o.driverName ?? 'Menunggu Driver',
          itemsSummary: o.itemsSummary,
          totalRp: o.breakdown.grandTotalRp,
          status: o.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
          rated: false,
          imageUrl: DEFAULT_MERCHANT_COVER_URL,
        })),
      );
      const ongoing = liveOrders.find(
        (o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED',
      );
      if (ongoing) {
        setActiveOrder({
          id: ongoing.id,
          code: ongoing.code,
          status: ongoing.status,
          fulfillment: ongoing.fulfillmentType,
          paymentMethod: ongoing.paymentMethod,
          totalRp: ongoing.breakdown.grandTotalRp,
          merchantName: ongoing.merchantName,
          driverName: ongoing.driverName,
          pickupPin: ongoing.pickupPin,
          merchantCoord:
            ongoing.pickupLat != null && ongoing.pickupLng != null
              ? { lat: ongoing.pickupLat, lng: ongoing.pickupLng }
              : undefined,
          buyerCoord:
            ongoing.dropoffLat != null && ongoing.dropoffLng != null
              ? { lat: ongoing.dropoffLat, lng: ongoing.dropoffLng }
              : undefined,
          itemsSummary: ongoing.itemsSummary,
        });
      } else {
        setActiveOrder(null);
      }
    } catch {
      // Transient error
    }
  }, [api]);

  useEffect(() => {
    if (!currentUser) return;
    void refreshOrders();

    if (apiUrl.includes('.vercel.app')) {
      const pollId = setInterval(() => {
        void refreshOrders();
      }, 15_000);
      return () => clearInterval(pollId);
    }

    const socket = io(apiUrl, {
      transports: ['websocket', 'polling'],
      auth: { token: tokenRef.current ?? '' },
    });
    socket.on('order:status:changed', () => {
      void refreshOrders();
    });
    return () => {
      socket.disconnect();
    };
  }, [currentUser, apiUrl, refreshOrders]);

  const handleCheckGeofence = useCallback(
    (lat: number, lng: number) => api.checkGeofence(lat, lng),
    [api],
  );

  const handleGetRoute = useCallback(
    (pickup: { lat: number; lng: number }, dropoff: { lat: number; lng: number }) =>
      api.getRoutePolyline(pickup, dropoff),
    [api],
  );

  const clearBuyerSession = useCallback(async () => {
    tokenRef.current = null;
    await AsyncStorage.removeItem(BUYER_TOKEN_KEY).catch(() => {});
    setCurrentUser(null);
    setCart({});
    setHistory([]);
    setActiveOrder(null);
    setPendingQris(null);
    setAuthError(null);
    setRoute('LOGIN');
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route === 'HOME' || route === 'LOGIN' || route === 'ONBOARDING') {
        return false;
      }
      if (route === 'ORDERS' || route === 'SUPPORT' || route === 'PROFILE') {
        setRoute('HOME');
        return true;
      }
      if (route === 'REGISTER') {
        setRoute('LOGIN');
        return true;
      }
      setRoute(returnRoute === route ? 'HOME' : returnRoute);
      return true;
    });
    return () => sub.remove();
  }, [route, returnRoute]);

  const routeAfterAuth = useCallback(async () => {
    const permsDone = await AsyncStorage.getItem(BUYER_PERMS_KEY);
    setRoute(permsDone === '1' ? 'HOME' : 'PERM_GPS');
  }, []);

  const handleBuyerGoogleAuth = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cfg = await api.getGoogleAuthConfig();
      const clientId = cfg.clientId ?? process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? null;
      if (!clientId) {
        Alert.alert(
          'Google Sign-In Belum Aktif',
          'Client ID Google belum dikonfigurasi di server. Gunakan login email di bawah.',
        );
        return;
      }
      const idToken = await signInWithGoogleOAuth({
        clientId,
        callbackUrl: cfg.callbackUrl,
      });
      if (!idToken) return;
      const session = await api.loginGoogle({ idToken, role: 'BUYER' });
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(BUYER_TOKEN_KEY, session.accessToken);
      await AsyncStorage.setItem(BUYER_ONBOARDING_KEY, '1');
      setCurrentUser(session.user);
      setWaVerified(session.user.phoneVerified);
      await routeAfterAuth();
    } catch (err) {
      setAuthError((err as Error).message || 'Login Google gagal. Silakan coba lagi.');
    } finally {
      setAuthLoading(false);
    }
  }, [api, routeAfterAuth]);

  const handleBuyerLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(BUYER_TOKEN_KEY, session.accessToken);
      await AsyncStorage.setItem(BUYER_ONBOARDING_KEY, '1');
      setCurrentUser(session.user);
      setWaVerified(session.user.phoneVerified);
      await routeAfterAuth();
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
      const session = await api.register({
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
        ...(payload.phone ? { phone: payload.phone } : {}),
        role: 'BUYER',
      });
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(BUYER_TOKEN_KEY, session.accessToken);
      await AsyncStorage.setItem(BUYER_ONBOARDING_KEY, '1');
      setCurrentUser(session.user);
      setWaVerified(session.user.phoneVerified);
      await routeAfterAuth();
    } catch (err) {
      setAuthError((err as Error).message || 'Pendaftaran gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const [addresses, setAddresses] = useState<SavedAddress[]>(SAVED_ADDRESSES);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress>(SAVED_ADDRESSES[0]!);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [merchants, setMerchants] = useState<MerchantStore[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedMerchant, setSelectedMerchant] = useState<MerchantStore | null>(null);
  const [selectedVoucher, setSelectedVoucher] = useState<PromoVoucher | null>(
    PROMO_VOUCHERS[0] ?? null,
  );
  const [waVerified, setWaVerified] = useState(true);

  const [notifications, setNotifications] = useState<BuyerNotification[]>(INITIAL_NOTIFICATIONS);
  const [history, setHistory] = useState<OrderHistoryEntry[]>([]);

  const [voiceVisible, setVoiceVisible] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSession, setVoiceSession] = useState<ApiVoiceTokenDto | null>(null);

  const startOrderVoiceCall = useCallback(
    async (orderId?: string) => {
      if (!orderId) {
        Alert.alert('Panggilan Belum Tersedia', 'Order belum tersinkron dengan server.');
        return;
      }
      setVoiceVisible(true);
      setVoiceLoading(true);
      setVoiceError(null);
      setVoiceSession(null);
      try {
        const token = await api.getOrderVoiceToken(orderId, { notifyPeer: true });
        setVoiceSession(token);
      } catch (err) {
        setVoiceError((err as Error).message || 'Gagal memulai panggilan suara in-app.');
      } finally {
        setVoiceLoading(false);
      }
    },
    [api],
  );

  const [cart, setCart] = useState<Record<string, number>>({});

  const [pendingQris, setPendingQris] = useState<{
    orderId: string;
    orderCode: string;
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    itemsSummary: string;
    midtransRedirectUrl?: string | null;
  } | null>(null);

  const [activeOrder, setActiveOrder] = useState<{
    id?: string;
    code: string;
    status: OrderStatus;
    fulfillment: FulfillmentType;
    paymentMethod: PaymentMethod;
    totalRp: number;
    merchantName: string;
    driverName?: string;
    pickupPin?: string | null;
    merchantCoord?: LatLng;
    buyerCoord?: LatLng;
    itemsSummary: string;
  } | null>(null);

  const loadLiveCatalog = useCallback(async () => {
    try {
      const home = await api.getHome();
      const mapped = home.merchants.map((m) => mapApiMerchantToStore(m));
      setMerchants(mapped);
      if (mapped.length > 0) {
        setSelectedMerchant((cur) => (cur ? mapped.find((m) => m.id === cur.id) ?? mapped[0]! : mapped[0]!));
        const detail = await api.getMerchantDetail(mapped[0]!.id);
        setMenuItems(detail.products.map((p) => mapApiProductToMenuItem(p)));
      } else {
        setSelectedMerchant(null);
        setMenuItems([]);
      }
    } catch {
      // Keep current state if offline
    }
  }, [api]);

  const loadMerchantProducts = useCallback(
    async (merchant: MerchantStore) => {
      setSelectedMerchant(merchant);
      try {
        const detail = await api.getMerchantDetail(merchant.id);
        const mapped = detail.products.map((p) => mapApiProductToMenuItem(p));
        setMenuItems((prev) => [
          ...prev.filter((i) => i.merchantId !== merchant.id),
          ...mapped,
        ]);
      } catch {
        // Keep cached products
      }
    },
    [api],
  );

  useEffect(() => {
    if (!currentUser) return;
    void loadLiveCatalog();
  }, [currentUser, loadLiveCatalog]);

  const unreadNotif = notifications.filter((n) => n.unread).length;

  const addItem = (item: MenuItem) => {
    setCart((prev) => {
      const existingIds = Object.keys(prev).filter((k) => (prev[k] ?? 0) > 0);
      if (existingIds.length > 0) {
        const existingItem = menuItems.find((m) => m.id === existingIds[0]);
        if (existingItem && existingItem.merchantId !== item.merchantId) {
          // Single-merchant cart enforcement: start fresh cart for new store
          return { [item.id]: 1 };
        }
      }
      return { ...prev, [item.id]: (prev[item.id] ?? 0) + 1 };
    });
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
  const totalCartRp = menuItems.reduce(
    (sum, i) => sum + (cart[i.id] ?? 0) * i.priceRp,
    0,
  );

  const createRealOrderAndRoute = async (
    payload: {
      fulfillment: FulfillmentType;
      paymentMethod: PaymentMethod;
      totalRp: number;
      merchantId: string;
      merchantName: string;
      items: Array<{ item: MenuItem; qty: number }>;
      note?: string;
    },
    openQrisSandbox: boolean,
  ) => {
    const merchant = merchants.find((m) => m.id === payload.merchantId) ?? selectedMerchant;
    if (!merchant) {
      Alert.alert('Toko Tidak Ditemukan', 'Pilih warung UMKM yang aktif terlebih dahulu.');
      return;
    }
    const pickupCoord: LatLng = {
      lat: merchant.lat ?? -7.7139,
      lng: merchant.lng ?? 110.0085,
    };
    const dropoffCoord: LatLng = {
      lat: selectedAddress.lat ?? -7.7165,
      lng: selectedAddress.lng ?? 110.0068,
    };
    const itemsSummary = payload.items.map((x) => `${x.qty}× ${x.item.name}`).join(', ');
    try {
      const created = await api.createOrder(
        {
          serviceType: merchant.service,
          fulfillmentType: payload.fulfillment,
          paymentMethod: payload.paymentMethod,
          merchantId: merchant.id,
          items: payload.items.map((x) => ({
            productId: x.item.id,
            quantity: x.qty,
            notes: payload.note,
          })),
          pickupAddress: merchant.address,
          dropoffAddress: selectedAddress.address,
          pickup: pickupCoord,
          dropoff: payload.fulfillment === 'DELIVERY' ? dropoffCoord : undefined,
        },
        `buyer-${Date.now()}`,
      );
      setCart({});
      setActiveOrder({
        id: created.id,
        code: created.code,
        status: created.status,
        fulfillment: created.fulfillmentType,
        paymentMethod: created.paymentMethod,
        totalRp: created.breakdown.grandTotalRp,
        merchantName: created.merchantName,
        driverName: created.driverName,
        pickupPin: created.pickupPin,
        merchantCoord: pickupCoord,
        buyerCoord: dropoffCoord,
        itemsSummary: created.itemsSummary || itemsSummary,
      });
      void refreshOrders();
      if (openQrisSandbox) {
        setPendingQris({
          orderId: created.id,
          orderCode: created.code,
          fulfillment: created.fulfillmentType,
          paymentMethod: created.paymentMethod,
          totalRp: created.breakdown.grandTotalRp,
          merchantName: created.merchantName,
          itemsSummary: created.itemsSummary || itemsSummary,
          midtransRedirectUrl: created.midtransRedirectUrl ?? null,
        });
        setRoute('QRIS');
      } else {
        setRoute('TRACKING');
      }
    } catch (err) {
      Alert.alert('Gagal Membuat Pesanan', (err as Error).message || 'Periksa alamat atau stok menu.');
    }
  };

  const fetchActiveOrderChat = useCallback(async () => {
    if (!activeOrder?.id) return [];
    const msgs = await api.getOrderChat(activeOrder.id);
    return msgs.map((m) => ({
      id: m.id,
      sender: (m.senderRole === 'BUYER' ? 'USER' : 'AGENT') as 'USER' | 'AGENT',
      text: m.body,
      imageUrl: m.imageUrl ?? undefined,
      time: new Date(m.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      read: true,
    }));
  }, [api, activeOrder?.id]);

  const sendActiveOrderChat = useCallback(
    async (text: string, imageUrl?: string) => {
      if (!activeOrder?.id) return;
      await api.sendOrderChat(activeOrder.id, { body: text, imageUrl, senderRole: 'BUYER' });
    },
    [api, activeOrder?.id],
  );

  const uploadBuyerChatPhoto = useCallback(
    async (
      scope: 'ORDER_CHAT' | 'SUPPORT_CHAT',
      photo: { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64Data: string },
    ) => {
      const uploaded = await api.uploadChatPhoto({ scope, ...photo });
      return uploaded.url;
    },
    [api],
  );

  const fetchBuyerCsMessages = useCallback(async () => {
    const tickets = await api.getSupportTickets();
    const latest = tickets[0];
    if (!latest) return null;
    return {
      ticketCode: latest.code,
      messages: latest.messages.map((m) => ({
        id: m.id,
        sender: (m.from === 'USER' ? 'USER' : 'AGENT') as 'USER' | 'AGENT',
        text: m.text,
        imageUrl: m.imageUrl ?? undefined,
        time: m.time,
      })),
    };
  }, [api]);

  const sendBuyerCsMessage = useCallback(
    async (text: string, imageUrl?: string) => {
      const tickets = await api.getSupportTickets();
      const latest = tickets[0];
      if (latest) {
        await api.sendSupportMessage(latest.id, text, 'USER', imageUrl);
      } else {
        const cleanDesc =
          text.trim().length >= 10
            ? text.trim()
            : `${text.trim() || 'Lampiran foto bukti'} (via Live Chat CS)`;
        await api.createSupportTicket({
          orderId: activeOrder?.id,
          category: 'ORDER_ISSUE',
          priority: 'NORMAL',
          subject: 'Bantuan Live Chat Pembeli',
          description: cleanDesc,
          imageUrl,
          evidencePhotoUrls: imageUrl ? [imageUrl] : [],
        });
      }
    },
    [api, activeOrder?.id],
  );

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
    Boolean(currentUser) &&
    (route === 'HOME' || route === 'ORDERS' || route === 'SUPPORT' || route === 'PROFILE');

  const statusBarStyle = route === 'HOME' || route === 'PROFILE' ? 'light' : 'dark';

  return (
    <View style={styles.root}>
      <StatusBar style={statusBarStyle} />
      <SoftyScreenTransition routeKey={route}>

      {/* 1. BERANDA */}
      {route === 'HOME' && (
        <HomeScreen
          merchants={merchants}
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
            void loadMerchantProducts(m);
            setRoute('MERCHANT');
          }}
          onOpenPuroKirim={() => setRoute('PURO_KIRIM')}
          onOpenVoucher={() => {
            setReturnRoute('HOME');
            setRoute('VOUCHER');
          }}
        />
      )}

      {/* 14. PENCARIAN & DAFTAR TOKO */}
      {route === 'SEARCH' && (
        <SearchStoresScreen
          merchants={merchants}
          menuItems={menuItems}
          initialCategory={searchInitCat}
          onBack={() => setRoute('HOME')}
          onSelectMerchant={(m) => {
            void loadMerchantProducts(m);
            setRoute('MERCHANT');
          }}
        />
      )}

      {/* 2. DETAIL TOKO & KATALOG MENU */}
      {route === 'MERCHANT' && selectedMerchant && (
        <MerchantDetailScreen
          merchant={selectedMerchant}
          menuItems={menuItems}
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
          merchants={merchants}
          menuItems={menuItems}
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
          onProceedQris={(payload) => void createRealOrderAndRoute(payload, true)}
          onPlaceOrderDirectly={(payload) => void createRealOrderAndRoute(payload, false)}
        />
      )}

      {/* 9. PEMBAYARAN MIDTRANS SNAP (QRIS / E-WALLET / VA) */}
      {route === 'QRIS' && pendingQris && (
        <QrisPaymentScreen
          orderCode={pendingQris.orderCode}
          amountRp={pendingQris.totalRp}
          merchantName={pendingQris.merchantName}
          midtransRedirectUrl={pendingQris.midtransRedirectUrl}
          onBack={() => setRoute('CHECKOUT')}
          onSyncPaymentStatus={async () => {
            const target = pendingQris;
            const res = await api.syncOrderPaymentStatus(target.orderId);
            if (res.paymentStatus === 'PAID') {
              setPendingQris(null);
              setActiveOrder((prev) => (prev ? { ...prev, status: res.orderStatus } : prev));
              void refreshOrders();
              setRoute('TRACKING');
            }
            return res.paymentStatus;
          }}
          onPaymentConfirmed={() => {
            const target = pendingQris;
            void api
              .simulateMidtransSandboxPay(target.orderId)
              .then((res) => {
                setPendingQris(null);
                setActiveOrder((prev) => (prev ? { ...prev, status: res.orderStatus } : prev));
                void refreshOrders();
                setRoute('TRACKING');
              })
              .catch((err: Error) => {
                Alert.alert('Konfirmasi Pembayaran Sandbox Gagal', err.message || 'Coba lagi.');
              });
          }}
        />
      )}

      {/* 4. LIVE ORDER TRACKING */}
      {route === 'TRACKING' && activeOrder && (
        <TrackingScreen
          orderCode={activeOrder.code}
          orderStatus={activeOrder.status}
          merchantName={activeOrder.merchantName}
          driverName={activeOrder.driverName}
          fulfillment={activeOrder.fulfillment}
          totalRp={activeOrder.totalRp}
          pickupPin={activeOrder.pickupPin}
          merchantCoord={activeOrder.merchantCoord}
          buyerCoord={activeOrder.buyerCoord}
          onBack={() => setRoute('ORDERS')}
          onOpenChat={() => setRoute('DRIVER_CHAT')}
          onStartCall={() => void startOrderVoiceCall(activeOrder.id)}
          onCancelOrder={
            activeOrder.id
              ? () => {
                  void api
                    .cancelOrder(activeOrder.id!)
                    .then(() => {
                      void refreshOrders();
                      Alert.alert('Pesanan Dibatalkan', `Order ${activeOrder.code} berhasil dibatalkan.`);
                      setRoute('ORDERS');
                    })
                    .catch((err: Error) => {
                      Alert.alert('Tidak Dapat Dibatalkan', err.message || 'Pesanan sudah diproses warung.');
                    });
                }
              : undefined
          }
          onOrderCompleted={() => {
            void refreshOrders();
            setRoute('ORDERS');
          }}
        />
      )}

      {/* 11. RIWAYAT ORDER & MODAL RATING */}
      {route === 'ORDERS' && (
        <OrdersHistoryScreen
          activeOrder={activeOrder}
          history={history}
          onOpenTracking={() => {
            if (activeOrder) setRoute('TRACKING');
          }}
          onReorder={(merchantId) => {
            const found = merchants.find((m) => m.id === merchantId);
            if (found) {
              void loadMerchantProducts(found);
              setRoute('MERCHANT');
            } else {
              setRoute('SEARCH');
            }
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
          onCheckGeofence={handleCheckGeofence}
          onGetRoute={handleGetRoute}
          onCreateParcelOrder={(summary) => {
            void api
              .createOrder(
                {
                  serviceType: 'PURO_KIRIM',
                  fulfillmentType: 'DELIVERY',
                  paymentMethod: 'MIDTRANS_QRIS',
                  pickupAddress: summary.pickup,
                  dropoffAddress: summary.dropoff,
                  pickup: summary.pickupCoord,
                  dropoff: summary.dropoffCoord,
                  packageDescription: summary.pkgType,
                },
                `purokirim-${Date.now()}`,
              )
              .then((created) => {
                setActiveOrder({
                  id: created.id,
                  code: created.code,
                  status: created.status,
                  fulfillment: 'DELIVERY',
                  paymentMethod: created.paymentMethod,
                  totalRp: created.breakdown.grandTotalRp,
                  merchantName: `PuroKirim · ${summary.pkgType}`,
                  merchantCoord: summary.pickupCoord,
                  buyerCoord: summary.dropoffCoord,
                  itemsSummary: `${summary.pickup} → ${summary.dropoff}`,
                });
                setPendingQris({
                  orderId: created.id,
                  orderCode: created.code,
                  fulfillment: 'DELIVERY',
                  paymentMethod: created.paymentMethod,
                  totalRp: created.breakdown.grandTotalRp,
                  merchantName: `PuroKirim · ${summary.pkgType}`,
                  itemsSummary: `${summary.pickup} → ${summary.dropoff}`,
                  midtransRedirectUrl: created.midtransRedirectUrl ?? null,
                });
                void refreshOrders();
                setRoute('QRIS');
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Membuat Order PuroKirim', err.message || 'Periksa titik jemput/tujuan.');
              });
          }}
        />
      )}

      {/* 10. IN-APP CHAT DRIVER */}
      {route === 'DRIVER_CHAT' && activeOrder && (
        <InAppChatScreen
          orderCode={activeOrder.code}
          driverName={activeOrder.driverName}
          onBack={() => setRoute('TRACKING')}
          onStartCall={() => void startOrderVoiceCall(activeOrder.id)}
          onFetchMessages={fetchActiveOrderChat}
          onSendMessage={sendActiveOrderChat}
          onUploadPhoto={(photo) => uploadBuyerChatPhoto('ORDER_CHAT', photo)}
        />
      )}

      {/* 13. PUSAT BANTUAN & CS */}
      {route === 'SUPPORT' && (
        <SupportScreen onOpenLiveChatCs={() => setRoute('LIVE_CHAT_CS')} />
      )}

      {/* 18. LIVE CHAT CS IN-APP */}
      {route === 'LIVE_CHAT_CS' && (
        <LiveChatCsScreen
          onBack={() => setRoute('SUPPORT')}
          onFetchCsMessages={fetchBuyerCsMessages}
          onSendCsMessage={sendBuyerCsMessage}
          onUploadPhoto={(photo) => uploadBuyerChatPhoto('SUPPORT_CHAT', photo)}
        />
      )}

      {/* 12. PROFIL & ALAMAT */}
      {route === 'PROFILE' && (
        <ProfileScreen
          userName={currentUser?.fullName}
          userPhone={currentUser?.phone}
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
            setReturnRoute('PROFILE');
            setLegalTab(t);
            setRoute('LEGAL');
          }}
          onOpenDeleteAccount={() => {
            setReturnRoute('PROFILE');
            setLegalTab('DELETE');
            setRoute('LEGAL');
          }}
          onOpenWaVerify={() => {
            setReturnRoute('PROFILE');
            setRoute('WA_VERIFY');
          }}
          onOpenOnboardingDemo={() => setRoute('ONBOARDING')}
          onLogout={() => void clearBuyerSession()}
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
          onCheckGeofence={handleCheckGeofence}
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
          onBack={() => setRoute(currentUser ? returnRoute : 'REGISTER')}
          onAccountDeleted={() => {
            void api
              .deleteMyAccount()
              .then(() => clearBuyerSession())
              .catch((err: Error) => {
                Alert.alert('Gagal Menghapus Akun', err.message || 'Pastikan tidak ada order aktif.');
              });
          }}
        />
      )}

      {/* 5, 6, 7, 20, 21, 22 — ONBOARDING, AUTH & PERMISSIONS */}
      {route === 'ONBOARDING' && (
        <OnboardingScreen
          onFinish={() => {
            void AsyncStorage.setItem(BUYER_ONBOARDING_KEY, '1');
            setRoute(currentUser ? 'PERM_GPS' : 'LOGIN');
          }}
          onSkip={() => {
            void AsyncStorage.setItem(BUYER_ONBOARDING_KEY, '1');
            setRoute(currentUser ? 'HOME' : 'LOGIN');
          }}
        />
      )}

      {route === 'LOGIN' && (
        <LoginScreen
          onLoginEmail={handleBuyerLogin}
          onLoginGoogle={handleBuyerGoogleAuth}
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
          onRegisterGoogle={handleBuyerGoogleAuth}
          loading={authLoading}
          error={authError}
          onOpenLegal={() => {
            setReturnRoute('REGISTER');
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
          onBack={() => setRoute(currentUser ? 'HOME' : 'LOGIN')}
          onAllow={() => setRoute('PERM_NOTIF')}
          onManualAddress={() => {
            setReturnRoute('PERM_NOTIF');
            setRoute('ADD_ADDRESS');
          }}
        />
      )}

      {route === 'PERM_NOTIF' && (
        <NotificationPermissionScreen
          onBack={() => setRoute('PERM_GPS')}
          onDone={() => {
            void AsyncStorage.setItem(BUYER_PERMS_KEY, '1');
            setRoute('HOME');
          }}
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
      {/* In-App Agora VoIP Call Modal */}
      <VoiceCallModal
        visible={voiceVisible}
        session={voiceSession}
        loading={voiceLoading}
        error={voiceError}
        accentColor={theme.colors.primary}
        onClose={() => {
          setVoiceVisible(false);
          setVoiceSession(null);
          setVoiceError(null);
        }}
      />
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
