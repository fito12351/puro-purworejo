'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  Headphones,
  History,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Package,
  Radio,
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
  type SystemConfig,
} from '@puro/shared';
import { AdminCharts } from '../../components/admin/AdminCharts';
import { PurworejoFleetMap } from '../../components/admin/PurworejoFleetMap';
import {
  INITIAL_DRIVERS,
  INITIAL_ORDERS_MONITOR,
  INITIAL_PROMOS,
  type LiveDriverPin,
  type LiveOrderRow,
  type PromoCodeRow,
} from '../../components/admin/sandboxAdminData';
import {
  INITIAL_16_DISTRICTS,
  INITIAL_ADMIN_TEAM,
  INITIAL_AUDIT_LOGS,
  INITIAL_DIR_DRIVERS,
  INITIAL_DIR_MERCHANTS,
  INITIAL_SETTLEMENT_BATCHES,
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
  messages: Array<{ from: 'USER' | 'CS'; text: string; time: string }>;
}

const INITIAL_KYC: KycItem[] = [
  {
    id: 'k1',
    role: 'UMKM',
    name: 'Warung Soto Sapi Pak Parman',
    district: 'Purworejo Kota',
    docs: 'KTP + Foto Warung + Rekening BRI',
    nik: '3306061205880002',
    plateOrStore: 'Jl. Brigjen Katamso No. 45',
    bank: 'BRI 3049-01-4412-90-1',
    submittedAt: 'Hari ini · 08:20',
    status: 'PENDING',
  },
  {
    id: 'k2',
    role: 'Driver',
    name: 'Wahyu Hidayat (Honda Vario)',
    district: 'Kutoarjo',
    docs: 'KTP + Selfie + SIM C + STNK AA 7741 KL + Foto Motor',
    nik: '3306092408960004',
    plateOrStore: 'AA 7741 KL · Deposit COD Rp35.000',
    bank: 'BPD Jateng 2-034-5519-8',
    submittedAt: 'Hari ini · 07:55',
    status: 'PENDING',
  },
  {
    id: 'k3',
    role: 'UMKM',
    name: 'Bakpia & Geblek Mbak Yuni',
    district: 'Bayan',
    docs: 'KTP + Foto Toko + Rekening BPD Jateng',
    nik: '3306074411910001',
    plateOrStore: 'Jl. Raya Bayan No. 18',
    bank: 'BPD Jateng 2-034-1190-2',
    submittedAt: 'Kemarin · 19:10',
    status: 'PENDING',
  },
];

const INITIAL_WITHDRAWS: WithdrawItem[] = [
  {
    id: 'w1',
    owner: 'Warung Bu Siti',
    role: 'UMKM',
    bank: 'BRI 3049-01-0218-53-4',
    amountRp: 285000,
    status: 'REQUESTED',
  },
  {
    id: 'w2',
    owner: 'Budi Santoso',
    role: 'Driver',
    bank: 'BPD Jateng 2-034-8821-0',
    amountRp: 144000,
    status: 'REQUESTED',
  },
  {
    id: 'w3',
    owner: 'Sate Winong Pak Slamet',
    role: 'UMKM',
    bank: 'BRI 3049-01-9910-12-1',
    amountRp: 420000,
    status: 'PAID',
    ref: 'TR-889120',
  },
];

const INITIAL_TICKETS: TicketItem[] = [
  {
    id: 't1',
    code: 'CS-20261230-0102',
    role: 'Driver',
    subject: 'Ban bocor di Jl. Bayan saat antar PURO-0045',
    orderCode: 'PURO-0045',
    merchant: 'Warung Bu Siti',
    driver: 'Hendra Saputra',
    priority: 'URGENT',
    status: 'OPEN',
    messages: [
      {
        from: 'USER',
        text: 'Min tolong bantu oper order PURO-0045, ban belakang saya bocor dekat Simpang Bayan. Makanan aman tersegel.',
        time: '09:04',
      },
      {
        from: 'CS',
        text: 'Siap Mas Hendra, kami koordinasikan Dimas Setiawan (jarak 400m) untuk oper antar ya.',
        time: '09:06',
      },
    ],
  },
  {
    id: 't2',
    code: 'CS-20261230-0105',
    role: 'Pembeli',
    subject: 'Dawet ireng kurang 1 gelas di paket PURO-0041',
    orderCode: 'PURO-0041',
    merchant: 'Warung Bu Siti',
    driver: 'Budi Santoso',
    priority: 'NORMAL',
    status: 'OPEN',
    messages: [
      {
        from: 'USER',
        text: 'Halo CS Puro, saya pesan 2 dawet ireng tapi yang datang cuma 1 gelas.',
        time: '09:11',
      },
    ],
  },
];

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

export default function PuroAdminPage() {
  const api = useMemo(
    () =>
      createPuroApiClient({
        baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
      }),
    [],
  );
  const [apiConnected, setApiConnected] = useState(false);
  const [loggedIn, setLoggedIn] = useState(true);
  const [tab, setTab] = useState<TabKey>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alertBannerVisible, setAlertBannerVisible] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Core operational state
  const [drivers, setDrivers] = useState<LiveDriverPin[]>(INITIAL_DRIVERS);
  const [orders, setOrders] = useState<LiveOrderRow[]>(INITIAL_ORDERS_MONITOR);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderServiceFilter, setOrderServiceFilter] = useState<'ALL' | 'PuroFood' | 'PuroMart' | 'PuroKirim'>('ALL');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [timelineOrder, setTimelineOrder] = useState<LiveOrderRow | null>(null);

  // KYC state + Presigned URL 5-min countdown (AGENTS.md Section 3)
  const [kycList, setKycList] = useState<KycItem[]>(INITIAL_KYC);
  const [kycFilter, setKycFilter] = useState<'PENDING' | 'UMKM' | 'Driver' | 'HISTORY'>('PENDING');
  const [selectedKycId, setSelectedKycId] = useState<string>(INITIAL_KYC[0]!.id);
  const [rejectReason, setRejectReason] = useState('Foto KTP kurang jelas / silau');
  const [presignedSecs, setPresignedSecs] = useState(282); // 04:42

  // Finance state
  const [pendingTotalRp, setPendingTotalRp] = useState(4280000);
  const [availableTotalRp, setAvailableTotalRp] = useState(1920000);
  const [batches, setBatches] = useState<SettlementBatchRow[]>(INITIAL_SETTLEMENT_BATCHES);
  const [withdraws, setWithdraws] = useState<WithdrawItem[]>(INITIAL_WITHDRAWS);

  // Extra Stitch modules state
  const [dirMerchants, setDirMerchants] = useState<DirectoryMerchant[]>(INITIAL_DIR_MERCHANTS);
  const [dirDrivers, setDirDrivers] = useState<DirectoryDriver[]>(INITIAL_DIR_DRIVERS);
  const [districts, setDistricts] = useState<PurworejoDistrict[]>(INITIAL_16_DISTRICTS);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const [promos, setPromos] = useState<PromoCodeRow[]>(INITIAL_PROMOS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [operators, setOperators] = useState<AdminOperator[]>(INITIAL_ADMIN_TEAM);

  // Helpdesk state
  const [tickets, setTickets] = useState<TicketItem[]>(INITIAL_TICKETS);
  const [ticketFilter, setTicketFilter] = useState<'OPEN' | 'URGENT' | 'RESOLVED'>('OPEN');
  const [activeTicketId, setActiveTicketId] = useState<string>(INITIAL_TICKETS[0]!.id);
  const [csReply, setCsReply] = useState('');

  useEffect(() => {
    void api
      .getAdminDashboard()
      .then((dash) => {
        setApiConnected(true);
        if (dash.totalPendingRp > 0 || dash.totalAvailableRp > 0) {
          setPendingTotalRp(dash.totalPendingRp);
          setAvailableTotalRp(dash.totalAvailableRp);
        }
      })
      .catch(() => {
        setApiConnected(false);
      });
  }, [api]);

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

  const selectedKyc = kycList.find((k) => k.id === selectedKycId) ?? filteredKyc[0] ?? kycList[0]!;

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'URGENT') return tickets.filter((t) => t.status === 'OPEN' && t.priority === 'URGENT');
    if (ticketFilter === 'RESOLVED') return tickets.filter((t) => t.status === 'RESOLVED');
    return tickets.filter((t) => t.status === 'OPEN');
  }, [ticketFilter, tickets]);

  const selectedTicket = tickets.find((t) => t.id === activeTicketId) ?? filteredTickets[0] ?? tickets[0]!;

  const handleAssignDriver = (orderId: string, driverName: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, driver: driverName, status: 'ON_DELIVERY' } : o)),
    );
    const code = orders.find((o) => o.id === orderId)?.code ?? orderId;
    if (apiConnected) void api.assignDriverManual(code, 'd-2').catch(() => {});
    notify(`Driver ${driverName} ditugaskan manual ke ${code}`, 'DISPATCH', code);
  };

  const handleForceCancel = (orderId: string) => {
    const code = orders.find((o) => o.id === orderId)?.code ?? orderId;
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    if (apiConnected) void api.forceCancelOrder(code, 'Force Cancel Admin').catch(() => {});
    notify(`Order ${code} dibatalkan paksa & auto-refund diproses`, 'DISPATCH', code);
  };

  const handleReassignFromMap = (issueDriverId: string) => {
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === issueDriverId
          ? { ...d, status: 'ONLINE', issueType: undefined, issueDetail: undefined }
          : d,
      ),
    );
    notify(`Oper antar darurat dialihkan ke Dimas Setiawan`, 'DISPATCH', issueDriverId);
  };

  const handleReleaseSettlement = (batchId: string) => {
    const batch = batches.find((b) => b.id === batchId);
    if (!batch || batch.status === 'RELEASED') return;
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status: 'RELEASED' } : b)),
    );
    const releasedMitra = batch.merchantShareRp + batch.driverShareRp;
    setPendingTotalRp((p) => Math.max(0, p - releasedMitra));
    setAvailableTotalRp((a) => a + releasedMitra);
    if (apiConnected) void api.confirmSettlementBatch('sb-1').catch(() => {});
    notify(
      `Batch ${batch.batchCode} dikonfirmasi cair! ${rp(releasedMitra)} berpindah Pending → Available.`,
      'FINANCE',
      batch.batchCode,
    );
  };

  const handleMarkWithdrawPaid = (wId: string) => {
    const item = withdraws.find((w) => w.id === wId);
    if (!item || item.status === 'PAID') return;
    const ref = `TR-${Math.floor(100000 + Math.random() * 899999)}`;
    setWithdraws((prev) =>
      prev.map((w) => (w.id === wId ? { ...w, status: 'PAID', ref } : w)),
    );
    setAvailableTotalRp((a) => Math.max(0, a - item.amountRp));
    if (apiConnected) void api.completeWithdraw(wId, ref).catch(() => {});
    notify(
      `Transfer BI-FAST ${rp(item.amountRp)} ke ${item.owner} ditandai LUNAS (${ref})`,
      'FINANCE',
      `${item.owner} (${ref})`,
    );
  };

  const handleSendCsReply = () => {
    const clean = csReply.trim();
    if (!clean) return;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === selectedTicket.id
          ? {
              ...t,
              messages: [...t.messages, { from: 'CS', text: clean, time: 'Baru saja' }],
            }
          : t,
      ),
    );
    setCsReply('');
  };

  if (!loggedIn) {
    return <AdminLoginView onLogin={() => setLoggedIn(true)} />;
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
          onClick={() => setLoggedIn(false)}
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
          Login UI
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
              <div style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF' }}>Rizky Pratama</div>
              <div style={{ fontSize: 11, color: '#9cd8bb' }}>Ops Lead · Wave 1</div>
            </div>
          </div>

          <button
            type="button"
            className="admin-btn"
            onClick={() => setLoggedIn(false)}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
              borderColor: 'rgba(255,255,255,0.18)',
              fontSize: 12,
            }}
          >
            <LogOut size={14} /> Preview Layar Login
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
                }}
              >
                {apiConnected ? '● API Live · Wave 1 Aktif' : '● Mode Sandbox · Wave 1 Aktif'}
              </span>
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
                <Calendar size={13} /> Hari Ini (30 Des 2026)
              </span>
            </div>
          </div>

          {toast && (
            <div className="admin-toast">
              <CheckCircle2 size={16} />
              {toast}
            </div>
          )}

          {/* ================================================================
           * 1. OVERVIEW KPI & ANALYTICS
           * ================================================================ */}
          {tab === 'overview' && (
            <>
              {alertBannerVisible && (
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
                    {needsDispatchOrders.length} Order butuh Manual Dispatch &amp; 1 Tiket Darurat Driver (Ban Bocor di Simpang Bayan)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="admin-btn"
                      style={{ background: '#E11D48', borderColor: '#E11D48', color: '#fff' }}
                      onClick={() => setTab('livemap')}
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

              {/* 4 KPI Cards */}
              <div className="admin-kpi-grid">
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Order Hari Ini</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    148 Order
                  </div>
                  <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                    +18% · 112 Food · 24 Mart · 12 Kirim
                  </div>
                </div>
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>GMV Hari Ini</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    Rp5.840.000
                  </div>
                  <div style={{ fontSize: 12, color: '#475467', fontWeight: 700 }}>
                    QRIS 76% · COD 18% · VA/E-Wallet 6%
                  </div>
                </div>
                <div className="admin-card" style={{ borderColor: '#A7F3D0', background: '#F4FBF7' }}>
                  <div style={{ fontSize: 12, color: '#0F663C', fontWeight: 700 }}>Pendapatan Bersih Puro</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#0F663C', marginTop: 4 }}>
                    Rp612.400
                  </div>
                  <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                    Komisi 5% UMKM + 10% Driver + Fee
                  </div>
                </div>
                <div className="admin-card">
                  <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Armada &amp; Mitra Aktif</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
                    22 Driver · 46 UMKM
                  </div>
                  <div style={{ fontSize: 12, color: '#6D3BB3', fontWeight: 700 }}>
                    Koridor Wave 1 Purworejo–Kutoarjo
                  </div>
                </div>
              </div>

              <AdminCharts />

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
                            x: Math.max(80, Math.min(640, d.x + Math.round((Math.random() - 0.5) * 28))),
                            y: Math.max(60, Math.min(340, d.y + Math.round((Math.random() - 0.5) * 24))),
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
                          setKycList((prev) =>
                            prev.map((x) => (x.id === selectedKyc.id ? { ...x, status: 'REJECTED' } : x)),
                          );
                          notify(`KYC ${selectedKyc.name} ditolak (${rejectReason})`, 'KYC', selectedKyc.name);
                        }}
                      >
                        Tolak (+ Alasan)
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-green"
                        style={{ flex: 1.5 }}
                        onClick={() => {
                          setKycList((prev) =>
                            prev.map((x) => (x.id === selectedKyc.id ? { ...x, status: 'APPROVED' } : x)),
                          );
                          notify(`KYC ${selectedKyc.name} disetujui & akun mitra diaktifkan!`, 'KYC', selectedKyc.name);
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
                setDistricts((prev) =>
                  prev.map((d) => (d.code === code ? { ...d, active: !d.active } : d)),
                );
                if (target) {
                  notify(
                    `Geofence Kecamatan ${target.name} diubah ke ${target.active ? 'OFF' : 'ON'}`,
                    'CONFIG',
                    target.name,
                  );
                }
              }}
              onSaveConfig={(next) => {
                setConfig(next);
                notify('Konfigurasi tarif & komisi SystemConfig disimpan untuk order baru', 'CONFIG', 'SystemConfig');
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
                        <div>{m.text}</div>
                        <div style={{ fontSize: 10.5, opacity: 0.75, marginTop: 4, textAlign: 'right' }}>
                          {m.time}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid #E4E7EC' }}>
                    <input
                      value={csReply}
                      onChange={(e) => setCsReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendCsReply();
                      }}
                      placeholder="Balas pelapor secara real-time..."
                      style={{ flex: 1, padding: '9px 12px', borderRadius: 10, border: '1px solid #d0d5dd', fontSize: 13 }}
                    />
                    <button type="button" className="admin-btn admin-btn-green" onClick={handleSendCsReply}>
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
