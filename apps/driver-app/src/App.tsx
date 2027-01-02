import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  createPuroApiClient,
  PURWOREJO_CENTER,
  type ApiAuthUserDto,
  type ApiDriverDto,
  type ApiOrderDto,
  type ApiVoiceTokenDto,
  type LatLng,
} from '@puro/shared';
import {
  startDriverGpsTracking,
  stopDriverGpsTracking,
} from './services/driverLocationTask';
import {
  SoftyPressable,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import { VoiceCallModal } from './components/VoiceCallModal';
import {
  type DriverLedgerEntry,
  type TripRecord,
} from './data/driverData';
import {
  ActiveOrderScreen,
  AutoOfferOverlayScreen,
  DriverChatProofScreen,
  RadarHomeScreen,
} from './screens/DutyAndOrderScreens';
import {
  DriverWalletScreen,
  DriverWithdrawScreen,
  TopUpDepositScreen,
  WeeklyEarningsDetailScreen,
} from './screens/WalletAndEarningsScreens';
import {
  AppPermissionsScreen,
  DriverDeleteAccountScreen,
  DriverEmergencySupportScreen,
  DriverPrivacyScreen,
  DriverProfileScreen,
  DriverRegisterWizardScreen,
  DriverVerificationStatusScreen,
  GpsDisclosureScreen,
  LoginDriverScreen,
  TripHistoryScreen,
} from './screens/OnboardingProfileSupportScreens';
import { driverTheme as t, formatRp } from './theme';

type Route =
  | 'RADAR'
  | 'AUTO_OFFER'
  | 'ACTIVE_ORDER'
  | 'CHAT_PROOF'
  | 'WALLET'
  | 'WITHDRAW'
  | 'TOPUP_COD'
  | 'WEEKLY_DETAIL'
  | 'PROFILE'
  | 'TRIP_HISTORY'
  | 'EMERGENCY'
  | 'GPS_DISCLOSURE'
  | 'PERMISSIONS'
  | 'LOGIN'
  | 'REGISTER_WIZARD'
  | 'VERIFY_STATUS'
  | 'PRIVACY'
  | 'DELETE_ACCOUNT';

const DRIVER_TOKEN_KEY = 'puro_driver_jwt_token';
const DRIVER_DISCLOSURE_KEY = 'puro_driver_gps_disclosure_v1';

function DriverAppShell() {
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
  const [driverProfile, setDriverProfile] = useState<ApiDriverDto | null>(null);
  const [activeOrder, setActiveOrder] = useState<ApiOrderDto | null>(null);
  const [availableOrders, setAvailableOrders] = useState<ApiOrderDto[]>([]);
  const [route, setRoute] = useState<Route>('LOGIN');
  const [returnRoute, setReturnRoute] = useState<Route>('RADAR');

  const [gpsDisclosureAccepted, setGpsDisclosureAccepted] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [driverCoord, setDriverCoord] = useState<LatLng>(PURWOREJO_CENTER);
  const [gpsMode, setGpsMode] = useState<'idle' | 'foreground' | 'background' | 'denied'>('idle');
  const stopFgRef = useRef<(() => void) | null>(null);
  const [hasActiveJob, setHasActiveJob] = useState(false);
  const [activeIssue, setActiveIssue] = useState<string | null>(null);

  const [todayTrips, setTodayTrips] = useState(0);
  const [todayEarnRp, setTodayEarnRp] = useState(0);
  const [availableRp, setAvailableRp] = useState(0);
  const [pendingRp, setPendingRp] = useState(0);
  const [depositCodRp, setDepositCodRp] = useState(0);

  const [ledger, setLedger] = useState<DriverLedgerEntry[]>([]);
  const [trips, setTrips] = useState<TripRecord[]>([]);

  const [voiceVisible, setVoiceVisible] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceSession, setVoiceSession] = useState<ApiVoiceTokenDto | null>(null);

  const startOrderVoiceCall = useCallback(
    async (orderId?: string) => {
      if (!orderId) {
        Alert.alert('Panggilan Belum Tersedia', 'Tidak ada order aktif yang dipilih.');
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

  const syncDriverLive = useCallback(async () => {
    try {
      const [profile, walletRes, ordersRes] = await Promise.all([
        api.getDriverProfile(),
        api.getDriverWallet(),
        api.getDriverOrders(),
      ]);
      setDriverProfile(profile);
      setIsOnline(profile.isOnline);
      setTodayTrips(profile.tripsToday);
      setActiveOrder(ordersRes.activeOrders[0] ?? null);
      setAvailableOrders(ordersRes.availableOrders);
      setHasActiveJob(ordersRes.activeOrders.length > 0);
      setAvailableRp(walletRes.wallet.availableBalanceRp);
      setPendingRp(walletRes.wallet.pendingBalanceRp);
      setDepositCodRp(walletRes.wallet.depositBalanceRp);
      setTodayEarnRp(
        ordersRes.completedOrders.reduce((s, o) => s + o.breakdown.driverNetEarningRp, 0),
      );
      setLedger(
        walletRes.entries.map((e) => ({
          id: e.id,
          title: e.description,
          subtitle: new Date(e.createdAt).toLocaleString('id-ID'),
          amountRp: e.direction === 'CREDIT' ? e.amountRp : -e.amountRp,
          bucket: e.bucket === 'DEPOSIT' ? 'DEPOSIT' : e.entryType.includes('WITHDRAW') ? 'WITHDRAW' : e.bucket === 'PENDING' ? 'PENDING' : 'AVAILABLE',
        })),
      );
      setTrips(
        ordersRes.completedOrders.map((o) => ({
          id: o.id,
          service: o.serviceType === 'PURO_KIRIM' ? 'PuroKirim' : o.serviceType === 'PURO_MART' ? 'PuroMart' : 'PuroFood',
          timeLabel: new Date(o.createdAt).toLocaleDateString('id-ID'),
          route: `${o.merchantName} → ${o.dropoffAddress}`,
          meta: `${(o.distanceMeters / 1000).toFixed(1)} km · ${o.paymentMethod}`,
          netEarningRp: o.breakdown.driverNetEarningRp,
        })),
      );
    } catch {
      // Transient network error
    }
  }, [api]);

  useEffect(() => {
    void Promise.all([
      AsyncStorage.getItem(DRIVER_TOKEN_KEY),
      AsyncStorage.getItem(DRIVER_DISCLOSURE_KEY),
    ])
      .then(async ([saved, disclosureFlag]) => {
        if (disclosureFlag === 'accepted') {
          setGpsDisclosureAccepted(true);
        }
        if (!saved) return;
        tokenRef.current = saved;
        const me = await api.getMe();
        if (
          !me.roles.includes('DRIVER') &&
          !me.roles.includes('ADMIN') &&
          !me.roles.includes('SUPER_ADMIN')
        ) {
          throw new Error('FORBIDDEN_ROLE');
        }
        setCurrentUser(me);
        setRoute('RADAR');
      })
      .catch(() => {
        tokenRef.current = null;
        void AsyncStorage.removeItem(DRIVER_TOKEN_KEY);
      })
      .finally(() => setAuthReady(true));
  }, [api]);

  useEffect(() => {
    if (!currentUser) return;
    void syncDriverLive();
    const pollId = setInterval(() => {
      void syncDriverLive();
    }, 15_000);
    return () => clearInterval(pollId);
  }, [currentUser, syncDriverLive]);

  const clearDriverSession = useCallback(async () => {
    stopFgRef.current?.();
    stopFgRef.current = null;
    await stopDriverGpsTracking();
    if (tokenRef.current) {
      await api.setDriverAvailability(false).catch(() => {});
    }
    tokenRef.current = null;
    await AsyncStorage.removeItem(DRIVER_TOKEN_KEY).catch(() => {});
    setCurrentUser(null);
    setDriverProfile(null);
    setActiveOrder(null);
    setAvailableOrders([]);
    setIsOnline(false);
    setHasActiveJob(false);
    setActiveIssue(null);
    setTodayTrips(0);
    setTodayEarnRp(0);
    setAvailableRp(0);
    setPendingRp(0);
    setDepositCodRp(0);
    setLedger([]);
    setTrips([]);
    setAuthError(null);
    setRoute('LOGIN');
  }, [api]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route === 'RADAR' || route === 'LOGIN') return false;
      if (route === 'WALLET' || route === 'PROFILE') {
        setRoute('RADAR');
        return true;
      }
      if (route === 'REGISTER_WIZARD' || route === 'VERIFY_STATUS') {
        setRoute('LOGIN');
        return true;
      }
      if (route === 'WITHDRAW' || route === 'TOPUP_COD' || route === 'WEEKLY_DETAIL') {
        setRoute('WALLET');
        return true;
      }
      if (route === 'CHAT_PROOF') {
        setRoute('ACTIVE_ORDER');
        return true;
      }
      setRoute(returnRoute === route ? 'RADAR' : returnRoute);
      return true;
    });
    return () => sub.remove();
  }, [route, returnRoute]);

  useEffect(() => {
    if (!currentUser || !isOnline) {
      stopFgRef.current?.();
      stopFgRef.current = null;
      setGpsMode('idle');
      void stopDriverGpsTracking();
      return;
    }

    // Play Store Prominent Disclosure Guard: never request background location until accepted
    if (!gpsDisclosureAccepted) {
      return;
    }

    let cancelled = false;
    void startDriverGpsTracking({
      apiUrl,
      activeOrderId: activeOrder?.id,
      onCoord: (coord) => {
        if (!cancelled) setDriverCoord(coord);
      },
      onHeartbeat: async (coord) => {
        await api.updateDriverLocation({
          lat: coord.lat,
          lng: coord.lng,
          orderId: activeOrder?.id,
        });
      },
    }).then((res) => {
      if (cancelled) {
        res.stopForeground?.();
        void stopDriverGpsTracking();
        return;
      }
      stopFgRef.current = res.stopForeground ?? null;
      setGpsMode(res.mode);
      if (res.mode === 'denied') {
        setIsOnline(false);
        void api.setDriverAvailability(false).catch(() => {});
        Alert.alert(
          'Izin GPS Ditolak',
          'Mode dikembalikan ke OFFLINE. Aktifkan izin lokasi di pengaturan HP agar PuroDriver bisa menerima order terdekat.',
        );
      }
    });

    return () => {
      cancelled = true;
      stopFgRef.current?.();
      stopFgRef.current = null;
      void stopDriverGpsTracking();
    };
  }, [currentUser, isOnline, gpsDisclosureAccepted, activeOrder?.id, api, apiUrl]);

  const handleDriverLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      if (
        !session.user.roles.includes('DRIVER') &&
        !session.user.roles.includes('ADMIN') &&
        !session.user.roles.includes('SUPER_ADMIN')
      ) {
        setAuthError('Akun ini belum terdaftar sebagai Mitra Driver.');
        return;
      }
      tokenRef.current = session.accessToken;
      await AsyncStorage.setItem(DRIVER_TOKEN_KEY, session.accessToken);
      setCurrentUser(session.user);
      setRoute('RADAR');
    } catch (err) {
      setAuthError((err as Error).message || 'Login Driver gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!authReady) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <ActivityIndicator size="large" color={t.colors.emeraldDark} />
        <Text style={{ fontWeight: '700', color: t.colors.textMuted }}>
          Menghubungkan ke Radar PuroDriver...
        </Text>
      </View>
    );
  }

  const handleToggleOnline = () => {
    if (!isOnline && !gpsDisclosureAccepted) {
      setRoute('GPS_DISCLOSURE');
      return;
    }
    const next = !isOnline;
    setIsOnline(next);
    void api.setDriverAvailability(next).catch((err: Error) => {
      setIsOnline(!next);
      Alert.alert('Gagal Ubah Status Online', err.message || 'Coba lagi.');
    });
  };

  const showBottomTabs =
    Boolean(currentUser) && (route === 'RADAR' || route === 'WALLET' || route === 'PROFILE');
  const isDarkStatus =
    route === 'RADAR' ||
    route === 'AUTO_OFFER' ||
    route === 'PROFILE' ||
    route === 'LOGIN';

  const driverName = driverProfile?.name ?? currentUser?.fullName ?? 'Mitra PuroDriver';
  const driverVehicle = driverProfile?.vehicle ?? 'Motor Terdaftar';
  const driverPlate = driverProfile?.plate ?? 'AA';
  const bankLabel = driverProfile?.bankCode
    ? `${driverProfile.bankCode} · **** ${(driverProfile.bankAccountNumber ?? '').slice(-4)}`
    : 'Rekening Terdaftar';
  const bankOwner = driverProfile?.bankAccountName ?? driverName;
  const bankSummary = `${bankLabel} · a.n. ${bankOwner}`;

  return (
    <View style={styles.root}>
      <StatusBar style={isDarkStatus ? 'light' : 'dark'} />
      <SoftyScreenTransition routeKey={route}>

      {route === 'RADAR' && (
        <RadarHomeScreen
          isOnline={isOnline}
          driverName={driverProfile?.name ?? currentUser?.fullName ?? 'Mitra PuroDriver'}
          driverVehicle={driverProfile?.vehicle ?? 'Motor Terdaftar'}
          driverPlate={driverProfile?.plate ?? 'AA'}
          driverRating={driverProfile?.rating ?? 4.9}
          activeOrderCode={activeOrder?.code}
          availableOrderCount={availableOrders.length}
          todayTrips={todayTrips}
          todayEarnRp={todayEarnRp}
          depositCodRp={depositCodRp}
          hasActiveJob={hasActiveJob}
          activeIssue={activeIssue}
          driverCoord={driverCoord}
          gpsMode={gpsMode}
          onToggleOnline={handleToggleOnline}
          onSimulateOffer={() => {
            if (availableOrders.length === 0) {
              void syncDriverLive();
              Alert.alert('Radar Aktif', 'Belum ada tawaran order masuk saat ini. Sistem terus memantau radius terdekat.');
              return;
            }
            setRoute('AUTO_OFFER');
          }}
          onOpenActiveOrder={() => setRoute('ACTIVE_ORDER')}
          onOpenEmergency={() => {
            setReturnRoute('RADAR');
            setRoute('EMERGENCY');
          }}
        />
      )}

      {route === 'GPS_DISCLOSURE' && (
        <GpsDisclosureScreen
          onAccept={() => {
            setGpsDisclosureAccepted(true);
            void AsyncStorage.setItem(DRIVER_DISCLOSURE_KEY, 'accepted').catch(() => {});
            setIsOnline(true);
            void api.setDriverAvailability(true).catch((err: Error) => {
              setIsOnline(false);
              Alert.alert('Gagal Online', err.message || 'Akun belum terverifikasi atau koneksi gagal.');
            });
            setRoute('RADAR');
          }}
          onSkip={() => setRoute('RADAR')}
        />
      )}

      {route === 'AUTO_OFFER' && (
        <AutoOfferOverlayScreen
          offerOrder={availableOrders[0] ?? null}
          onAccept={() => {
            const candidate = availableOrders[0];
            if (!candidate) {
              setRoute('RADAR');
              return;
            }
            void api
              .acceptDriverOrder(candidate.id)
              .then((accepted) => {
                setActiveOrder(accepted);
                setHasActiveJob(true);
                setRoute('ACTIVE_ORDER');
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Mengambil Order', err.message || 'Order mungkin sudah diambil driver lain.');
                void syncDriverLive();
                setRoute('RADAR');
              });
          }}
          onReject={() => setRoute('RADAR')}
        />
      )}

      {route === 'ACTIVE_ORDER' && (
        <ActiveOrderScreen
          activeOrder={activeOrder}
          driverCoord={driverCoord}
          onBack={() => setRoute('RADAR')}
          onOpenEmergency={() => {
            setReturnRoute('ACTIVE_ORDER');
            setRoute('EMERGENCY');
          }}
          onOpenChat={() => setRoute('CHAT_PROOF')}
          onStartCall={() => void startOrderVoiceCall(activeOrder?.id)}
          onUpdateStep={async (nextStatus) => {
            if (!activeOrder) return;
            try {
              const updated = await api.updateDriverOrderStep(activeOrder.id, nextStatus);
              setActiveOrder(updated);
            } catch (err) {
              Alert.alert('Gagal Update Status', (err as Error).message || 'Coba lagi.');
            }
          }}
          onCompleteOrder={() => {
            if (!activeOrder) {
              setHasActiveJob(false);
              setRoute('RADAR');
              return;
            }
            void api
              .completeDriverOrder(activeOrder.id)
              .then(() => {
                setActiveOrder(null);
                setHasActiveJob(false);
                void syncDriverLive();
                Alert.alert(
                  'Order Selesai!',
                  'Pengantaran selesai tercatat di server & mutasi saldo driver diperbarui.',
                );
                setRoute('RADAR');
              })
              .catch((err: Error) => {
                Alert.alert(
                  'Gagal Menyelesaikan Order',
                  err.message || 'Pastikan saldo Deposit COD mencukupi dan status order sudah ON_DELIVERY.',
                );
              });
          }}
        />
      )}

      {route === 'CHAT_PROOF' && (
        <DriverChatProofScreen
          orderCode={activeOrder?.code}
          buyerName={activeOrder?.buyerName}
          paymentSummary={
            activeOrder
              ? `${activeOrder.paymentMethod === 'COD' ? 'COD' : 'Non-Tunai'} ${formatRp(activeOrder.breakdown.grandTotalRp)}`
              : 'Pengantaran Puro'
          }
          onBack={() => setRoute('ACTIVE_ORDER')}
          onStartCall={() => void startOrderVoiceCall(activeOrder?.id)}
          onFetchMessages={async () => {
            if (!activeOrder) return [];
            const msgs = await api.getOrderChat(activeOrder.id);
            return msgs.map((m) => ({
              id: m.id,
              sender: (m.senderRole === 'DRIVER' ? 'DRIVER' : 'BUYER') as 'DRIVER' | 'BUYER',
              text: m.body,
              imageUrl: m.imageUrl ?? undefined,
              isProofPhoto: Boolean(m.imageUrl),
              time: new Date(m.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
              read: true,
            }));
          }}
          onUploadPhoto={async (photo) => {
            const uploaded = await api.uploadChatPhoto({ scope: 'ORDER_CHAT', ...photo });
            return uploaded.url;
          }}
          onSendMessage={async (text, imageUrl) => {
            if (!activeOrder) return;
            await api.sendOrderChat(activeOrder.id, {
              body: text,
              imageUrl,
              senderRole: 'DRIVER',
            });
          }}
        />
      )}

      {route === 'WALLET' && (
        <DriverWalletScreen
          driverName={driverName}
          driverVehicle={driverVehicle}
          driverPlate={driverPlate}
          bankSummary={bankSummary}
          weeklyEarnRp={todayEarnRp}
          availableRp={availableRp}
          pendingRp={pendingRp}
          depositCodRp={depositCodRp}
          ledger={ledger}
          onOpenWithdraw={() => setRoute('WITHDRAW')}
          onOpenTopUp={() => setRoute('TOPUP_COD')}
          onOpenWeeklyDetail={() => setRoute('WEEKLY_DETAIL')}
        />
      )}

      {route === 'WITHDRAW' && (
        <DriverWithdrawScreen
          availableRp={availableRp}
          bankLabel={bankLabel}
          bankOwner={bankOwner}
          onBack={() => setRoute('WALLET')}
          onConfirmWithdraw={(amountRp) => {
            void api
              .requestDriverWithdraw(amountRp, `wd-d-${Date.now()}`)
              .then((res) => {
                setAvailableRp(res.wallet.availableBalanceRp);
                void syncDriverLive();
                Alert.alert(
                  'Withdraw Diajukan',
                  `${formatRp(amountRp)} masuk antrean transfer ke rekening bank terdaftar Anda.`,
                );
                setRoute('WALLET');
              })
              .catch((err: Error) => {
                Alert.alert(
                  'Withdraw Gagal',
                  err.message || 'Pastikan Saldo Siap Tarik mencukupi.',
                );
              });
          }}
        />
      )}

      {route === 'TOPUP_COD' && (
        <TopUpDepositScreen
          depositCodRp={depositCodRp}
          availableRp={availableRp}
          onBack={() => setRoute('WALLET')}
          onConfirmTopUp={(amountRp, source) => {
            void api
              .topUpDriverDeposit(amountRp, source, `tp-d-${Date.now()}`)
              .then((res) => {
                setAvailableRp(res.wallet.availableBalanceRp);
                setDepositCodRp(res.wallet.depositBalanceRp);
                void syncDriverLive();
                Alert.alert(
                  'Deposit COD Bertambah',
                  `Top-up ${formatRp(amountRp)} berhasil! Order COD siap diterima.`,
                );
                setRoute('WALLET');
              })
              .catch((err: Error) => {
                Alert.alert(
                  'Top-Up Deposit Gagal',
                  err.message || 'Gunakan transfer dari Saldo Tersedia (Available) yang mencukupi.',
                );
              });
          }}
        />
      )}

      {route === 'WEEKLY_DETAIL' && (
        <WeeklyEarningsDetailScreen trips={trips} onBack={() => setRoute('WALLET')} />
      )}

      {route === 'PROFILE' && (
        <DriverProfileScreen
          driverName={driverProfile?.name ?? currentUser?.fullName ?? 'Mitra PuroDriver'}
          driverVehicle={driverProfile?.vehicle ?? 'Motor Terdaftar'}
          driverPlate={driverProfile?.plate ?? 'AA'}
          driverRating={driverProfile?.rating ?? 4.9}
          trips={trips}
          onOpenAllTrips={() => setRoute('TRIP_HISTORY')}
          onOpenEmergency={() => {
            setReturnRoute('PROFILE');
            setRoute('EMERGENCY');
          }}
          onOpenPermissions={() => setRoute('PERMISSIONS')}
          onOpenPrivacy={() => setRoute('PRIVACY')}
          onOpenDeleteAccount={() => setRoute('DELETE_ACCOUNT')}
          onOpenLoginDemo={() => void clearDriverSession()}
        />
      )}

      {route === 'TRIP_HISTORY' && (
        <TripHistoryScreen trips={trips} onBack={() => setRoute('PROFILE')} />
      )}

      {route === 'EMERGENCY' && (
        <DriverEmergencySupportScreen
          activeOrderCode={activeOrder?.code}
          activeOrderRoute={
            activeOrder ? `${activeOrder.buyerName} · ${activeOrder.dropoffAddress}` : undefined
          }
          onBack={() => setRoute(returnRoute)}
          onSendEmergencyAlert={(reason) => {
            void api
              .createSupportTicket({
                orderId: activeOrder?.id,
                category: 'DRIVER_ISSUE',
                priority: 'URGENT',
                subject: `Darurat Driver: ${reason}`,
                description: `Laporan darurat dari PuroDriver (${driverCoord.lat.toFixed(5)}, ${driverCoord.lng.toFixed(5)}): ${reason}`,
              })
              .then(() => {
                setActiveIssue(reason);
                Alert.alert(
                  'Alert Darurat Terkirim',
                  `Tim Dispatch Purworejo menerima laporan "${reason}" dan segera menghubungi Anda.`,
                );
                setRoute(returnRoute);
              })
              .catch((err: Error) => {
                Alert.alert('Gagal Mengirim Alert', err.message || 'Coba hubungi Hotline CS.');
              });
          }}
        />
      )}

      {route === 'PERMISSIONS' && (
        <AppPermissionsScreen onBack={() => setRoute('PROFILE')} />
      )}

      {route === 'LOGIN' && (
        <LoginDriverScreen
          onLoginEmail={handleDriverLogin}
          onOpenRegister={() => setRoute('REGISTER_WIZARD')}
          loading={authLoading}
          error={authError}
        />
      )}

      {route === 'REGISTER_WIZARD' && (
        <DriverRegisterWizardScreen
          onBack={() => setRoute('LOGIN')}
          onSubmitted={() => setRoute('VERIFY_STATUS')}
        />
      )}

      {route === 'VERIFY_STATUS' && (
        <DriverVerificationStatusScreen
          driverName={driverName}
          driverVehicle={`${driverVehicle} ${driverPlate}`}
          bankLabel={bankLabel}
          onEnterRadar={() => setRoute(currentUser ? 'RADAR' : 'LOGIN')}
        />
      )}

      {route === 'PRIVACY' && (
        <DriverPrivacyScreen onBack={() => setRoute('PROFILE')} />
      )}

      {route === 'DELETE_ACCOUNT' && (
        <DriverDeleteAccountScreen
          availableRp={availableRp}
          onBack={() => setRoute('PROFILE')}
          onConfirmDelete={() => {
            void api
              .deleteMyAccount()
              .then(() => clearDriverSession())
              .catch((err: Error) => {
                Alert.alert('Gagal Menghapus Akun', err.message || 'Pastikan tidak ada order aktif & saldo Rp0.');
              });
          }}
        />
      )}
      </SoftyScreenTransition>

      {/* 3-Tab Bottom Navigation Bar — Stitch PuroDriver (Softy Tactile) */}
      {showBottomTabs && (
        <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {(
            [
              ['RADAR', 'Beranda', 'compass', 'compass-outline'],
              ['WALLET', 'Dompet', 'wallet', 'wallet-outline'],
              ['PROFILE', 'Bantuan & Profil', 'person', 'person-outline'],
            ] as const
          ).map(([key, label, activeIcon, idleIcon]) => {
            const active = route === key;
            return (
              <SoftyPressable key={key} style={styles.tabItem} scaleTo={0.92} onPress={() => setRoute(key)}>
                <Ionicons
                  name={active ? activeIcon : idleIcon}
                  size={21}
                  color={active ? t.colors.emeraldDark : t.colors.textMuted}
                />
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
        accentColor={t.colors.emeraldDark}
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
      <DriverAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.bg },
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
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 11, fontWeight: '600', color: t.colors.textMuted },
  tabLabelActive: { color: t.colors.emeraldDark, fontWeight: '800' },
});
