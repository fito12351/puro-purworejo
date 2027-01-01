import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createPuroApiClient, type ApiAuthUserDto } from '@puro/shared';
import {
  SoftyPressable,
  SoftyScreenTransition,
} from './components/SoftyMotion';
import {
  INITIAL_DRIVER_LEDGER,
  INITIAL_TRIPS,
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
  const [route, setRoute] = useState<Route>('LOGIN');
  const [returnRoute, setReturnRoute] = useState<Route>('RADAR');

  const [gpsDisclosureAccepted, setGpsDisclosureAccepted] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [hasActiveJob, setHasActiveJob] = useState(false);
  const [activeIssue, setActiveIssue] = useState<string | null>(null);

  const [todayTrips, setTodayTrips] = useState(0);
  const [todayEarnRp, setTodayEarnRp] = useState(0);
  const [availableRp, setAvailableRp] = useState(0);
  const [pendingRp, setPendingRp] = useState(0);
  const [depositCodRp, setDepositCodRp] = useState(0);

  const [ledger, setLedger] = useState<DriverLedgerEntry[]>([]);
  const [trips, setTrips] = useState<TripRecord[]>([]);

  const syncDriverLive = useCallback(async () => {
    try {
      const [profile, walletRes, ordersRes] = await Promise.all([
        api.getDriverProfile(),
        api.getDriverWallet(),
        api.getDriverOrders(),
      ]);
      setIsOnline(profile.isOnline);
      setTodayTrips(profile.tripsToday);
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
    void AsyncStorage.getItem(DRIVER_TOKEN_KEY)
      .then(async (saved) => {
        if (!saved) return;
        tokenRef.current = saved;
        const me = await api.getMe();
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
  }, [currentUser, syncDriverLive]);

  const handleDriverLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      if (!session.user.roles.includes('DRIVER') && !session.user.roles.includes('ADMIN')) {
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
    void api.setDriverAvailability(next).catch(() => {});
  };

  const showBottomTabs = route === 'RADAR' || route === 'WALLET' || route === 'PROFILE';
  const isDarkStatus =
    route === 'RADAR' ||
    route === 'AUTO_OFFER' ||
    route === 'PROFILE' ||
    route === 'LOGIN';

  return (
    <View style={styles.root}>
      <StatusBar style={isDarkStatus ? 'light' : 'dark'} />
      <SoftyScreenTransition routeKey={route}>

      {route === 'RADAR' && (
        <RadarHomeScreen
          isOnline={isOnline}
          todayTrips={todayTrips}
          todayEarnRp={todayEarnRp}
          depositCodRp={depositCodRp}
          hasActiveJob={hasActiveJob}
          activeIssue={activeIssue}
          onToggleOnline={handleToggleOnline}
          onSimulateOffer={() => setRoute('AUTO_OFFER')}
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
            setIsOnline(true);
            setRoute('RADAR');
          }}
          onSkip={() => setRoute('RADAR')}
        />
      )}

      {route === 'AUTO_OFFER' && (
        <AutoOfferOverlayScreen
          onAccept={() => {
            setHasActiveJob(true);
            setRoute('ACTIVE_ORDER');
          }}
          onReject={() => setRoute('RADAR')}
        />
      )}

      {route === 'ACTIVE_ORDER' && (
        <ActiveOrderScreen
          onBack={() => setRoute('RADAR')}
          onOpenEmergency={() => {
            setReturnRoute('ACTIVE_ORDER');
            setRoute('EMERGENCY');
          }}
          onOpenChat={() => setRoute('CHAT_PROOF')}
          onCompleteOrder={() => {
            setHasActiveJob(false);
            setTodayTrips((n) => n + 1);
            setTodayEarnRp((v) => v + 10800);
            setDepositCodRp((d) => Math.max(0, d - 3200));
            setLedger((prev) => [
              {
                id: `dl-${Date.now()}`,
                title: 'Potongan COD · PURO-0046',
                subtitle: '10% komisi + biaya layanan dipotong dari Deposit COD',
                amountRp: -3200,
                bucket: 'DEPOSIT',
              },
              ...prev,
            ]);
            setTrips((prev) => [
              {
                id: `tr-${Date.now()}`,
                service: 'PuroFood',
                timeLabel: 'Baru saja',
                route: 'Warung Bu Siti → Jl. Tentara Pelajar',
                meta: '3.4 km · COD Rp38.000 lunas',
                netEarningRp: 10800,
              },
              ...prev,
            ]);
            Alert.alert(
              'Order Selesai!',
              'Foto bukti serah terima tersimpan. Uang COD Rp38.000 diterima, potongan platform otomatis dipotong dari Deposit COD.',
            );
            setRoute('RADAR');
          }}
        />
      )}

      {route === 'CHAT_PROOF' && (
        <DriverChatProofScreen onBack={() => setRoute('ACTIVE_ORDER')} />
      )}

      {route === 'WALLET' && (
        <DriverWalletScreen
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
          onBack={() => setRoute('WALLET')}
          onConfirmWithdraw={(amountRp) => {
            setAvailableRp((a) => Math.max(0, a - amountRp));
            void api
              .requestDriverWithdraw(amountRp, `wd-d-${Date.now()}`, 'd-1')
              .then((res) => setAvailableRp(res.wallet.availableBalanceRp))
              .catch(() => {});
            setLedger((prev) => [
              {
                id: `wd-${Date.now()}`,
                title: 'Tarik Saldo ke BRI **** 4821',
                subtitle: 'Antrean transfer BI-FAST (Gratis)',
                amountRp: -amountRp,
                bucket: 'WITHDRAW',
              },
              ...prev,
            ]);
            Alert.alert(
              'Withdraw Diajukan',
              `${formatRp(amountRp)} masuk antrean transfer ke Bank BRI **** 4821.`,
            );
            setRoute('WALLET');
          }}
        />
      )}

      {route === 'TOPUP_COD' && (
        <TopUpDepositScreen
          depositCodRp={depositCodRp}
          availableRp={availableRp}
          onBack={() => setRoute('WALLET')}
          onConfirmTopUp={(amountRp, source) => {
            if (source === 'AVAILABLE') {
              setAvailableRp((a) => Math.max(0, a - amountRp));
            }
            setDepositCodRp((d) => d + amountRp);
            void api
              .topUpDriverDeposit(amountRp, source, `tp-d-${Date.now()}`, 'd-1')
              .then((res) => {
                setAvailableRp(res.wallet.availableBalanceRp);
                setDepositCodRp(res.wallet.depositBalanceRp);
              })
              .catch(() => {});
            setLedger((prev) => [
              {
                id: `tp-${Date.now()}`,
                title: `Top-Up Deposit COD (${source})`,
                subtitle: 'Saldo deposit COD bertambah otomatis',
                amountRp,
                bucket: 'DEPOSIT',
              },
              ...prev,
            ]);
            Alert.alert(
              'Deposit COD Bertambah',
              `Top-up ${formatRp(amountRp)} berhasil! Order COD siap diterima.`,
            );
            setRoute('WALLET');
          }}
        />
      )}

      {route === 'WEEKLY_DETAIL' && (
        <WeeklyEarningsDetailScreen onBack={() => setRoute('WALLET')} />
      )}

      {route === 'PROFILE' && (
        <DriverProfileScreen
          trips={trips}
          onOpenAllTrips={() => setRoute('TRIP_HISTORY')}
          onOpenEmergency={() => {
            setReturnRoute('PROFILE');
            setRoute('EMERGENCY');
          }}
          onOpenPermissions={() => setRoute('PERMISSIONS')}
          onOpenPrivacy={() => setRoute('PRIVACY')}
          onOpenDeleteAccount={() => setRoute('DELETE_ACCOUNT')}
          onOpenLoginDemo={() => setRoute('LOGIN')}
        />
      )}

      {route === 'TRIP_HISTORY' && (
        <TripHistoryScreen trips={trips} onBack={() => setRoute('PROFILE')} />
      )}

      {route === 'EMERGENCY' && (
        <DriverEmergencySupportScreen
          onBack={() => setRoute(returnRoute)}
          onSendEmergencyAlert={(reason) => {
            setActiveIssue(reason);
            Alert.alert(
              'Alert Darurat Terkirim',
              `Tim Dispatch Purworejo menerima laporan "${reason}" dan segera menghubungi Anda (< 2 menit).`,
            );
            setRoute(returnRoute);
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
        <DriverVerificationStatusScreen onEnterRadar={() => setRoute('RADAR')} />
      )}

      {route === 'PRIVACY' && (
        <DriverPrivacyScreen onBack={() => setRoute('PROFILE')} />
      )}

      {route === 'DELETE_ACCOUNT' && (
        <DriverDeleteAccountScreen
          availableRp={availableRp}
          onBack={() => setRoute('PROFILE')}
          onConfirmDelete={() => {
            void api.deleteMyAccount().catch(() => {});
            void AsyncStorage.removeItem(DRIVER_TOKEN_KEY);
            tokenRef.current = null;
            setCurrentUser(null);
            setRoute('LOGIN');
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
