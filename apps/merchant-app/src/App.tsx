import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createPuroApiClient, type ApiAuthUserDto } from '@puro/shared';
import {
  SoftyPopBadge,
  SoftyPressable,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import {
  INITIAL_CATALOG,
  INITIAL_LEDGER,
  INITIAL_MERCHANT_ORDERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OPERATIONAL_HOURS,
  type CatalogProduct,
  type DaySchedule,
  type MerchantLedgerRow,
  type MerchantNotification,
  type MerchantOrder,
} from './data/merchantData';
import {
  AddProductScreen,
  CatalogScreen,
  DashboardOrdersScreen,
  OrderDetailScreen,
} from './screens/OrdersAndCatalogScreens';
import {
  OperationalHoursScreen,
  ReportsAndSettingsScreen,
  WalletScreen,
  WithdrawScreen,
} from './screens/WalletAndReportsScreens';
import {
  ChatMitraScreen,
  LoginMitraScreen,
  NotificationsMitraScreen,
  RegisterUmkmScreen,
  SupportMitraScreen,
  VerificationStatusScreen,
} from './screens/AuthSupportAndCommScreens';
import { formatRp, merchantTheme as t } from './theme';

type Route =
  | 'ORDERS'
  | 'ORDER_DETAIL'
  | 'CATALOG'
  | 'ADD_PRODUCT'
  | 'WALLET'
  | 'WITHDRAW'
  | 'REPORTS'
  | 'HOURS'
  | 'SUPPORT'
  | 'NOTIFICATIONS'
  | 'CHAT'
  | 'LOGIN'
  | 'REGISTER'
  | 'VERIFY_STATUS';

const MERCHANT_TOKEN_KEY = 'puro_merchant_jwt_token';

function MerchantAppShell() {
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
  const [chatMode, setChatMode] = useState<'BUYER' | 'CS'>('BUYER');
  const [storeOpen, setStoreOpen] = useState(true);

  const [orders, setOrders] = useState<MerchantOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [ledger, setLedger] = useState<MerchantLedgerRow[]>([]);
  const [notifications, setNotifications] = useState<MerchantNotification[]>(INITIAL_NOTIFICATIONS);
  const [schedule, setSchedule] = useState<DaySchedule[]>(INITIAL_OPERATIONAL_HOURS);

  const [pendingRp, setPendingRp] = useState(0);
  const [availableRp, setAvailableRp] = useState(0);

  const syncMerchantLive = useCallback(async () => {
    try {
      const [profile, liveOrders, liveProducts, walletRes] = await Promise.all([
        api.getMerchantProfile(),
        api.getMerchantOrders(),
        api.getMerchantProducts(),
        api.getMerchantWallet(),
      ]);
      setStoreOpen(profile.isOpen);
      setPendingRp(walletRes.wallet.pendingBalanceRp);
      setAvailableRp(walletRes.wallet.availableBalanceRp);
      setLedger(
        walletRes.entries.map((e) => ({
          id: e.id,
          title: e.description,
          subtitle: new Date(e.createdAt).toLocaleString('id-ID'),
          amountRp: e.direction === 'CREDIT' ? e.amountRp : -e.amountRp,
          bucket: e.bucket === 'PENDING' ? 'PENDING' : e.entryType.includes('WITHDRAW') ? 'WITHDRAW' : 'AVAILABLE',
          badge: e.bucket,
        })),
      );
      setCatalog(
        liveProducts.map((p) => ({
          id: p.id,
          name: p.name,
          category:
            p.category === 'Minuman Khas' || p.category === 'Bundling' || p.category === 'Camilan'
              ? p.category
              : 'Makanan Berat',
          description: p.description || 'Menu UMKM lokal Purworejo',
          priceRp: p.priceRp,
          available: p.available,
          selfPickupEnabled: true,
          soldToday: p.soldToday,
          imageUrl: p.imageUrl ?? INITIAL_CATALOG[0]!.imageUrl,
        })),
      );
      setOrders(
        liveOrders.map((o) => {
          const initials = o.buyerName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('');
          return {
            id: o.id,
            code: o.code,
            customer: o.buyerName,
            customerInitials: initials || 'PB',
            fulfillment: o.fulfillmentType,
            payment: o.paymentMethod === 'COD' ? 'COD' : 'QRIS',
            status: o.status,
            time: new Date(o.createdAt).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            itemsSummary: o.itemsSummary,
            grossRp: o.breakdown.itemsSubtotalRp,
            commissionRp: o.breakdown.merchantCommissionRp,
            netRp: o.breakdown.merchantNetEarningRp,
            pickupPin: o.pickupPin ?? undefined,
            driverName: o.driverName,
          };
        }),
      );
    } catch {
      // Keep current state on transient network drop
    }
  }, [api]);

  useEffect(() => {
    void AsyncStorage.getItem(MERCHANT_TOKEN_KEY)
      .then(async (saved) => {
        if (!saved) return;
        tokenRef.current = saved;
        const me = await api.getMe();
        setCurrentUser(me);
        setRoute('ORDERS');
      })
      .catch(() => {
        tokenRef.current = null;
        void AsyncStorage.removeItem(MERCHANT_TOKEN_KEY);
      })
      .finally(() => setAuthReady(true));
  }, [api]);

  useEffect(() => {
    if (!currentUser) return;
    void syncMerchantLive();
  }, [currentUser, syncMerchantLive]);

  const handleMerchantLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      if (!session.user.roles.includes('MERCHANT') && !session.user.roles.includes('ADMIN')) {
        setAuthError('Akun ini belum terdaftar sebagai Mitra UMKM.');
        return;
      }
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(MERCHANT_TOKEN_KEY, session.accessToken);
      setCurrentUser(session.user);
      setRoute('ORDERS');
    } catch (err) {
      setAuthError((err as Error).message || 'Login Mitra gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!authReady) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <ActivityIndicator size="large" color={t.colors.purple} />
        <Text style={{ fontWeight: '700', color: t.colors.textMuted }}>
          Menghubungkan ke PuroMitra...
        </Text>
      </View>
    );
  }

  const incomingCount = orders.filter((o) => o.status === 'WAITING_MERCHANT').length;
  const unreadNotif = notifications.filter((n) => n.unread).length;
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0] ?? INITIAL_MERCHANT_ORDERS[0]!;

  const showBottomTabs =
    route === 'ORDERS' || route === 'CATALOG' || route === 'WALLET' || route === 'SUPPORT';

  return (
    <View style={styles.root}>
      <StatusBar style={route === 'ORDERS' || route === 'LOGIN' ? 'light' : 'dark'} />
      <SoftyScreenTransition routeKey={route}>

      {route === 'ORDERS' && (
        <DashboardOrdersScreen
          storeOpen={storeOpen}
          orders={orders}
          unreadNotif={unreadNotif}
          onToggleStore={(next) => {
            setStoreOpen(next);
            void api.toggleMerchantOpen(next, 'm-1').catch(() => {});
          }}
          onOpenNotifications={() => setRoute('NOTIFICATIONS')}
          onOpenReports={() => setRoute('REPORTS')}
          onOpenOrderDetail={(o) => {
            setSelectedOrderId(o.id);
            setRoute('ORDER_DETAIL');
          }}
          onAcceptOrder={(id) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === id ? { ...o, status: 'MERCHANT_PREPARING' } : o)),
            );
            const code = orders.find((o) => o.id === id)?.code ?? id;
            void api.acceptMerchantOrder(code).catch(() => {});
            Alert.alert('Pesanan Diterima', 'Sistem otomatis mencari driver Purworejo terdekat.');
          }}
          onRejectOrder={(id, reason) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o)),
            );
            const code = orders.find((o) => o.id === id)?.code ?? id;
            void api.rejectMerchantOrder(code, reason).catch(() => {});
            Alert.alert('Pesanan Ditolak', `Alasan "${reason}" dikirim ke pembeli.`);
          }}
          onMarkReady={(id) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === id ? { ...o, status: 'READY_FOR_PICKUP' } : o)),
            );
            const code = orders.find((o) => o.id === id)?.code ?? id;
            void api.markMerchantOrderReady(code).catch(() => {});
          }}
        />
      )}

      {route === 'ORDER_DETAIL' && (
        <OrderDetailScreen
          order={selectedOrder}
          onBack={() => setRoute('ORDERS')}
          onOpenChat={() => {
            setChatMode('BUYER');
            setRoute('CHAT');
          }}
          onMarkReady={(id) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === id ? { ...o, status: 'READY_FOR_PICKUP' } : o)),
            );
          }}
          onConfirmSelfPickupPin={(id) => {
            const target = orders.find((o) => o.id === id);
            setOrders((prev) =>
              prev.map((o) => (o.id === id ? { ...o, status: 'COMPLETED' } : o)),
            );
            if (target) {
              setPendingRp((p) => p + target.netRp);
              setLedger((prev) => [
                {
                  id: `l-${Date.now()}`,
                  title: `Order ${target.code} (Self-Pickup)`,
                  subtitle: `Kotor ${formatRp(target.grossRp)} − 5% komisi`,
                  amountRp: target.netRp,
                  bucket: 'PENDING',
                  badge: 'Pending · Kliring H+1–H+2',
                },
                ...prev,
              ]);
            }
            Alert.alert(
              'Serah Terima Selesai',
              'PIN 4-digit valid! Pendapatan bersih (95%) langsung tercatat di Saldo Tertahan (Pending).',
            );
            setRoute('ORDERS');
          }}
        />
      )}

      {route === 'CATALOG' && (
        <CatalogScreen
          catalog={catalog}
          onToggleStock={(id) =>
            setCatalog((prev) =>
              prev.map((item) => (item.id === id ? { ...item, available: !item.available } : item)),
            )
          }
          onOpenAddProduct={() => setRoute('ADD_PRODUCT')}
        />
      )}

      {route === 'ADD_PRODUCT' && (
        <AddProductScreen
          onBack={() => setRoute('CATALOG')}
          onSaveProduct={(prod) => {
            setCatalog((prev) => [prod, ...prev]);
            setRoute('CATALOG');
          }}
        />
      )}

      {route === 'WALLET' && (
        <WalletScreen
          pendingRp={pendingRp}
          availableRp={availableRp}
          ledger={ledger}
          onOpenWithdraw={() => setRoute('WITHDRAW')}
        />
      )}

      {route === 'WITHDRAW' && (
        <WithdrawScreen
          availableRp={availableRp}
          onBack={() => setRoute('WALLET')}
          onSubmitWithdraw={(amountRp) => {
            setAvailableRp((a) => Math.max(0, a - amountRp));
            void api
              .requestMerchantWithdraw(amountRp, `wd-m-${Date.now()}`, 'm-1')
              .then((res) => setAvailableRp(res.wallet.availableBalanceRp))
              .catch(() => {});
            setLedger((prev) => [
              {
                id: `w-${Date.now()}`,
                title: 'Permintaan Tarik ke BRI •••• 53-4',
                subtitle: 'Masuk antrean Web Admin (BI-FAST)',
                amountRp: -amountRp,
                bucket: 'WITHDRAW',
                badge: 'Diproses',
              },
              ...prev,
            ]);
            Alert.alert(
              'Permintaan Withdraw Terkirim',
              `${formatRp(amountRp)} diproses ke BRI •••• 53-4 maks 1×24 jam hari kerja.`,
            );
            setRoute('WALLET');
          }}
        />
      )}

      {route === 'REPORTS' && (
        <ReportsAndSettingsScreen
          onBack={() => setRoute('ORDERS')}
          onOpenOperationalHours={() => setRoute('HOURS')}
          onLogout={() => setRoute('LOGIN')}
        />
      )}

      {route === 'HOURS' && (
        <OperationalHoursScreen
          schedule={schedule}
          onBack={() => setRoute('REPORTS')}
          onSaveSchedule={(next) => {
            setSchedule(next);
            Alert.alert('Tersimpan', 'Jam operasional Warung Bu Siti berhasil diperbarui.');
            setRoute('REPORTS');
          }}
        />
      )}

      {route === 'SUPPORT' && (
        <SupportMitraScreen
          onOpenLiveChat={() => {
            setChatMode('CS');
            setRoute('CHAT');
          }}
          onOpenOnboardingDemo={() => setRoute('LOGIN')}
        />
      )}

      {route === 'NOTIFICATIONS' && (
        <NotificationsMitraScreen
          notifications={notifications}
          onBack={() => setRoute('ORDERS')}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
        />
      )}

      {route === 'CHAT' && (
        <ChatMitraScreen
          mode={chatMode}
          onBack={() => setRoute(chatMode === 'BUYER' ? 'ORDER_DETAIL' : 'SUPPORT')}
        />
      )}

      {route === 'LOGIN' && (
        <LoginMitraScreen
          onLoginEmail={handleMerchantLogin}
          onOpenRegister={() => setRoute('REGISTER')}
          onOpenSupport={() => setRoute('SUPPORT')}
          loading={authLoading}
          error={authError}
        />
      )}

      {route === 'REGISTER' && (
        <RegisterUmkmScreen
          onBack={() => setRoute('LOGIN')}
          onSubmitted={() => setRoute('VERIFY_STATUS')}
        />
      )}

      {route === 'VERIFY_STATUS' && (
        <VerificationStatusScreen onEnterDashboard={() => setRoute('ORDERS')} />
      )}
      </SoftyScreenTransition>

      {/* 4-Tab Bottom Navigation Bar — Stitch PuroMitra (Softy Tactile) */}
      {showBottomTabs && (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {(
            [
              ['ORDERS', 'Pesanan', 'receipt', 'receipt-outline', incomingCount],
              ['CATALOG', 'Katalog', 'cube', 'cube-outline', 0],
              ['WALLET', 'Dompet', 'wallet', 'wallet-outline', 0],
              ['SUPPORT', 'Bantuan', 'help-circle', 'help-circle-outline', 0],
            ] as const
          ).map(([key, label, activeIcon, idleIcon, badge]) => {
            const active = route === key;
            return (
              <SoftyPressable key={key} style={styles.tabItem} scaleTo={0.92} onPress={() => setRoute(key)}>
                <View style={{ position: 'relative' }}>
                  <Ionicons
                    name={active ? activeIcon : idleIcon}
                    size={21}
                    color={active ? t.colors.purple : t.colors.textMuted}
                  />
                  {badge > 0 && (
                    <SoftyPopBadge triggerKey={badge} style={styles.tabBadge}>
                      <Text style={styles.tabBadgeText}>{badge}</Text>
                    </SoftyPopBadge>
                  )}
                </View>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
              </SoftyPressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MerchantAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    paddingTop: 9,
    ...t.shadow.md,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: t.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: t.colors.textMuted,
  },
  tabLabelActive: {
    color: t.colors.purple,
    fontWeight: '800',
  },
});
