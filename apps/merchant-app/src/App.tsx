import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  createPuroApiClient,
  type ApiAuthUserDto,
  type ApiMerchantDto,
  type ApiVoiceTokenDto,
} from '@puro/shared';
import {
  SoftyPopBadge,
  SoftyPressable,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import { VoiceCallModal } from './components/VoiceCallModal';
import {
  DEFAULT_PRODUCT_IMAGE_URL,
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
  const [merchantProfile, setMerchantProfile] = useState<ApiMerchantDto | null>(null);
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

  const [voiceVisible, setVoiceVisible] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSession, setVoiceSession] = useState<ApiVoiceTokenDto | null>(null);

  const startOrderVoiceCall = useCallback(
    async (orderId?: string) => {
      if (!orderId) {
        Alert.alert('Panggilan Belum Tersedia', 'Pilih pesanan aktif terlebih dahulu.');
        return;
      }
      setVoiceVisible(true);
      setVoiceLoading(true);
      setVoiceError(null);
      setVoiceSession(null);
      try {
        const token = await api.getOrderVoiceToken(orderId, {
          notifyPeer: true,
          targetRole: 'BUYER',
        });
        setVoiceSession(token);
      } catch (err) {
        setVoiceError((err as Error).message || 'Gagal memulai panggilan suara in-app.');
      } finally {
        setVoiceLoading(false);
      }
    },
    [api],
  );

  const syncMerchantLive = useCallback(async () => {
    try {
      const [profile, liveOrders, liveProducts, walletRes] = await Promise.all([
        api.getMerchantProfile(),
        api.getMerchantOrders(),
        api.getMerchantProducts(),
        api.getMerchantWallet(),
      ]);
      setMerchantProfile(profile);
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
          imageUrl: p.imageUrl ?? DEFAULT_PRODUCT_IMAGE_URL,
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
    const pollId = setInterval(() => {
      void syncMerchantLive();
    }, 15_000);
    return () => clearInterval(pollId);
  }, [currentUser, syncMerchantLive]);

  const clearMerchantSession = useCallback(async () => {
    tokenRef.current = null;
    await AsyncStorage.removeItem(MERCHANT_TOKEN_KEY).catch(() => {});
    setCurrentUser(null);
    setMerchantProfile(null);
    setOrders([]);
    setCatalog([]);
    setLedger([]);
    setPendingRp(0);
    setAvailableRp(0);
    setAuthError(null);
    setRoute('LOGIN');
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route === 'ORDERS' || route === 'LOGIN') return false;
      if (route === 'CATALOG' || route === 'WALLET' || route === 'SUPPORT') {
        setRoute(currentUser ? 'ORDERS' : 'LOGIN');
        return true;
      }
      if (route === 'REGISTER' || route === 'VERIFY_STATUS') {
        setRoute('LOGIN');
        return true;
      }
      if (route === 'HOURS') {
        setRoute('REPORTS');
        return true;
      }
      if (route === 'WITHDRAW') {
        setRoute('WALLET');
        return true;
      }
      if (route === 'ADD_PRODUCT') {
        setRoute('CATALOG');
        return true;
      }
      setRoute(currentUser ? 'ORDERS' : 'LOGIN');
      return true;
    });
    return () => sub.remove();
  }, [route, currentUser]);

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
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0] ?? null;

  const showBottomTabs =
    Boolean(currentUser) &&
    (route === 'ORDERS' || route === 'CATALOG' || route === 'WALLET' || route === 'SUPPORT');

  const storeName = merchantProfile?.name ?? 'Mitra UMKM Puro';
  const storeAddress = merchantProfile?.address ?? 'Purworejo';
  const bankLabel = merchantProfile?.bankCode
    ? `${merchantProfile.bankCode} •••• ${(merchantProfile.bankAccountNumber ?? '').slice(-4)}`
    : 'Rekening Terdaftar';
  const bankOwner = merchantProfile?.bankAccountName ?? merchantProfile?.owner ?? currentUser?.fullName ?? 'Pemilik Toko';
  const bankSummary = `${bankLabel} · a.n. ${bankOwner}`;

  const handleMarkOrderReady = async (id: string) => {
    const code = orders.find((o) => o.id === id)?.code ?? id;
    try {
      const updated = await api.markMerchantOrderReady(code);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, status: updated.status, pickupPin: updated.pickupPin ?? o.pickupPin }
            : o,
        ),
      );
      Alert.alert(
        'Pesanan Siap',
        updated.fulfillmentType === 'SELF_PICKUP'
          ? 'Pembeli sudah menerima notifikasi untuk mengambil pesanan dengan PIN 4-digit.'
          : 'Sistem sedang mencarikan driver PuroDriver terdekat.',
      );
    } catch (err) {
      Alert.alert('Gagal Memperbarui Status', (err as Error).message || 'Coba lagi.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style={route === 'ORDERS' || route === 'LOGIN' ? 'light' : 'dark'} />
      <SoftyScreenTransition routeKey={route}>

      {route === 'ORDERS' && (
        <DashboardOrdersScreen
          storeOpen={storeOpen}
          storeName={merchantProfile?.name ?? 'PuroMitra Live'}
          storeDistrict={merchantProfile?.district ?? 'Purworejo Kota'}
          storeRating={merchantProfile?.rating ?? 4.9}
          orders={orders}
          unreadNotif={unreadNotif}
          onToggleStore={(next) => {
            setStoreOpen(next);
            void api.toggleMerchantOpen(next).catch((err: Error) => {
              setStoreOpen(!next);
              Alert.alert('Gagal Ubah Status Toko', err.message || 'Periksa koneksi internet.');
            });
          }}
          onOpenNotifications={() => setRoute('NOTIFICATIONS')}
          onOpenReports={() => setRoute('REPORTS')}
          onOpenOrderDetail={(o) => {
            setSelectedOrderId(o.id);
            setRoute('ORDER_DETAIL');
          }}
          onAcceptOrder={(id) => {
            const target = orders.find((o) => o.id === id);
            const code = target?.code ?? id;
            void api
              .acceptMerchantOrder(code)
              .then((updated) => {
                setOrders((prev) =>
                  prev.map((o) => (o.id === id ? { ...o, status: updated.status } : o)),
                );
                Alert.alert(
                  'Pesanan Diterima',
                  updated.fulfillmentType === 'SELF_PICKUP'
                    ? 'Pesanan Self-Pickup masuk tahap disiapkan.'
                    : 'Pesanan masuk tahap disiapkan sebelum dijemput driver.',
                );
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Menerima Pesanan', err.message || 'Coba lagi.');
              });
          }}
          onRejectOrder={(id, reason) => {
            const code = orders.find((o) => o.id === id)?.code ?? id;
            void api
              .rejectMerchantOrder(code, reason)
              .then((updated) => {
                setOrders((prev) =>
                  prev.map((o) => (o.id === id ? { ...o, status: updated.status } : o)),
                );
                Alert.alert('Pesanan Ditolak', `Alasan "${reason}" dikirim ke pembeli.`);
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Menolak Pesanan', err.message || 'Coba lagi.');
              });
          }}
          onMarkReady={(id) => void handleMarkOrderReady(id)}
        />
      )}

      {route === 'ORDER_DETAIL' && selectedOrder && (
        <OrderDetailScreen
          order={selectedOrder}
          onBack={() => setRoute('ORDERS')}
          onOpenChat={() => {
            setChatMode('BUYER');
            setRoute('CHAT');
          }}
          onStartCall={() => void startOrderVoiceCall(selectedOrder.id)}
          onMarkReady={(id) => void handleMarkOrderReady(id)}
          onConfirmSelfPickupPin={(id, pin) => {
            const code = orders.find((o) => o.id === id)?.code ?? id;
            void api
              .verifyMerchantPickupPin(code, pin)
              .then(() => {
                Alert.alert(
                  'Serah Terima Selesai',
                  'PIN 4-digit terverifikasi! Pendapatan bersih (95%) tercatat di Saldo Tertahan (Pending).',
                );
                void syncMerchantLive();
                setRoute('ORDERS');
              })
              .catch((err: Error) => {
                Alert.alert('Verifikasi PIN Gagal', err.message || 'PIN tidak cocok.');
              });
          }}
        />
      )}

      {route === 'CATALOG' && (
        <CatalogScreen
          storeName={storeName}
          catalog={catalog}
          onToggleStock={(id) => {
            const current = catalog.find((item) => item.id === id);
            if (!current) return;
            const nextAvail = !current.available;
            setCatalog((prev) =>
              prev.map((item) => (item.id === id ? { ...item, available: nextAvail } : item)),
            );
            void api.updateMerchantProduct(id, { available: nextAvail }).catch((err: Error) => {
              setCatalog((prev) =>
                prev.map((item) => (item.id === id ? { ...item, available: !nextAvail } : item)),
              );
              Alert.alert('Gagal Update Stok', err.message || 'Coba lagi.');
            });
          }}
          onOpenAddProduct={() => setRoute('ADD_PRODUCT')}
        />
      )}

      {route === 'ADD_PRODUCT' && (
        <AddProductScreen
          onBack={() => setRoute('CATALOG')}
          onSaveProduct={(prod) => {
            void api
              .createMerchantProduct({
                name: prod.name,
                category: prod.category,
                description: prod.description,
                priceRp: prod.priceRp,
              })
              .then((saved) => {
                setCatalog((prev) => [
                  {
                    ...prod,
                    id: saved.id,
                  },
                  ...prev,
                ]);
                Alert.alert('Menu Tersimpan', `${saved.name} berhasil ditambahkan ke katalog.`);
                setRoute('CATALOG');
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Menyimpan Menu', err.message || 'Periksa isian menu Anda.');
              });
          }}
        />
      )}

      {route === 'WALLET' && (
        <WalletScreen
          storeName={storeName}
          storeAddress={storeAddress}
          bankSummary={bankSummary}
          pendingRp={pendingRp}
          availableRp={availableRp}
          ledger={ledger}
          onOpenWithdraw={() => setRoute('WITHDRAW')}
        />
      )}

      {route === 'WITHDRAW' && (
        <WithdrawScreen
          availableRp={availableRp}
          bankLabel={bankLabel}
          bankOwner={bankOwner}
          onBack={() => setRoute('WALLET')}
          onSubmitWithdraw={(amountRp) => {
            void api
              .requestMerchantWithdraw(amountRp, `wd-m-${Date.now()}`)
              .then((res) => {
                setAvailableRp(res.wallet.availableBalanceRp);
                void syncMerchantLive();
                Alert.alert(
                  'Permintaan Withdraw Terkirim',
                  `${formatRp(amountRp)} diproses ke ${bankSummary} maks 1×24 jam hari kerja.`,
                );
                setRoute('WALLET');
              })
              .catch((err: Error) => {
                Alert.alert(
                  'Permintaan Withdraw Gagal',
                  err.message || 'Pastikan Saldo Siap Tarik mencukupi.',
                );
              });
          }}
        />
      )}

      {route === 'REPORTS' && (
        <ReportsAndSettingsScreen
          orders={orders}
          catalog={catalog}
          bankSummary={bankSummary}
          onBack={() => setRoute('ORDERS')}
          onOpenOperationalHours={() => setRoute('HOURS')}
          onLogout={() => void clearMerchantSession()}
          onDeleteAccount={() => {
            void api
              .deleteMyAccount()
              .then(() => clearMerchantSession())
              .catch((err: Error) => {
                Alert.alert('Gagal Menghapus Akun', err.message || 'Pastikan tidak ada pesanan aktif.');
              });
          }}
        />
      )}

      {route === 'HOURS' && (
        <OperationalHoursScreen
          storeName={storeName}
          schedule={schedule}
          onBack={() => setRoute('REPORTS')}
          onSaveSchedule={(next) => {
            setSchedule(next);
            Alert.alert('Tersimpan', `Jam operasional ${storeName} berhasil diperbarui.`);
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
          orderCode={selectedOrder?.code}
          customerName={selectedOrder?.customer}
          orderSummary={selectedOrder?.itemsSummary}
          orderAmountRp={selectedOrder?.grossRp}
          onBack={() => setRoute(chatMode === 'BUYER' && selectedOrder ? 'ORDER_DETAIL' : 'SUPPORT')}
          onStartCall={
            chatMode === 'BUYER' && selectedOrder
              ? () => void startOrderVoiceCall(selectedOrder.id)
              : undefined
          }
          onFetchMessages={async () => {
            if (chatMode === 'BUYER') {
              if (!selectedOrder) return [];
              const msgs = await api.getOrderChat(selectedOrder.id);
              return msgs.map((m) => ({
                id: m.id,
                sender: (m.senderRole === 'MERCHANT' ? 'MERCHANT' : 'OTHER') as 'MERCHANT' | 'OTHER',
                text: m.body,
                imageUrl: m.imageUrl ?? undefined,
                time: new Date(m.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                read: true,
              }));
            }
            const tickets = await api.getSupportTickets();
            const latest = tickets[0];
            if (!latest) return [];
            return latest.messages.map((m) => ({
              id: m.id,
              sender: (m.from === 'USER' ? 'MERCHANT' : 'OTHER') as 'MERCHANT' | 'OTHER',
              text: m.text,
              imageUrl: m.imageUrl ?? undefined,
              time: m.time,
              read: true,
            }));
          }}
          onUploadPhoto={async (photo) => {
            const uploaded = await api.uploadChatPhoto({
              scope: chatMode === 'BUYER' ? 'ORDER_CHAT' : 'SUPPORT_CHAT',
              ...photo,
            });
            return uploaded.url;
          }}
          onSendMessage={async (text, imageUrl) => {
            if (chatMode === 'BUYER') {
              if (!selectedOrder) return;
              await api.sendOrderChat(selectedOrder.id, {
                body: text,
                imageUrl,
                senderRole: 'MERCHANT',
              });
              return;
            }
            const tickets = await api.getSupportTickets();
            const latest = tickets[0];
            if (latest) {
              await api.sendSupportMessage(latest.id, text, 'USER', imageUrl);
            } else {
              const cleanDesc =
                text.trim().length >= 10
                  ? text.trim()
                  : `${text.trim() || 'Lampiran foto bukti mitra'} (via Chat CS Mitra)`;
              await api.createSupportTicket({
                orderId: selectedOrder?.id,
                category: 'MERCHANT_ISSUE',
                priority: 'NORMAL',
                subject: `Bantuan Mitra: ${storeName}`,
                description: cleanDesc,
                imageUrl,
                evidencePhotoUrls: imageUrl ? [imageUrl] : [],
              });
            }
          }}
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
          onCheckGeofence={(lat, lng) => api.checkGeofence(lat, lng)}
          onSubmitted={() => setRoute('VERIFY_STATUS')}
        />
      )}

      {route === 'VERIFY_STATUS' && (
        <VerificationStatusScreen
          storeName={storeName}
          onEnterDashboard={() => setRoute(currentUser ? 'ORDERS' : 'LOGIN')}
        />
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
      {/* In-App Agora VoIP Call Modal */}
      <VoiceCallModal
        visible={voiceVisible}
        session={voiceSession}
        loading={voiceLoading}
        error={voiceError}
        accentColor={t.colors.purple}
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
