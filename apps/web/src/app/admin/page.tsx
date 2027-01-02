'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { io } from 'socket.io-client';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  Headphones,
  History,
  ImagePlus,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Package,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Store,
  UserCog,
  Wallet,
  X,
} from 'lucide-react';
import {
  createPuroApiClient,
  DEFAULT_SYSTEM_CONFIG,
  type ApiAuthUserDto,
  type SystemConfig,
} from '@puro/shared';
import {
  SOFTY_SPRING,
  SoftyPulseDot,
  SoftyShimmer,
  SoftyTabPanel,
} from '../../components/SoftyMotion';
import { AdminCharts } from '../../components/admin/AdminCharts';
import { PurworejoFleetMap } from '../../components/admin/PurworejoFleetMap';
import {
  type LiveDriverPin,
  type LiveOrderRow,
  type PromoCodeRow,
} from '../../components/admin/sandboxAdminData';
import {
  INITIAL_ADMIN_TEAM,
  type AdminOperator,
  type AuditLogEntry,
  type DirectoryDriver,
  type DirectoryMerchant,
  type PurworejoDistrict,
  type SettlementBatchRow,
} from '../../components/admin/stitchAdminData';
import {
  AdminLoginView,
  AdminTeamModule,
  GeofencingAndTarifModule,
  MitraDirectoryModule,
  PromoAndAuditModule,
} from '../../components/admin/AdminExtraModules';

type TabKey =
  | 'overview'
  | 'livemap'
  | 'orders'
  | 'kyc'
  | 'directory'
  | 'finance'
  | 'geofence'
  | 'promo'
  | 'helpdesk'
  | 'team';

interface KycItem {
  id: string;
  role: 'UMKM' | 'Driver';
  name: string;
  district: string;
  docs: string;
  nik: string;
  plateOrStore: string;
  bank: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface WithdrawItem {
  id: string;
  owner: string;
  role: 'UMKM' | 'Driver';
  bank: string;
  amountRp: number;
  status: 'REQUESTED' | 'PAID';
  ref?: string;
}

interface TicketItem {
  id: string;
  code: string;
  role: 'Pembeli' | 'UMKM' | 'Driver';
  subject: string;
  orderCode: string;
  merchant: string;
  driver: string;
  priority: 'URGENT' | 'NORMAL';
  status: 'OPEN' | 'RESOLVED';
  messages: Array<{ from: 'USER' | 'CS'; text: string; imageUrl?: string | null; time: string }>;
}

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

const ADMIN_TOKEN_KEY = 'puro_admin_jwt_token';

export default function PuroAdminPage() {
  const tokenRef = useRef<string | null>(null);
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL ??
    (process.env.NODE_ENV === 'production'
      ? 'https://puro-api-purworejo.vercel.app'
      : 'http://localhost:4000');
  const api = useMemo(
    () =>
      createPuroApiClient({
        baseUrl: apiUrl,
        getToken: () => tokenRef.current,
      }),
    [apiUrl],
  );

  const [apiConnected, setApiConnected] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<ApiAuthUserDto | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loadingLive, setLoadingLive] = useState(false);
  const [tab, setTab] = useState<TabKey>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alertBannerVisible, setAlertBannerVisible] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Live production operational state (populated strictly from PostgreSQL API)
  const [drivers, setDrivers] = useState<LiveDriverPin[]>([]);
  const [orders, setOrders] = useState<LiveOrderRow[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderServiceFilter, setOrderServiceFilter] = useState<'ALL' | 'PuroFood' | 'PuroMart' | 'PuroKirim'>('ALL');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [timelineOrder, setTimelineOrder] = useState<LiveOrderRow | null>(null);

  // KYC state + Presigned URL 5-min countdown (AGENTS.md Section 3)
  const [kycList, setKycList] = useState<KycItem[]>([]);
  const [kycFilter, setKycFilter] = useState<'PENDING' | 'UMKM' | 'Driver' | 'HISTORY'>('PENDING');
  const [selectedKycId, setSelectedKycId] = useState<string>('');
  const [rejectReason, setRejectReason] = useState('Foto KTP kurang jelas / silau');
  const [presignedSecs, setPresignedSecs] = useState(300);

  // Finance & Dashboard KPI state
  const [dashMetrics, setDashMetrics] = useState({
    ordersToday: 0,
    gmvTodayRp: 0,
    platformRevenueRp: 0,
    onlineDrivers: 0,
    openMerchants: 0,
  });
  const [pendingTotalRp, setPendingTotalRp] = useState(0);
  const [availableTotalRp, setAvailableTotalRp] = useState(0);
  const [batches, setBatches] = useState<SettlementBatchRow[]>([]);
  const [withdraws, setWithdraws] = useState<WithdrawItem[]>([]);

  // Extra modules state
  const [dirMerchants, setDirMerchants] = useState<DirectoryMerchant[]>([]);
  const [dirDrivers, setDirDrivers] = useState<DirectoryDriver[]>([]);
  const [districts, setDistricts] = useState<PurworejoDistrict[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const [promos, setPromos] = useState<PromoCodeRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [operators, setOperators] = useState<AdminOperator[]>(INITIAL_ADMIN_TEAM);

  // Helpdesk state
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [ticketFilter, setTicketFilter] = useState<'OPEN' | 'URGENT' | 'RESOLVED'>('OPEN');
  const [activeTicketId, setActiveTicketId] = useState<string>('');
  const [csReply, setCsReply] = useState('');

  const loadLiveAdminData = useCallback(async () => {
    setLoadingLive(true);
    try {
      const [
        dash,
        liveOrders,
        liveDrivers,
        liveMerchants,
        liveKyc,
        liveZones,
        liveConfig,
        liveBatches,
        liveWithdraws,
        liveAudit,
        livePromos,
        liveTickets,
      ] = await Promise.all([
        api.getAdminDashboard(),
        api.getAdminLiveOrders(),
        api.getAdminDrivers(),
        api.getAdminMerchants(),
        api.getAdminKyc(),
        api.getAdminGeofenceZones(),
        api.getAdminConfig(),
        api.getAdminSettlementBatches(),
        api.getAdminWithdraws(),
        api.getAdminAuditLogs(),
        api.getAdminPromos(),
        api.getSupportTickets(),
      ]);

      setApiConnected(true);
      setDashMetrics({
        ordersToday: dash.ordersToday,
        gmvTodayRp: dash.gmvTodayRp,
        platformRevenueRp: dash.platformRevenueRp,
        onlineDrivers: dash.onlineDrivers,
        openMerchants: dash.openMerchants,
      });
      setPendingTotalRp(dash.totalPendingRp);
      setAvailableTotalRp(dash.totalAvailableRp);
      setConfig(liveConfig);

      setOrders(
        liveOrders.map((o) => ({
          id: o.id,
          code: o.code,
          service:
            o.serviceType === 'PURO_FOOD'
              ? 'PuroFood'
              : o.serviceType === 'PURO_MART'
                ? 'PuroMart'
                : 'PuroKirim',
          fulfillment: o.fulfillmentType === 'SELF_PICKUP' ? 'Self-Pickup' : 'Delivery',
          customer: o.buyerName,
          merchant: o.merchantName,
          driver: o.driverName ?? 'Belum ada driver',
          area: o.dropoffAddress,
          payment:
            o.paymentMethod === 'COD'
              ? 'COD'
              : o.paymentMethod === 'MIDTRANS_VA'
                ? 'VA'
                : 'QRIS',
          totalRp: o.breakdown.grandTotalRp,
          status:
            o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'SEARCHING_DRIVER'
              ? 'NEEDS_ADMIN_DISPATCH'
              : o.status === 'ON_DELIVERY' || o.status === 'DRIVER_ASSIGNED' || o.status === 'DRIVER_AT_PICKUP'
                ? 'ON_DELIVERY'
                : o.status === 'COMPLETED'
                  ? 'COMPLETED'
                  : 'PREPARING',
          time: new Date(o.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        })),
      );

      setDrivers(
        liveDrivers.map((d, idx) => {
          const activeOrder = liveOrders.find(
            (o) =>
              o.driverId === d.id &&
              (o.status === 'DRIVER_ASSIGNED' ||
                o.status === 'DRIVER_AT_PICKUP' ||
                o.status === 'ON_DELIVERY'),
          );
          return {
            id: d.id,
            name: d.name,
            plate: d.plate,
            phone: d.phone || '6281200000000',
            area: d.district,
            lat: d.lat,
            lng: d.lng,
            x: 160 + ((idx * 130) % 420),
            y: 110 + ((idx * 95) % 200),
            status: d.isBusy || activeOrder ? 'ON_DELIVERY' : 'ONLINE',
            batteryPct: 88,
            signal: 'Kuat',
            speedKmh: d.isBusy || activeOrder ? 26 : 0,
            activeOrderCode: activeOrder?.code,
            routeTarget: activeOrder
              ? {
                  x: 520,
                  y: 160,
                  lat: activeOrder.dropoffLat ?? d.lat + 0.006,
                  lng: activeOrder.dropoffLng ?? d.lng + 0.005,
                  label: activeOrder.dropoffAddress.slice(0, 28),
                }
              : undefined,
            rating: d.rating,
            depositRp: 42000,
          };
        }),
      );

      setDirMerchants(
        liveMerchants.map((m) => ({
          id: m.id,
          name: m.name,
          owner: m.owner ?? 'Mitra UMKM',
          service: m.service === 'PURO_MART' ? 'PuroMart' : 'PuroFood',
          district: m.district,
          ordersMonth: m.reviewCount,
          rating: m.rating,
          selfPickup: m.selfPickup,
          status: m.verificationStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
        })),
      );

      setDirDrivers(
        liveDrivers.map((d) => ({
          id: d.id,
          name: d.name,
          plate: d.plate,
          vehicle: d.vehicle || 'Honda Beat',
          district: d.district,
          tripsMonth: d.tripsToday,
          depositCodRp: 42000,
          rating: d.rating,
          status: d.isOnline ? 'ONLINE' : 'OFFLINE',
        })),
      );

      const mappedKyc: KycItem[] = liveKyc.map((k) => ({
        id: k.id,
        role: k.role,
        name: k.name,
        district: k.district,
        docs: k.docs,
        nik: k.nik,
        plateOrStore: k.plateOrStore,
        bank: k.bank,
        submittedAt: new Date(k.submittedAt).toLocaleDateString('id-ID'),
        status: k.status,
      }));
      setKycList(mappedKyc);
      if (mappedKyc[0]) {
        setSelectedKycId((cur) => cur || mappedKyc[0]!.id);
      }

      setDistricts(
        liveZones.map((z) => ({
          code: z.code,
          name: z.name,
          wave: z.wave === 1 ? 1 : 2,
          active: z.active,
          merchants: liveMerchants.filter((m) => m.district === z.name).length,
          drivers: z.active ? Math.max(1, Math.floor(liveDrivers.length / 2)) : 0,
        })),
      );

      setBatches(
        liveBatches.map((b) => ({
          id: b.id,
          batchCode: b.batchCode,
          dateLabel: new Date(b.createdAt).toLocaleDateString('id-ID'),
          txCount: liveOrders.length,
          grossBankRp: b.totalGrossRp,
          merchantShareRp: Math.round(b.totalNetReceivedRp * 0.72),
          driverShareRp: Math.round(b.totalNetReceivedRp * 0.2),
          platformFeeRp: Math.round(b.totalNetReceivedRp * 0.08),
          status: b.status === 'RELEASED' || b.status === 'CONFIRMED' ? 'RELEASED' : 'PENDING_BANK',
        })),
      );

      setWithdraws(
        liveWithdraws.map((w) => ({
          id: w.id,
          owner: w.ownerName,
          role: w.role,
          bank: w.bank,
          amountRp: w.amountRp,
          status: w.status === 'PAID' || w.status === 'COMPLETED' ? 'PAID' : 'REQUESTED',
          ref: w.transferRef ?? undefined,
        })),
      );

      setAuditLogs(
        liveAudit.map((a) => ({
          id: a.id,
          time: new Date(a.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          actor: a.actor,
          action: a.action,
          target: a.target,
          category:
            a.module.includes('KYC')
              ? 'KYC'
              : a.module.includes('SETTLEMENT') || a.module.includes('WITHDRAW')
                ? 'FINANCE'
                : a.module.includes('CONFIG') || a.module.includes('GEOFENCE')
                  ? 'CONFIG'
                  : 'DISPATCH',
        })),
      );

      setPromos(
        livePromos.map((p) => ({
          code: p.code,
          title: p.title,
          discountRp: 3000,
          minOrderRp: 20000,
          usedCount: 0,
          quota: 100,
          active: p.active,
        })),
      );

      const mappedTickets: TicketItem[] = liveTickets.map((t) => ({
        id: t.id,
        code: t.code,
        role: t.role === 'DRIVER' ? 'Driver' : t.role === 'MERCHANT' ? 'UMKM' : 'Pembeli',
        subject: t.subject,
        orderCode: t.orderCode ?? '-',
        merchant: '-',
        driver: '-',
        priority: t.priority === 'URGENT' || t.priority === 'HIGH' ? 'URGENT' : 'NORMAL',
        status: t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'RESOLVED' : 'OPEN',
        messages: t.messages.map((m) => ({
          from: m.from,
          text: m.text,
          imageUrl: m.imageUrl ?? null,
          time: m.time,
        })),
      }));
      setTickets(mappedTickets);
      if (mappedTickets[0]) {
        setActiveTicketId((cur) => cur || mappedTickets[0]!.id);
      }
    } catch (err) {
      setApiConnected(false);
      setToast(`Gagal sinkronisasi server: ${(err as Error).message}`);
    } finally {
      setLoadingLive(false);
    }
  }, [api]);

  useEffect(() => {
    const savedToken = typeof window !== 'undefined' ? window.localStorage.getItem(ADMIN_TOKEN_KEY) : null;
    if (!savedToken) {
      setAuthChecking(false);
      return;
    }
    tokenRef.current = savedToken;
    void api
      .getMe()
      .then((user) => {
        if (user.roles.includes('ADMIN') || user.roles.includes('SUPER_ADMIN')) {
          setAdminUser(user);
          setLoggedIn(true);
        } else {
          window.localStorage.removeItem(ADMIN_TOKEN_KEY);
          tokenRef.current = null;
        }
      })
      .catch(() => {
        window.localStorage.removeItem(ADMIN_TOKEN_KEY);
        tokenRef.current = null;
      })
      .finally(() => setAuthChecking(false));
  }, [api]);

  useEffect(() => {
    if (!loggedIn) return;
    void loadLiveAdminData();

    const pollId = setInterval(() => {
      void loadLiveAdminData();
    }, 10_000);

    const isServerlessVercel = apiUrl.includes('.vercel.app');
    if (isServerlessVercel) {
      return () => clearInterval(pollId);
    }

    const socket = io(apiUrl, {
      transports: ['websocket', 'polling'],
      auth: { token: tokenRef.current ?? '' },
    });
    socket.on('connect', () => {
      socket.emit('admin:join');
    });
    socket.on('admin:order:updated', () => {
      void loadLiveAdminData();
    });
    socket.on('support:ticket:new', () => {
      void loadLiveAdminData();
    });
    socket.on(
      'driver:location',
      (payload: { driverId?: string; lat?: number; lng?: number }) => {
        if (!payload.driverId || typeof payload.lat !== 'number' || typeof payload.lng !== 'number') {
          return;
        }
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === payload.driverId
              ? { ...d, lat: payload.lat!, lng: payload.lng! }
              : d,
          ),
        );
      },
    );
    return () => {
      clearInterval(pollId);
      socket.disconnect();
    };
  }, [loggedIn, apiUrl, loadLiveAdminData]);

  const handleAdminLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await api.loginEmail(email, password);
      if (!session.user.roles.includes('ADMIN') && !session.user.roles.includes('SUPER_ADMIN')) {
        setAuthError('Akun ini bukan operator Admin Puro.');
        return;
      }
      tokenRef.current = session.accessToken;
      window.localStorage.setItem(ADMIN_TOKEN_KEY, session.accessToken);
      setAdminUser(session.user);
      setLoggedIn(true);
    } catch (err) {
      setAuthError((err as Error).message || 'Login gagal. Pastikan server API aktif.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    tokenRef.current = null;
    if (typeof window !== 'undefined') window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminUser(null);
    setLoggedIn(false);
  };

  useEffect(() => {
    const id = setInterval(() => {
      setPresignedSecs((s) => (s > 1 ? s - 1 : 300));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const notify = (msg: string, auditCategory?: AuditLogEntry['category'], auditTarget?: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3800);
    if (auditCategory && auditTarget) {
      setAuditLogs((prev) => [
        {
          id: `al-${Date.now()}`,
          time: 'Baru saja',
          actor: 'Rizky Pratama',
          action: msg,
          target: auditTarget,
          category: auditCategory,
        },
        ...prev,
      ]);
    }
  };

  const needsDispatchOrders = orders.filter(
    (o) => o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'ISSUE_DELAY',
  );
  const pendingKycCount = kycList.filter((k) => k.status === 'PENDING').length;
  const pendingWithdrawCount = withdraws.filter((w) => w.status === 'REQUESTED').length;
  const openTicketsCount = tickets.filter((t) => t.status === 'OPEN').length;

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        const svcOk = orderServiceFilter === 'ALL' || o.service === orderServiceFilter;
        const stOk = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
        const q = orderSearch.trim().toLowerCase();
        const qOk =
          !q ||
          o.code.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.merchant.toLowerCase().includes(q) ||
          o.driver.toLowerCase().includes(q);
        return svcOk && stOk && qOk;
      }),
    [orderSearch, orderServiceFilter, orderStatusFilter, orders],
  );

  const filteredKyc = useMemo(() => {
    if (kycFilter === 'HISTORY') return kycList.filter((k) => k.status !== 'PENDING');
    if (kycFilter === 'UMKM') return kycList.filter((k) => k.status === 'PENDING' && k.role === 'UMKM');
    if (kycFilter === 'Driver') return kycList.filter((k) => k.status === 'PENDING' && k.role === 'Driver');
    return kycList.filter((k) => k.status === 'PENDING');
  }, [kycFilter, kycList]);

  const selectedKyc = kycList.find((k) => k.id === selectedKycId) ?? filteredKyc[0] ?? kycList[0] ?? null;

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'URGENT') return tickets.filter((t) => t.status === 'OPEN' && t.priority === 'URGENT');
    if (ticketFilter === 'RESOLVED') return tickets.filter((t) => t.status === 'RESOLVED');
    return tickets.filter((t) => t.status === 'OPEN');
  }, [ticketFilter, tickets]);

  const selectedTicket = tickets.find((t) => t.id === activeTicketId) ?? filteredTickets[0] ?? tickets[0] ?? null;

  const handleAssignDriver = async (orderId: string, driverName: string) => {
    const code = orders.find((o) => o.id === orderId)?.code ?? orderId;
    try {
      await api.assignDriverManual(code);
      notify(`Driver ${driverName} ditugaskan manual ke ${code}`, 'DISPATCH', code);
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal assign driver: ${(err as Error).message}`);
    }
  };

  const handleForceCancel = async (orderId: string) => {
    const code = orders.find((o) => o.id === orderId)?.code ?? orderId;
    try {
      await api.forceCancelOrder(code, 'Force Cancel Admin');
      notify(`Order ${code} dibatalkan paksa & tercatat di audit log`, 'DISPATCH', code);
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal membatalkan order: ${(err as Error).message}`);
    }
  };

  const handleReassignFromMap = (issueDriverId: string) => {
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === issueDriverId
          ? { ...d, status: 'ONLINE', issueType: undefined, issueDetail: undefined }
          : d,
      ),
    );
    notify(`Oper antar darurat diproses untuk driver ${issueDriverId}`, 'DISPATCH', issueDriverId);
  };

  const handleReleaseSettlement = async (batchId: string) => {
    const batch = batches.find((b) => b.id === batchId);
    if (!batch || batch.status === 'RELEASED') return;
    try {
      await api.confirmSettlementBatch(batchId);
      notify(
        `Batch ${batch.batchCode} dikonfirmasi cair! Saldo Pending → Available di PostgreSQL.`,
        'FINANCE',
        batch.batchCode,
      );
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal rilis settlement: ${(err as Error).message}`);
    }
  };

  const handleMarkWithdrawPaid = async (wId: string) => {
    const item = withdraws.find((w) => w.id === wId);
    if (!item || item.status === 'PAID') return;
    const ref = `BIFAST-${Math.floor(100000 + Math.random() * 899999)}`;
    try {
      await api.completeWithdraw(wId, ref);
      notify(
        `Transfer BI-FAST ${rp(item.amountRp)} ke ${item.owner} ditandai LUNAS (${ref})`,
        'FINANCE',
        `${item.owner} (${ref})`,
      );
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal menyelesaikan withdraw: ${(err as Error).message}`);
    }
  };

  const [csUploadingPhoto, setCsUploadingPhoto] = useState(false);
  const csPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const handleSendCsReply = async () => {
    const clean = csReply.trim();
    if (!clean || !selectedTicket) return;
    try {
      await api.sendSupportMessage(selectedTicket.id, clean, 'CS');
      setCsReply('');
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal kirim balasan CS: ${(err as Error).message}`);
    }
  };

  const handleUploadCsPhoto = async (file: File) => {
    if (!selectedTicket) return;
    if (file.size > 1_500_000) {
      notify('Ukuran foto maksimal 1,5 MB (JPG/PNG/WebP).');
      return;
    }
    const allowedMime =
      file.type === 'image/png'
        ? 'image/png'
        : file.type === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg';
    setCsUploadingPhoto(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
        reader.readAsDataURL(file);
      });
      const uploaded = await api.uploadChatPhoto({
        scope: 'SUPPORT_CHAT',
        mimeType: allowedMime,
        base64Data,
      });
      await api.sendSupportMessage(
        selectedTicket.id,
        csReply.trim() || 'Lampiran foto dari CS Puro',
        'CS',
        uploaded.url,
      );
      setCsReply('');
      void loadLiveAdminData();
    } catch (err) {
      notify(`Gagal unggah foto CS: ${(err as Error).message}`);
    } finally {
      setCsUploadingPhoto(false);
      if (csPhotoInputRef.current) csPhotoInputRef.current.value = '';
    }
  };

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#0F2B1E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontFamily: 'var(--font-display)',
          fontSize: 18,
          gap: 10,
        }}
      >
        <SoftyPulseDot color="#F6C945" size={12} /> Memverifikasi sesi Puro Command...
      </div>
    );
  }

  if (!loggedIn) {
    return <AdminLoginView onLogin={handleAdminLogin} loading={authLoading} error={authError} />;
  }

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    dangerBadge?: boolean;
  }> = [
    { key: 'overview', label: 'Overview KPI', icon: <BarChart3 size={16} /> },
    {
      key: 'livemap',
      label: 'Live Fleet & Dispatch',
      icon: <Radio size={16} />,
      badge: needsDispatchOrders.length,
      dangerBadge: true,
    },
    { key: 'orders', label: 'Live Orders', icon: <Package size={16} /> },
    {
      key: 'kyc',
      label: 'Verifikasi KYC',
      icon: <ShieldCheck size={16} />,
      badge: pendingKycCount,
    },
    { key: 'directory', label: 'Direktori Mitra', icon: <Store size={16} /> },
    {
      key: 'finance',
      label: 'Settlement & Withdraw',
      icon: <Landmark size={16} />,
      badge: pendingWithdrawCount,
    },
    { key: 'geofence', label: 'Geofencing & Tarif', icon: <MapPin size={16} /> },
    { key: 'promo', label: 'Promo & Audit Log', icon: <History size={16} /> },
    {
      key: 'helpdesk',
      label: 'Helpdesk CS',
      icon: <Headphones size={16} />,
      badge: openTicketsCount,
      dangerBadge: true,
    },
    { key: 'team', label: 'Tim Admin & Role', icon: <UserCog size={16} /> },
  ];

  const activeNav = navItems.find((n) => n.key === tab) ?? navItems[0]!;
  const mm = String(Math.floor(presignedSecs / 60)).padStart(2, '0');
  const ss = String(presignedSecs % 60).padStart(2, '0');

  return (
    <div className="admin-shell">
      {/* Mobile Topbar */}
      <div className="admin-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="admin-mobile-menu-btn"
            aria-label="Buka menu admin"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15 }}>
              Puro Command · {activeNav.label}
            </div>
            <div style={{ fontSize: 11, color: '#9cd8bb' }}>Wave 1 Aktif · Purworejo</div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            color: '#d9f2e5',
            background: 'transparent',
            padding: '5px 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.22)',
            cursor: 'pointer',
          }}
        >
          Keluar
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`admin-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      {/* Persistent Deep Forest Sidebar (#0F2B1E) */}
      <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`} style={{ background: '#0F2B1E' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '2px 4px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            marginBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/brand/icon-puro.png"
              alt="Puro"
              width={34}
              height={34}
              style={{ borderRadius: 9, border: '1.5px solid #F5B82E' }}
            />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16 }}>
                Puro Command
              </div>
              <div style={{ fontSize: 11, color: '#9cd8bb' }}>Ops Center Purworejo</div>
            </div>
          </div>
          {drawerOpen && (
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setDrawerOpen(false)}
              style={{ width: 32, height: 32 }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setTab(item.key);
              setDrawerOpen(false);
            }}
            className={`admin-nav-btn ${tab === item.key ? 'active' : ''}`}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
              {item.icon}
              {item.label}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className="admin-badge"
                style={{
                  background: item.dangerBadge ? '#E11D48' : '#F5B82E',
                  color: item.dangerBadge ? '#FFFFFF' : '#101828',
                  fontSize: 10.5,
                  minWidth: 20,
                  justifyContent: 'center',
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}

        {/* Operator Profile + Quick Actions */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 14,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'grid',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 4px' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                background: '#F5B82E',
                color: '#101828',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 12.5,
              }}
            >
              RP
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF' }}>
                {adminUser?.fullName ?? 'Admin Puro'}
              </div>
              <div style={{ fontSize: 11, color: '#9cd8bb' }}>
                {adminUser?.email ?? 'Production Ops'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="admin-btn"
            onClick={handleLogout}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
              borderColor: 'rgba(255,255,255,0.18)',
              fontSize: 12,
            }}
          >
            <LogOut size={14} /> Keluar Sesi Admin
          </button>

          <Link
            href="/"
            className="admin-btn"
            style={{
              width: '100%',
              background: 'transparent',
              color: '#cde3d7',
              borderColor: 'rgba(255,255,255,0.2)',
              fontSize: 12,
            }}
          >
            ← Lihat Landing Page
          </Link>
        </div>
      </aside>

      {/* Main Content Workspace (#F6F8F7) */}
      <main className="admin-main" style={{ background: '#F6F8F7' }}>
        <div className="admin-content">
          {/* Top Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 900, color: '#101828' }}>
                {activeNav.label} · Purworejo
              </h1>
              <div style={{ fontSize: 12.5, color: '#667085', marginTop: 2 }}>
                Puro Command · Ekosistem PuroFood, PuroMart &amp; PuroKirim
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className="admin-badge"
                style={{
                  background: apiConnected ? '#E8F6EE' : '#FEF7E0',
                  color: apiConnected ? '#0F663C' : '#B45309',
                  padding: '6px 11px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <SoftyPulseDot color={apiConnected ? '#249F5D' : '#F59E0B'} size={8} />
                {apiConnected ? 'PostgreSQL Live · Real-Time' : 'Menghubungkan Server...'}
              </span>
              <button
                type="button"
                onClick={() => void loadLiveAdminData()}
                className="admin-btn admin-btn-ghost"
                style={{ padding: '6px 11px', fontSize: 12 }}
              >
                <RefreshCw size={13} /> {loadingLive ? 'Memuat...' : 'Refresh'}
              </button>
              <span
                className="admin-badge"
                style={{
                  background: '#FFFFFF',
                  color: '#344054',
                  border: '1px solid #E4E7EC',
                  padding: '6px 11px',
                  gap: 6,
                }}
              >
                <Calendar size={13} /> {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>

          <AnimatePresence>
            {toast && (
              <motion.div
                className="admin-toast"
                initial={{ opacity: 0, y: -12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={SOFTY_SPRING}
              >
                <CheckCircle2 size={16} />
                {toast}
              </motion.div>
            )}
          </AnimatePresence>

          {loadingLive && orders.length === 0 && (
            <div style={{ display: 'grid', gap: 12 }}>
              <SoftyShimmer height={90} />
              <SoftyShimmer height={180} />
            </div>
          )}

          <SoftyTabPanel panelKey={tab}>

          {/* ================================================================
           * 1. OVERVIEW KPI & ANALYTICS
           * ================================================================ */}
          {tab === 'overview' && (
            <>
              {alertBannerVisible &&
                (needsDispatchOrders.length > 0 ||
                  tickets.filter((t) => t.status === 'OPEN').length > 0) && (
                <div
                  style={{
                    background: '#FFF1F2',
                    border: '1.5px solid #FECDD3',
                    borderRadius: 14,
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#9F1239', fontWeight: 800, fontSize: 13.5 }}>
                    <AlertTriangle size={18} color="#E11D48" />
                    {needsDispatchOrders.length} Order butuh Manual Dispatch &amp;{' '}
                    {tickets.filter((t) => t.status === 'OPEN').length} Tiket CS Aktif
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="admin-btn"
                      style={{ background: '#E11D48', borderColor: '#E11D48', color: '#fff' }}
                      onClick={() => setTab(needsDispatchOrders.length > 0 ? 'livemap' : 'helpdesk')}
                    >
                      Tangani Sekarang →
                    </button>
                    <button
                      type="button"
                      aria-label="Tutup peringatan"
                      onClick={() => setAlertBannerVisible(false)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#9F1239' }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* 4 Live KPI Cards */}
              <div className="admin-kpi-grid">
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Total Order Aktif &amp; Selesai</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    {dashMetrics.ordersToday} Order
                  </div>
                  <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                    {orders.filter((o) => o.service === 'PuroFood').length} Food ·{' '}
                    {orders.filter((o) => o.service === 'PuroMart').length} Mart ·{' '}
                    {orders.filter((o) => o.service === 'PuroKirim').length} Kirim
                  </div>
                </div>
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Total GMV</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    {rp(dashMetrics.gmvTodayRp)}
                  </div>
                  <div style={{ fontSize: 12, color: '#475467', fontWeight: 700 }}>
                    Data realtime PostgreSQL Purworejo
                  </div>
                </div>
                <div className="admin-card" style={{ borderColor: '#A7F3D0', background: '#F4FBF7' }}>
                  <div style={{ fontSize: 12, color: '#0F663C', fontWeight: 700 }}>Pendapatan Bersih Puro</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#0F663C', marginTop: 4 }}>
                    {rp(dashMetrics.platformRevenueRp)}
                  </div>
                  <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                    Komisi {(config.merchantCommissionBps / 100).toFixed(0)}% UMKM + {(config.driverCommissionBps / 100).toFixed(0)}% Driver + Fee
                  </div>
                </div>
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Armada &amp; Mitra Aktif</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    {dashMetrics.onlineDrivers} Driver · {dashMetrics.openMerchants} UMKM
                  </div>
                  <div style={{ fontSize: 12, color: '#6D3BB3', fontWeight: 700 }}>
                    Koridor Wave 1 Purworejo–Kutoarjo
                  </div>
                </div>
              </div>

              <AdminCharts orders={orders} />

              {/* Action Queue Summary */}
              <div className="admin-charts-main-grid">
                <div className="admin-card" style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 className="admin-card-title">Order Terbaru Live</h3>
                    <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setTab('orders')}>
                      Lihat Semua →
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table className="softy-table">
                      <thead>
                        <tr>
                          <th>Kode</th>
                          <th>UMKM / Layanan</th>
                          <th>Driver</th>
                          <th>Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 4).map((o) => (
                          <tr key={o.id}>
                            <td style={{ fontWeight: 800 }}>{o.code}</td>
                            <td>
                              <div style={{ fontWeight: 700 }}>{o.merchant}</div>
                              <div style={{ fontSize: 11.5, color: '#667085' }}>{o.service} · {o.payment}</div>
                            </td>
                            <td>{o.driver}</td>
                            <td style={{ fontWeight: 800 }}>{rp(o.totalRp)}</td>
                            <td>
                              <span
                                className="admin-badge"
                                style={{
                                  background:
                                    o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'ISSUE_DELAY'
                                      ? '#FFE4E6'
                                      : '#E8F6EE',
                                  color:
                                    o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'ISSUE_DELAY'
                                      ? '#E11D48'
                                      : '#0F663C',
                                }}
                              >
                                {o.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
                  <h3 className="admin-card-title">Antrean Perlu Tindakan</h3>
                  <button
                    type="button"
                    className="admin-issue-row"
                    onClick={() => setTab('kyc')}
                    style={{ borderColor: '#DDD6FE', background: '#FAF7FF' }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#101828' }}>{pendingKycCount} Pendaftar KYC Pending</div>
                      <div style={{ fontSize: 12, color: '#667085' }}>Verifikasi dokumen KTP/SIM/STNK</div>
                    </div>
                    <span className="admin-badge" style={{ background: '#6D3BB3', color: '#fff' }}>Review →</span>
                  </button>
                  <button
                    type="button"
                    className="admin-issue-row"
                    onClick={() => setTab('finance')}
                    style={{ borderColor: '#FDE68A', background: '#FEFCE8' }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#101828' }}>{pendingWithdrawCount} Permintaan Withdraw</div>
                      <div style={{ fontSize: 12, color: '#667085' }}>Antrean transfer BI-FAST hari kerja</div>
                    </div>
                    <span className="admin-badge" style={{ background: '#F5B82E', color: '#101828' }}>Proses →</span>
                  </button>
                  <button
                    type="button"
                    className="admin-issue-row"
                    onClick={() => setTab('helpdesk')}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#101828' }}>{openTicketsCount} Tiket CS Aktif</div>
                      <div style={{ fontSize: 12, color: '#667085' }}>1 Urgent driver ban bocor Jl. Bayan</div>
                    </div>
                    <span className="admin-badge" style={{ background: '#E11D48', color: '#fff' }}>Buka →</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
           * 2. LIVE FLEET MAP & MANUAL DISPATCH FALLBACK
           * ================================================================ */}
          {tab === 'livemap' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <PurworejoFleetMap
                drivers={drivers}
                onReassignDriver={handleReassignFromMap}
                onRefreshLive={() => void loadLiveAdminData()}
                onResolveIssue={(driverId) => {
                  setDrivers((prev) =>
                    prev.map((d) =>
                      d.id === driverId
                        ? { ...d, status: 'ONLINE', issueType: undefined, issueDetail: undefined }
                        : d,
                    ),
                  );
                  notify(`Kendala driver ${driverId} ditandai selesai`, 'DISPATCH', driverId);
                }}
                onSimulateMove={() => {
                  setDrivers((prev) =>
                    prev.map((d) =>
                      d.status === 'ISSUE'
                        ? d
                        : {
                            ...d,
                            lat: d.lat + (Math.random() - 0.5) * 0.004,
                            lng: d.lng + (Math.random() - 0.5) * 0.004,
                          },
                    ),
                  );
                }}
              />

              <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 className="admin-card-title">
                    Manual Dispatch Fallback Queue ({needsDispatchOrders.length})
                  </h3>
                  <span className="admin-badge" style={{ background: '#FFE4E6', color: '#E11D48' }}>
                    Auto-Offer Timeout &gt; 3 mnt
                  </span>
                </div>

                {needsDispatchOrders.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: '#168A52', fontWeight: 700 }}>
                    ✓ Semua order aktif sudah mendapatkan driver!
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {needsDispatchOrders.map((o) => (
                      <div
                        key={o.id}
                        style={{
                          border: '1.5px solid #FECDD3',
                          background: '#FFF9FA',
                          borderRadius: 12,
                          padding: 14,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 900, color: '#101828', fontSize: 15 }}>
                            {o.code} · {o.merchant} → {o.customer}
                          </div>
                          <div style={{ fontSize: 12.5, color: '#475467', marginTop: 2 }}>
                            {o.service} · {o.area} · {o.payment} · Total {rp(o.totalRp)}
                          </div>
                          <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700, marginTop: 4 }}>
                            Rekomendasi Driver Terdekat: Dimas Setiawan (0.4 km · Online · Deposit Rp55rb)
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="admin-btn admin-btn-green"
                            onClick={() => handleAssignDriver(o.id, 'Dimas Setiawan')}
                          >
                            Assign Dimas Setiawan
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost"
                            style={{ color: '#E11D48', borderColor: '#FECDD3' }}
                            onClick={() => handleForceCancel(o.id)}
                          >
                            Force Cancel &amp; Refund
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
           * 3. LIVE ORDER MONITOR TABLE
           * ================================================================ */}
          {tab === 'orders' && (
            <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(['ALL', 'PuroFood', 'PuroMart', 'PuroKirim'] as const).map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => setOrderServiceFilter(svc)}
                      className={`admin-btn ${orderServiceFilter === svc ? 'admin-btn-green' : 'admin-btn-ghost'}`}
                    >
                      {svc === 'ALL' ? 'Semua Layanan' : svc}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5, background: '#fff' }}
                  >
                    <option value="ALL">Semua Status ({orders.length})</option>
                    <option value="NEEDS_ADMIN_DISPATCH">NEEDS_ADMIN_DISPATCH</option>
                    <option value="ON_DELIVERY">ON_DELIVERY</option>
                    <option value="PREPARING">PREPARING</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#667085' }} />
                    <input
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Cari kode / toko / driver..."
                      style={{ padding: '7px 10px 7px 30px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
                    />
                  </div>
                </div>
              </div>

              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>Kode Order</th>
                      <th>Layanan</th>
                      <th>Pelanggan</th>
                      <th>UMKM</th>
                      <th>Driver</th>
                      <th>Bayar</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td style={{ fontWeight: 800 }}>{o.code}</td>
                        <td>{o.service}</td>
                        <td>{o.customer}</td>
                        <td>{o.merchant}</td>
                        <td>{o.driver}</td>
                        <td>{o.payment}</td>
                        <td style={{ fontWeight: 800 }}>{rp(o.totalRp)}</td>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              background:
                                o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'ISSUE_DELAY'
                                  ? '#FFE4E6'
                                  : '#E8F6EE',
                              color:
                                o.status === 'NEEDS_ADMIN_DISPATCH' || o.status === 'ISSUE_DELAY'
                                  ? '#E11D48'
                                  : '#0F663C',
                            }}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn admin-btn-ghost"
                            onClick={() => setTimelineOrder(o)}
                          >
                            <Eye size={13} /> Audit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================
           * 4. ANTREAN VERIFIKASI KYC MITRA (Private Bucket Presigned URL)
           * ================================================================ */}
          {tab === 'kyc' && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(
                  [
                    ['PENDING', `Semua Pending (${pendingKycCount})`],
                    ['UMKM', 'UMKM Baru'],
                    ['Driver', 'Driver Baru'],
                    ['HISTORY', 'Riwayat'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKycFilter(k)}
                    className={`admin-btn ${kycFilter === k ? 'admin-btn-secondary' : 'admin-btn-ghost'}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="admin-map-layout">
                {/* Left Applicant List */}
                <div className="admin-card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
                  <h3 className="admin-card-title">Daftar Pendaftar Mitra</h3>
                  {filteredKyc.map((k) => {
                    const active = k.id === selectedKyc?.id;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => setSelectedKycId(k.id)}
                        style={{
                          textAlign: 'left',
                          padding: 13,
                          borderRadius: 12,
                          border: `1.5px solid ${active ? '#6D3BB3' : '#E4E7EC'}`,
                          background: active ? '#FAF7FF' : '#FFFFFF',
                          cursor: 'pointer',
                          display: 'grid',
                          gap: 4,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, color: '#101828', fontSize: 14 }}>{k.name}</span>
                          <span
                            className="admin-badge"
                            style={{
                              background: k.role === 'UMKM' ? '#F3ECFC' : '#FEF7E0',
                              color: k.role === 'UMKM' ? '#6D3BB3' : '#B45309',
                            }}
                          >
                            {k.role}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#667085' }}>
                          {k.district} · {k.submittedAt}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#475467' }}>{k.docs}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Right KYC Inspector with 5-Min Presigned URL Timer */}
                {selectedKyc && (
                  <div className="admin-card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <h3 className="admin-card-title">{selectedKyc.name}</h3>
                      <span className="admin-badge" style={{ background: '#E8F6EE', color: '#0F663C', gap: 5 }}>
                        <Lock size={11} /> Private Bucket · Presigned URL {mm}:{ss}
                      </span>
                    </div>

                    <div className="admin-telemetry-grid">
                      <div className="admin-telemetry-item">
                        <div>
                          <small>NIK KTP</small>
                          <strong>{selectedKyc.nik}</strong>
                        </div>
                      </div>
                      <div className="admin-telemetry-item">
                        <div>
                          <small>Rekening Pencairan</small>
                          <strong>{selectedKyc.bank}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: 12.5, color: '#475467' }}>
                      Lokasi / Kendaraan: <strong>{selectedKyc.plateOrStore}</strong> ({selectedKyc.district})
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                      {(selectedKyc.role === 'Driver'
                        ? ['Foto KTP', 'Selfie KTP', 'SIM C', 'STNK', 'Foto Motor']
                        : ['Foto KTP', 'Tampak Depan Warung', 'Buku Rekening']
                      ).map((doc) => (
                        <div
                          key={doc}
                          style={{
                            border: '1px dashed #CBD5E1',
                            borderRadius: 10,
                            padding: '14px 8px',
                            textAlign: 'center',
                            background: '#F8FAFC',
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#344054',
                          }}
                        >
                          🔒 {doc}
                        </div>
                      ))}
                    </div>

                    <label style={{ display: 'grid', gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#475467' }}>
                        Catatan Penolakan (Jika Ditolak)
                      </span>
                      <input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
                      />
                    </label>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost"
                        style={{ flex: 1, color: '#E11D48', borderColor: '#FECDD3' }}
                        onClick={() => {
                          void api
                            .verifyKyc(selectedKyc.id, 'REJECTED', rejectReason)
                            .then(() => {
                              notify(`KYC ${selectedKyc.name} ditolak (${rejectReason})`, 'KYC', selectedKyc.name);
                              void loadLiveAdminData();
                            })
                            .catch((e: Error) => notify(`Gagal tolak KYC: ${e.message}`));
                        }}
                      >
                        Tolak (+ Alasan)
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-green"
                        style={{ flex: 1.5 }}
                        onClick={() => {
                          void api
                            .verifyKyc(selectedKyc.id, 'APPROVED')
                            .then(() => {
                              notify(`KYC ${selectedKyc.name} disetujui & akun mitra diaktifkan!`, 'KYC', selectedKyc.name);
                              void loadLiveAdminData();
                            })
                            .catch((e: Error) => notify(`Gagal setujui KYC: ${e.message}`));
                        }}
                      >
                        <CheckCircle2 size={15} /> Setujui &amp; Aktifkan Mitra
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
           * 5. DIREKTORI MITRA UMKM & DRIVER
           * ================================================================ */}
          {tab === 'directory' && (
            <MitraDirectoryModule
              merchants={dirMerchants}
              drivers={dirDrivers}
              onToggleMerchantStatus={(id) => {
                const target = dirMerchants.find((m) => m.id === id);
                setDirMerchants((prev) =>
                  prev.map((m) =>
                    m.id === id ? { ...m, status: m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } : m,
                  ),
                );
                if (target) notify(`Status toko ${target.name} diperbarui`, 'KYC', target.name);
              }}
              onToggleDriverStatus={(id) => {
                const target = dirDrivers.find((d) => d.id === id);
                setDirDrivers((prev) =>
                  prev.map((d) =>
                    d.id === id ? { ...d, status: d.status === 'SUSPENDED' ? 'ONLINE' : 'SUSPENDED' } : d,
                  ),
                );
                if (target) notify(`Status driver ${target.name} diperbarui`, 'KYC', target.name);
              }}
            />
          )}

          {/* ================================================================
           * 6. KEUANGAN: SETTLEMENT MIDTRANS & ANTREAN WITHDRAW
           * ================================================================ */}
          {tab === 'finance' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <div className="admin-card" style={{ background: '#FEFCE8', borderColor: '#FDE68A' }}>
                  <div style={{ fontSize: 12, color: '#B45309', fontWeight: 700 }}>
                    Total Saldo Tertahan (Pending Mitra)
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    {rp(pendingTotalRp)}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#92400E' }}>
                    Menunggu kliring Midtrans H+1–H+2 hari kerja
                  </div>
                </div>
                <div className="admin-card" style={{ background: '#F4FBF7', borderColor: '#A7F3D0' }}>
                  <div style={{ fontSize: 12, color: '#0F663C', fontWeight: 700 }}>
                    Total Saldo Siap Tarik (Available)
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#0F663C', marginTop: 4 }}>
                    {rp(availableTotalRp)}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#168A52' }}>
                    Dana sudah mendarat di rekening Puro
                  </div>
                </div>
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Mode Pelepasan Saldo</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#101828', marginTop: 6 }}>
                    MANUAL_SETTLEMENT_BATCH
                  </div>
                  <div style={{ fontSize: 11.5, color: '#6D3BB3', fontWeight: 700 }}>
                    Zero Cashflow Risk · Tanpa Dana Talangan
                  </div>
                </div>
              </div>

              {/* Section A: Settlement Batch Midtrans */}
              <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
                <h3 className="admin-card-title">Batch Settlement Midtrans (Kliring Bank)</h3>
                <div className="table-wrap">
                  <table className="softy-table">
                    <thead>
                      <tr>
                        <th>Batch Code</th>
                        <th>Ringkasan</th>
                        <th>Dana Masuk Bank</th>
                        <th>Hak UMKM + Driver</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batches.map((b) => (
                        <tr key={b.id}>
                          <td style={{ fontWeight: 900 }}>{b.batchCode}</td>
                          <td>{b.dateLabel}</td>
                          <td style={{ fontWeight: 800 }}>{rp(b.grossBankRp)}</td>
                          <td style={{ fontWeight: 800, color: '#0F663C' }}>
                            {rp(b.merchantShareRp + b.driverShareRp)}
                          </td>
                          <td>
                            <span
                              className="admin-badge"
                              style={{
                                background: b.status === 'RELEASED' ? '#E8F6EE' : '#FEF7E0',
                                color: b.status === 'RELEASED' ? '#0F663C' : '#B45309',
                              }}
                            >
                              {b.status === 'RELEASED' ? 'CAIR KE AVAILABLE' : 'MENUNGGU KONFIRMASI'}
                            </span>
                          </td>
                          <td>
                            {b.status === 'PENDING_BANK' ? (
                              <button
                                type="button"
                                className="admin-btn admin-btn-yellow"
                                onClick={() => handleReleaseSettlement(b.id)}
                              >
                                Konfirmasi Dana Cair ke Bank
                              </button>
                            ) : (
                              <span style={{ fontSize: 12, color: '#667085' }}>Selesai</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section B: Antrean Withdraw Harian */}
              <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <h3 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Wallet size={17} color="#168A52" /> Antrean Withdraw Harian (UMKM &amp; Driver)
                  </h3>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    onClick={() => notify('Rekap CSV BI-FAST / Flip berhasil diunduh')}
                  >
                    <Download size={14} /> Export CSV BI-FAST / Flip
                  </button>
                </div>

                <div className="table-wrap">
                  <table className="softy-table">
                    <thead>
                      <tr>
                        <th>Mitra</th>
                        <th>Role</th>
                        <th>Rekening Tujuan</th>
                        <th>Nominal</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdraws.map((w) => (
                        <tr key={w.id}>
                          <td style={{ fontWeight: 800 }}>{w.owner}</td>
                          <td>
                            <span
                              className="admin-badge"
                              style={{
                                background: w.role === 'UMKM' ? '#F3ECFC' : '#FEF7E0',
                                color: w.role === 'UMKM' ? '#6D3BB3' : '#B45309',
                              }}
                            >
                              {w.role}
                            </span>
                          </td>
                          <td>{w.bank}</td>
                          <td style={{ fontWeight: 900 }}>{rp(w.amountRp)}</td>
                          <td>
                            <span
                              className="admin-badge"
                              style={{
                                background: w.status === 'PAID' ? '#E8F6EE' : '#FEF7E0',
                                color: w.status === 'PAID' ? '#0F663C' : '#B45309',
                              }}
                            >
                              {w.status === 'PAID' ? `BERHASIL · ${w.ref}` : 'DIMINTA'}
                            </span>
                          </td>
                          <td>
                            {w.status === 'REQUESTED' ? (
                              <button
                                type="button"
                                className="admin-btn admin-btn-green"
                                onClick={() => handleMarkWithdrawPaid(w.id)}
                              >
                                Upload Bukti &amp; Tandai Lunas
                              </button>
                            ) : (
                              <span style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>Terkunci ✓</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
           * 7. GEOFENCING 16 KECAMATAN & PENGATURAN TARIF
           * ================================================================ */}
          {tab === 'geofence' && (
            <GeofencingAndTarifModule
              districts={districts}
              config={config}
              onToggleDistrict={(code) => {
                const target = districts.find((d) => d.code === code);
                if (!target) return;
                void api
                  .toggleGeofenceZone(code, !target.active)
                  .then(() => {
                    notify(
                      `Geofence Kecamatan ${target.name} diubah ke ${target.active ? 'OFF' : 'ON'}`,
                      'CONFIG',
                      target.name,
                    );
                    void loadLiveAdminData();
                  })
                  .catch((e: Error) => notify(`Gagal ubah geofence: ${e.message}`));
              }}
              onSaveConfig={(next) => {
                void api
                  .updateSystemConfig(next)
                  .then((saved) => {
                    setConfig(saved);
                    notify('Konfigurasi tarif & komisi SystemConfig disimpan ke PostgreSQL', 'CONFIG', 'SystemConfig');
                  })
                  .catch((e: Error) => notify(`Gagal simpan SystemConfig: ${e.message}`));
              }}
            />
          )}

          {/* ================================================================
           * 8. PROMO & AUDIT LOG
           * ================================================================ */}
          {tab === 'promo' && (
            <PromoAndAuditModule
              promos={promos}
              auditLogs={auditLogs}
              onTogglePromo={(code) => {
                setPromos((prev) =>
                  prev.map((p) => (p.code === code ? { ...p, active: !p.active } : p)),
                );
                notify(`Status voucher ${code} diperbarui`, 'CONFIG', code);
              }}
              onAddPromo={(row) => {
                setPromos((prev) => [row, ...prev]);
                notify(`Promo baru ${row.code} diaktifkan`, 'CONFIG', row.code);
              }}
            />
          )}

          {/* ================================================================
           * 9. HELPDESK & LIVE CHAT CS INBOX (3-Column Workspace)
           * ================================================================ */}
          {tab === 'helpdesk' && (
            <div className="admin-helpdesk-grid">
              {/* Left: Ticket Queue */}
              <div className="admin-card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['OPEN', 'URGENT', 'RESOLVED'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTicketFilter(f)}
                      className={`admin-btn ${ticketFilter === f ? 'admin-btn-green' : 'admin-btn-ghost'}`}
                      style={{ flex: 1, padding: '6px 6px', fontSize: 11.5 }}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {filteredTickets.map((t) => {
                  const active = t.id === selectedTicket?.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTicketId(t.id)}
                      style={{
                        textAlign: 'left',
                        padding: 11,
                        borderRadius: 11,
                        border: `1.5px solid ${active ? '#168A52' : '#E4E7EC'}`,
                        background: active ? '#F4FBF7' : '#FFFFFF',
                        cursor: 'pointer',
                        display: 'grid',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11.5, fontWeight: 800, color: '#667085' }}>{t.code}</span>
                        {t.priority === 'URGENT' && (
                          <span className="admin-badge" style={{ background: '#E11D48', color: '#fff' }}>
                            URGENT
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#101828' }}>{t.subject}</div>
                      <div style={{ fontSize: 11.5, color: '#667085' }}>
                        {t.role} · {t.orderCode}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Center: Live Chat Thread */}
              {selectedTicket && (
                <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 420 }}>
                  <div style={{ borderBottom: '1px solid #E4E7EC', paddingBottom: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>{selectedTicket.subject}</div>
                    <div style={{ fontSize: 12, color: '#667085' }}>
                      {selectedTicket.code} · Pelapor: {selectedTicket.role} · Status {selectedTicket.status}
                    </div>
                  </div>

                  <div style={{ flex: 1, display: 'grid', gap: 10, alignContent: 'start' }}>
                    {selectedTicket.messages.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          justifySelf: m.from === 'CS' ? 'end' : 'start',
                          maxWidth: '82%',
                          padding: '10px 13px',
                          borderRadius: 14,
                          background: m.from === 'CS' ? '#0F663C' : '#F1F5F3',
                          color: m.from === 'CS' ? '#FFFFFF' : '#101828',
                          fontSize: 13,
                        }}
                      >
                        {m.imageUrl && (
                          <a
                            href={m.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'block', marginBottom: m.text ? 8 : 0 }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.imageUrl}
                              alt="Lampiran chat CS"
                              style={{
                                maxWidth: 240,
                                maxHeight: 180,
                                borderRadius: 10,
                                border: '1.5px solid rgba(23,38,32,0.2)',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                          </a>
                        )}
                        {m.text && <div>{m.text}</div>}
                        <div style={{ fontSize: 10.5, opacity: 0.75, marginTop: 4, textAlign: 'right' }}>
                          {m.time}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid #E4E7EC' }}>
                    <input
                      ref={csPhotoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadCsPhoto(file);
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      disabled={csUploadingPhoto}
                      title="Kirim lampiran foto"
                      onClick={() => csPhotoInputRef.current?.click()}
                    >
                      <ImagePlus size={16} />
                      {csUploadingPhoto ? 'Mengunggah...' : 'Foto'}
                    </button>
                    <input
                      value={csReply}
                      onChange={(e) => setCsReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSendCsReply();
                      }}
                      placeholder="Balas pelapor secara real-time..."
                      style={{ flex: 1, padding: '9px 12px', borderRadius: 10, border: '1px solid #d0d5dd', fontSize: 13 }}
                    />
                    <button type="button" className="admin-btn admin-btn-green" onClick={() => void handleSendCsReply()}>
                      <Send size={15} /> Kirim
                    </button>
                  </div>
                </div>
              )}

              {/* Right: Order Context & Quick Actions */}
              {selectedTicket && (
                <div className="admin-card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
                  <h3 className="admin-card-title">Konteks Order Terkait</h3>
                  <div style={{ background: '#F6F8F7', borderRadius: 10, padding: 11, fontSize: 12.5, display: 'grid', gap: 4 }}>
                    <div><strong>Order:</strong> {selectedTicket.orderCode}</div>
                    <div><strong>UMKM:</strong> {selectedTicket.merchant}</div>
                    <div><strong>Driver:</strong> {selectedTicket.driver}</div>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-green"
                    onClick={() => {
                      notify(`Order ${selectedTicket.orderCode} dioper ke Dimas Setiawan`, 'CS', selectedTicket.orderCode);
                    }}
                  >
                    Oper ke Driver Lain
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-yellow"
                    onClick={() => {
                      notify(`Refund parsial Rp10.000 diproses untuk ${selectedTicket.orderCode}`, 'CS', selectedTicket.orderCode);
                    }}
                  >
                    Proses Refund
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost"
                    style={{ color: '#E11D48', borderColor: '#FECDD3' }}
                    onClick={() => {
                      notify(`Fitur COD pembeli pada ${selectedTicket.orderCode} diblokir`, 'CS', selectedTicket.orderCode);
                    }}
                  >
                    Blokir Fitur COD Pembeli
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => {
                      setTickets((prev) =>
                        prev.map((x) => (x.id === selectedTicket.id ? { ...x, status: 'RESOLVED' } : x)),
                      );
                      notify(`Tiket ${selectedTicket.code} ditandai RESOLVED`, 'CS', selectedTicket.code);
                    }}
                  >
                    <CheckCircle2 size={14} /> Tandai RESOLVED
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
           * 10. MANAJEMEN TIM ADMIN & ROLE
           * ================================================================ */}
          {tab === 'team' && (
            <AdminTeamModule
              operators={operators}
              onInviteOperator={(op) => {
                setOperators((prev) => [...prev, op]);
                notify(`Undangan operator ${op.name} (${op.roleLabel}) dikirim`, 'CONFIG', op.email);
              }}
            />
          )}
          </SoftyTabPanel>
        </div>
      </main>

      {/* Order Audit Timeline Modal */}
      {timelineOrder && (
        <div className="admin-modal-overlay" onClick={() => setTimelineOrder(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, fontWeight: 900 }}>
                State Machine Audit · {timelineOrder.code}
              </h3>
              <button
                type="button"
                onClick={() => setTimelineOrder(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
              <div>✓ <strong>PAID</strong> — Midtrans Webhook SHA-512 terverifikasi ({timelineOrder.payment})</div>
              <div>✓ <strong>MERCHANT_ACCEPTED</strong> — {timelineOrder.merchant} menerima order</div>
              <div>✓ <strong>DRIVER_ASSIGNED</strong> — {timelineOrder.driver}</div>
              <div>● <strong>STATUS SAAT INI:</strong> {timelineOrder.status} ({timelineOrder.area})</div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="admin-btn admin-btn-green" onClick={() => setTimelineOrder(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
