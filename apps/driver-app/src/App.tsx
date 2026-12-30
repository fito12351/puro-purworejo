import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createPuroApiClient } from '@puro/shared';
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

function DriverAppShell() {
  const insets = useSafeAreaInsets();
  const api = useMemo(
    () =>
      createPuroApiClient({
        baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000',
      }),
    [],
  );
  const [route, setRoute] = useState<Route>('RADAR');
  const [returnRoute, setReturnRoute] = useState<Route>('RADAR');

  const [gpsDisclosureAccepted, setGpsDisclosureAccepted] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [hasActiveJob, setHasActiveJob] = useState(false);
  const [activeIssue, setActiveIssue] = useState<string | null>(null);

  const [todayTrips, setTodayTrips] = useState(9);
  const [todayEarnRp, setTodayEarnRp] = useState(98400);
  const [availableRp, setAvailableRp] = useState(144000);
  const [pendingRp, setPendingRp] = useState(57600);
  const [depositCodRp, setDepositCodRp] = useState(42000);

  useEffect(() => {
    void api
      .getDriverWallet('d-1')
      .then((res) => {
        setAvailableRp(res.wallet.availableBalanceRp);
        setPendingRp(res.wallet.pendingBalanceRp);
        setDepositCodRp(res.wallet.depositBalanceRp);
      })
      .catch(() => {
        // Offline sandbox fallback
      });
  }, [api]);

  const [ledger, setLedger] = useState<DriverLedgerEntry[]>(INITIAL_DRIVER_LEDGER);
  const [trips, setTrips] = useState<TripRecord[]>(INITIAL_TRIPS);

  const handleToggleOnline = () => {
    if (!isOnline && !gpsDisclosureAccepted) {
      setRoute('GPS_DISCLOSURE');
      return;
    }
    const next = !isOnline;
    setIsOnline(next);
    void api.setDriverAvailability(next, 'd-1').catch(() => {});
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
          onLoginSuccess={() => setRoute('RADAR')}
          onOpenRegister={() => setRoute('REGISTER_WIZARD')}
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
          onConfirmDelete={() => setRoute('LOGIN')}
        />
      )}

      {/* 3-Tab Bottom Navigation Bar — Stitch PuroDriver */}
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
              <Pressable key={key} style={styles.tabItem} onPress={() => setRoute(key)}>
                <Ionicons
                  name={active ? activeIcon : idleIcon}
                  size={21}
                  color={active ? t.colors.emeraldDark : t.colors.textMuted}
                />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
              </Pressable>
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
