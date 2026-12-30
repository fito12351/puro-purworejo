'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Eye,
  Headphones,
  Landmark,
  Map as MapIcon,
  MapPin,
  Menu,
  Package,
  Radio,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Tag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { DEFAULT_SYSTEM_CONFIG } from '@puro/shared';
import { AdminCharts } from '../../components/admin/AdminCharts';
import { PurworejoFleetMap } from '../../components/admin/PurworejoFleetMap';
import {
  INITIAL_DRIVERS,
  INITIAL_LEDGER,
  INITIAL_ORDERS_MONITOR,
  INITIAL_PROMOS,
  type LedgerRow,
  type LiveDriverPin,
  type LiveOrderRow,
  type PromoCodeRow,
} from '../../components/admin/sandboxAdminData';

type TabKey =
  | 'overview'
  | 'livemap'
  | 'orders'
  | 'dispatch'
  | 'kyc'
  | 'settlement'
  | 'withdraw'
  | 'geofence'
  | 'config'
  | 'helpdesk';

interface KycItem {
  id: string;
  role: 'UMKM' | 'Driver';
  name: string;
  district: string;
  docs: string;
  nik: string;
  plateOrStore: string;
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
    status: 'PENDING',
  },
  {
    id: 'k2',
    role: 'Driver',
    name: 'Wahyu Hidayat (Honda Vario)',
    district: 'Kutoarjo',
    docs: 'KTP + Selfie + SIM C + STNK AA 7741 KL',
    nik: '3306092408960004',
    plateOrStore: 'AA 7741 KL · Deposit COD Rp35.000',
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
    status: 'PENDING',
  },
];

const INITIAL_WITHDRAWS: WithdrawItem[] = [
  {
    id: 'w1',
    owner: 'Warung Bu Siti (UMKM)',
    role: 'UMKM',
    bank: 'BRI 3049-01-0218-53-4',
    amountRp: 285000,
    status: 'REQUESTED',
  },
  {
    id: 'w2',
    owner: 'Budi Santoso (Driver)',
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
  {
    id: 't3',
    code: 'CS-20261230-0107',
    role: 'UMKM',
    subject: 'Tanya jadwal kliring Midtrans transaksi Jumat malam',
    orderCode: 'BATCH-1229',
    priority: 'NORMAL',
    status: 'OPEN',
    messages: [
      {
        from: 'USER',
        text: 'Permisi admin, dana transaksi Jumat jam 20.00 masuk saldo siap tarik hari apa ya?',
        time: '09:15',
      },
    ],
  },
];

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Live Fleet & Orders State
  const [drivers, setDrivers] = useState<LiveDriverPin[]>(INITIAL_DRIVERS);
  const [orders, setOrders] = useState<LiveOrderRow[]>(INITIAL_ORDERS_MONITOR);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('ALL');

  // KYC + Preview Modal
  const [kycList, setKycList] = useState<KycItem[]>(INITIAL_KYC);
  const [previewKyc, setPreviewKyc] = useState<KycItem | null>(null);

  // Finance: Settlement, Ledger & Withdraw
  const [pendingSettlementRp, setPendingSettlementRp] = useState(1840000);
  const [availableReleasedRp, setAvailableReleasedRp] = useState(6420000);
  const [settlementDone, setSettlementDone] = useState(false);
  const [ledger, setLedger] = useState<LedgerRow[]>(INITIAL_LEDGER);
  const [withdraws, setWithdraws] = useState<WithdrawItem[]>(INITIAL_WITHDRAWS);

  // Geofencing, Config & Promos
  const [activeZones, setActiveZones] = useState<string[]>([
    'Purworejo',
    'Banyuurip',
    'Bayan',
    'Kutoarjo',
  ]);
  const [merchantComm, setMerchantComm] = useState(DEFAULT_SYSTEM_CONFIG.merchantCommissionBps / 100);
  const [driverComm, setDriverComm] = useState(DEFAULT_SYSTEM_CONFIG.driverCommissionBps / 100);
  const [deliveryFeeBuyer, setDeliveryFeeBuyer] = useState(DEFAULT_SYSTEM_CONFIG.buyerFeeDeliveryRp);
  const [pickupFeeBuyer, setPickupFeeBuyer] = useState(DEFAULT_SYSTEM_CONFIG.buyerFeeSelfPickupRp);
  const [codLimit, setCodLimit] = useState(DEFAULT_SYSTEM_CONFIG.maxCodAmountRp);
  const [promos, setPromos] = useState<PromoCodeRow[]>(INITIAL_PROMOS);
  const [configSaved, setConfigSaved] = useState(false);

  // Helpdesk CS
  const [tickets, setTickets] = useState<TicketItem[]>(INITIAL_TICKETS);
  const [activeTicketId, setActiveTicketId] = useState<string>(INITIAL_TICKETS[0]!.id);
  const [csReplyDraft, setCsReplyDraft] = useState('');

  const issueDriversCount = drivers.filter((d) => d.status === 'ISSUE').length;
  const fallbackOrders = orders.filter((o) => o.status === 'NEEDS_ADMIN_DISPATCH');
  const pendingKycCount = kycList.filter((k) => k.status === 'PENDING').length;
  const pendingWithdrawCount = withdraws.filter((w) => w.status === 'REQUESTED').length;
  const openTicketCount = tickets.filter((t) => t.status === 'OPEN').length;

  const handleReassignDriver = (driverId: string) => {
    const troubled = drivers.find((d) => d.id === driverId);
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === driverId
          ? {
              ...d,
              status: 'ONLINE',
              issueType: undefined,
              issueDetail: undefined,
              activeOrderCode: undefined,
              routeTarget: undefined,
              stuckMinutes: undefined,
            }
          : d,
      ),
    );
    if (troubled?.activeOrderCode) {
      setOrders((prev) =>
        prev.map((o) =>
          o.code === troubled.activeOrderCode
            ? { ...o, status: 'ON_DELIVERY', driver: 'Dimas Setiawan (Reassigned)' }
            : o,
        ),
      );
    }
  };

  const handleResolveDriverIssue = (driverId: string) => {
    setDrivers((prev) =>
      prev.map((d) =>
        d.id === driverId
          ? {
              ...d,
              status: d.activeOrderCode ? 'ON_DELIVERY' : 'ONLINE',
              issueType: undefined,
              issueDetail: undefined,
              stuckMinutes: undefined,
              speedKmh: 24,
            }
          : d,
      ),
    );
  };

  const handleSimulateGpsMove = () => {
    setDrivers((prev) =>
      prev.map((d) => {
        if (d.status === 'ISSUE') return d;
        const dx = Math.round((Math.random() - 0.5) * 18);
        const dy = Math.round((Math.random() - 0.5) * 14);
        return {
          ...d,
          x: Math.max(90, Math.min(650, d.x + dx)),
          y: Math.max(95, Math.min(320, d.y + dy)),
          speedKmh: d.status === 'ON_DELIVERY' ? Math.floor(20 + Math.random() * 16) : 0,
        };
      }),
    );
  };

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    dangerBadge?: boolean;
  }> = [
    { key: 'overview', label: 'Overview & Grafik', icon: <BarChart3 size={16} /> },
    {
      key: 'livemap',
      label: 'Live Map & Driver',
      icon: <MapIcon size={16} />,
      badge: issueDriversCount,
      dangerBadge: true,
    },
    { key: 'orders', label: 'Monitor Order Live', icon: <Package size={16} /> },
    {
      key: 'dispatch',
      label: 'Fallback Dispatch',
      icon: <Radio size={16} />,
      badge: fallbackOrders.length,
      dangerBadge: true,
    },
    { key: 'kyc', label: 'Verifikasi KYC', icon: <Users size={16} />, badge: pendingKycCount },
    { key: 'settlement', label: 'Settlement & Ledger', icon: <ShieldCheck size={16} /> },
    {
      key: 'withdraw',
      label: 'Antrean Withdraw',
      icon: <Wallet size={16} />,
      badge: pendingWithdrawCount,
    },
    { key: 'geofence', label: 'Geofencing Zona', icon: <MapPin size={16} /> },
    { key: 'config', label: 'Tarif & Promo', icon: <Settings size={16} /> },
    {
      key: 'helpdesk',
      label: 'Helpdesk CS',
      icon: <Headphones size={16} />,
      badge: openTicketCount,
    },
  ];

  const activeNav = navItems.find((n) => n.key === tab) ?? navItems[0]!;
  const selectedTicket = tickets.find((t) => t.id === activeTicketId) ?? tickets[0];

  const filteredOrders = orders.filter((o) => {
    const statusOk = orderFilter === 'ALL' || o.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const qOk =
      !q ||
      o.code.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      o.merchant.toLowerCase().includes(q) ||
      o.driver.toLowerCase().includes(q);
    return statusOk && qOk;
  });

  const selectTab = (key: TabKey) => {
    setTab(key);
    setDrawerOpen(false);
  };

  return (
    <div className="admin-shell">
      {/* Mobile Topbar */}
      <div className="admin-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="admin-mobile-menu-btn"
            aria-label="Buka menu admin"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 15,
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Puro Ops · {activeNav.label}
            </div>
            <div style={{ fontSize: 11, color: '#9cd8bb' }}>
              Sandbox Mode · Purworejo
            </div>
          </div>
        </div>
        <Link
          href="/"
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#d9f2e5',
            padding: '5px 10px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.22)',
          }}
        >
          Beranda
        </Link>
      </div>

      {/* Mobile Drawer Backdrop */}
      <div
        className={`admin-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`}>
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
              style={{ borderRadius: 9, border: '1.5px solid #F6C945' }}
            />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>
                Puro Command
              </div>
              <div style={{ fontSize: 11, color: '#9cd8bb' }}>Ops Center · Purworejo</div>
            </div>
          </div>
          {drawerOpen && (
            <button
              type="button"
              className="admin-mobile-menu-btn"
              aria-label="Tutup menu admin"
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
            onClick={() => selectTab(item.key)}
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
                  background: item.dangerBadge ? '#E11D48' : '#2563EB',
                  color: '#fff',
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

        <div style={{ marginTop: 'auto', paddingTop: 14 }}>
          <Link
            href="/"
            className="admin-btn"
            style={{
              width: '100%',
              background: 'transparent',
              color: '#cde3d7',
              borderColor: 'rgba(255,255,255,0.22)',
              fontSize: 12.5,
            }}
          >
            ← Lihat Landing Page
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        <div className="admin-content">
          {/* Top Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <p className="admin-chart-eyebrow">
                PRODUCTION SANDBOX · KABUPATEN PURWOREJO
              </p>
              <h1 style={{ margin: 0, fontSize: 'clamp(20px, 2.4vw, 26px)', color: '#101828' }}>
                {activeNav.label}
              </h1>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {issueDriversCount > 0 && (
                <button
                  type="button"
                  className="admin-btn"
                  style={{
                    background: '#FFE4E6',
                    borderColor: '#FDA4AF',
                    color: '#BE123C',
                  }}
                  onClick={() => setTab('livemap')}
                >
                  <AlertTriangle size={14} /> {issueDriversCount} Driver Terkendala
                </button>
              )}
              <span
                className="admin-badge"
                style={{
                  background: '#E8F6EE',
                  color: '#0F663C',
                  border: '1px solid #BBF7D0',
                  padding: '6px 10px',
                  fontSize: 12,
                }}
              >
                Midtrans H+1–H+2 · Tanpa Dana Talangan
              </span>
            </div>
          </div>

          {/* 1. OVERVIEW & GRAFIK */}
          {tab === 'overview' && (
            <>
              <div className="admin-kpi-grid">
                <div className="admin-card" style={{ borderTop: '3px solid #168A52' }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#667085' }}>
                    Order Hari Ini
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginTop: 3 }}>
                    89 Order
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#168A52', fontWeight: 700 }}>
                    +18,6% vs kemarin · 94,4% selesai
                  </p>
                </div>

                <div className="admin-card" style={{ borderTop: '3px solid #6D3BB3' }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#667085' }}>
                    GMV &amp; Pendapatan Puro
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginTop: 3 }}>
                    Rp3.420.000
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#6D3BB3', fontWeight: 700 }}>
                    Bersih Puro: Rp382.000 (Komisi+Fee)
                  </p>
                </div>

                <div className="admin-card" style={{ borderTop: '3px solid #E11D48' }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#667085' }}>
                    Armada &amp; Kendala Live
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginTop: 3 }}>
                    {drivers.length} Aktif · {issueDriversCount} Alert
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#BE123C', fontWeight: 700 }}>
                    {issueDriversCount > 0 ? 'Bayan, Kutoarjo & Banyuurip' : 'Semua armada lancar'}
                  </p>
                </div>

                <div className="admin-card" style={{ borderTop: '3px solid #F5B82E' }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#667085' }}>
                    Dana Pending Kliring
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, marginTop: 3 }}>
                    {rp(pendingSettlementRp)}
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#667085', fontWeight: 600 }}>
                    {pendingWithdrawCount} withdraw menunggu transfer
                  </p>
                </div>
              </div>

              {/* Complete Interactive Charts */}
              <AdminCharts />

              {/* Quick Operational Actions */}
              <div className="admin-card">
                <h3 className="admin-card-title" style={{ margin: '0 0 10px' }}>
                  Aksi Cepat Operasional Hari Ini
                </h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="admin-btn admin-btn-green" onClick={() => setTab('livemap')}>
                    <MapIcon size={14} /> Buka Live Map Driver ({issueDriversCount} Kendala)
                  </button>
                  <button type="button" className="admin-btn admin-btn-yellow" onClick={() => setTab('settlement')}>
                    <ShieldCheck size={14} /> Rilis Settlement Midtrans
                  </button>
                  <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setTab('helpdesk')}>
                    <Headphones size={14} /> Inbox Helpdesk CS ({openTicketCount})
                  </button>
                  <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setTab('kyc')}>
                    <Users size={14} /> Review KYC ({pendingKycCount})
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 2. LIVE MAP & DRIVER TERKENDALA */}
          {tab === 'livemap' && (
            <PurworejoFleetMap
              drivers={drivers}
              onReassignDriver={handleReassignDriver}
              onResolveIssue={handleResolveDriverIssue}
              onSimulateMove={handleSimulateGpsMove}
            />
          )}

          {/* 3. MONITOR ORDER LIVE */}
          {tab === 'orders' && (
            <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
              <div className="admin-map-toolbar">
                <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
                  <Search
                    size={15}
                    color="#667085"
                    style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Cari kode order, pembeli, warung, driver..."
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 34px',
                      borderRadius: 9,
                      border: '1px solid #D0D5DD',
                      fontSize: 13,
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['ALL', 'Semua'],
                      ['ISSUE_DELAY', 'Terkendala'],
                      ['ON_DELIVERY', 'Di Jalan'],
                      ['NEEDS_ADMIN_DISPATCH', 'Fallback'],
                      ['COMPLETED', 'Selesai'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setOrderFilter(k)}
                      className={`admin-filter-chip ${orderFilter === k ? 'active' : ''}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Layanan</th>
                      <th>Pembeli &amp; UMKM</th>
                      <th>Driver / Mode</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <strong>{o.code}</strong>
                          <div style={{ fontSize: 11.5, color: '#667085' }}>
                            {o.time} · {o.area}
                          </div>
                        </td>
                        <td>
                          <span className="admin-badge" style={{ background: '#F3ECFC', color: '#5B2C98' }}>
                            {o.service}
                          </span>
                        </td>
                        <td>
                          <strong>{o.customer}</strong>
                          <div style={{ fontSize: 12, color: '#667085' }}>{o.merchant}</div>
                        </td>
                        <td style={{ fontSize: 12.5 }}>{o.driver}</td>
                        <td className="tabular-nums">
                          <strong>{rp(o.totalRp)}</strong>
                          <div style={{ fontSize: 11, color: '#667085' }}>{o.payment}</div>
                        </td>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              background:
                                o.status === 'ISSUE_DELAY' || o.status === 'NEEDS_ADMIN_DISPATCH'
                                  ? '#FFE4E6'
                                  : o.status === 'COMPLETED'
                                  ? '#E8F6EE'
                                  : '#EFF6FF',
                              color:
                                o.status === 'ISSUE_DELAY' || o.status === 'NEEDS_ADMIN_DISPATCH'
                                  ? '#BE123C'
                                  : o.status === 'COMPLETED'
                                  ? '#0F663C'
                                  : '#1D4ED8',
                            }}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td>
                          {o.status !== 'COMPLETED' ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost"
                              style={{ padding: '5px 9px', fontSize: 12 }}
                              onClick={() =>
                                setOrders((prev) =>
                                  prev.map((row) =>
                                    row.id === o.id
                                      ? { ...row, status: 'COMPLETED' }
                                      : row,
                                  ),
                                )
                              }
                            >
                              Tandai Selesai
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                              ✓ Beres
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. FALLBACK DISPATCH */}
          {tab === 'dispatch' && (
            <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
              <div>
                <h3 className="admin-card-title" style={{ margin: '0 0 4px' }}>
                  Fallback Manual Dispatch (Auto-Offer 30 dtk Timeout)
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: '#667085' }}>
                  Order di bawah melewati 5 kandidat auto-offer BullMQ dan perlu ditugaskan langsung ke driver online terdekat.
                </p>
              </div>
              {fallbackOrders.length === 0 ? (
                <div className="admin-toast">
                  <CheckCircle2 size={16} /> Semua antrean fallback dispatch sudah tertangani!
                </div>
              ) : (
                fallbackOrders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      padding: 14,
                      borderRadius: 12,
                      background: '#FEF7E0',
                      border: '1px solid #FDE68A',
                    }}
                  >
                    <div>
                      <strong>
                        {o.code} · {o.merchant} ({o.area})
                      </strong>
                      <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#475467' }}>
                        Pembeli: {o.customer} · {rp(o.totalRp)} ({o.payment}) · Driver terdekat: Slamet Riyadi (0,9 km)
                      </p>
                    </div>
                    <button
                      type="button"
                      className="admin-btn admin-btn-green"
                      onClick={() =>
                        setOrders((prev) =>
                          prev.map((row) =>
                            row.id === o.id
                              ? {
                                  ...row,
                                  status: 'ON_DELIVERY',
                                  driver: 'Slamet Riyadi (Manual Dispatch)',
                                }
                              : row,
                          ),
                        )
                      }
                    >
                      Tugaskan ke Slamet Riyadi
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 5. VERIFIKASI KYC + PREVIEW DOKUMEN */}
          {tab === 'kyc' && (
            <div className="admin-card">
              <h3 className="admin-card-title" style={{ margin: '0 0 12px' }}>
                Antrean Verifikasi KYC UMKM &amp; Driver (Presigned Private Storage)
              </h3>
              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>Peran</th>
                      <th>Nama / Usaha</th>
                      <th>Kecamatan</th>
                      <th>Berkas KYC</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kycList.map((k) => (
                      <tr key={k.id}>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              background: k.role === 'UMKM' ? '#F3ECFC' : '#FEF7E0',
                              color: k.role === 'UMKM' ? '#5B2C98' : '#92400E',
                            }}
                          >
                            {k.role}
                          </span>
                        </td>
                        <td>
                          <strong>{k.name}</strong>
                          <div style={{ fontSize: 11.5, color: '#667085' }}>{k.plateOrStore}</div>
                        </td>
                        <td>{k.district}</td>
                        <td>{k.docs}</td>
                        <td>
                          <strong>{k.status}</strong>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="admin-btn admin-btn-ghost"
                              style={{ padding: '5px 9px', fontSize: 12 }}
                              onClick={() => setPreviewKyc(k)}
                            >
                              <Eye size={13} /> Cek Dokumen
                            </button>
                            {k.status === 'PENDING' && (
                              <button
                                type="button"
                                className="admin-btn admin-btn-green"
                                style={{ padding: '5px 9px', fontSize: 12 }}
                                onClick={() =>
                                  setKycList((prev) =>
                                    prev.map((row) =>
                                      row.id === k.id ? { ...row, status: 'APPROVED' } : row,
                                    ),
                                  )
                                }
                              >
                                Setujui
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. SETTLEMENT MIDTRANS & IMMUTABLE LEDGER */}
          {tab === 'settlement' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                <div className="admin-card" style={{ borderTop: '3px solid #6D3BB3' }}>
                  <p style={{ margin: 0, fontSize: 12, color: '#667085', fontWeight: 700 }}>
                    Total Pending Balance Mitra &amp; Driver
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 25, fontWeight: 800, marginTop: 4 }}>
                    {rp(pendingSettlementRp)}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#667085' }}>
                    Menunggu kliring Midtrans ke Rekening Operasional Puro
                  </p>
                </div>

                <div className="admin-card" style={{ borderTop: '3px solid #168A52' }}>
                  <p style={{ margin: 0, fontSize: 12, color: '#667085', fontWeight: 700 }}>
                    Saldo Available Siap Tarik (Terkonfirmasi Bank)
                  </p>
                  <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontSize: 25, fontWeight: 800, marginTop: 4 }}>
                    {rp(availableReleasedRp)}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                    100% didukung kas riil di bank — tanpa dana talangan
                  </p>
                </div>
              </div>

              <div className="admin-card" style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h3 className="admin-card-title" style={{ margin: 0 }}>
                      Batch Kliring Midtrans #SB-20261230-01
                    </h3>
                    <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#667085' }}>
                      Konfirmasi ketika dana payout Midtrans H+1–H+2 hari kerja telah mendarat di rekening bank Puro.
                    </p>
                  </div>
                  {!settlementDone ? (
                    <button
                      type="button"
                      className="admin-btn admin-btn-green"
                      onClick={() => {
                        const released = pendingSettlementRp;
                        setAvailableReleasedRp((v) => v + released);
                        setPendingSettlementRp(0);
                        setSettlementDone(true);
                        setLedger((prev) => [
                          {
                            id: `TX-${Math.floor(9100 + Math.random() * 800)}`,
                            time: 'Baru saja',
                            account: 'Batch Midtrans #SB-20261230-01',
                            role: 'Platform',
                            type: 'SETTLEMENT_RELEASE',
                            amountRp: released,
                            ref: 'Pending → Available (atomic lock)',
                          },
                          ...prev,
                        ]);
                      }}
                    >
                      <Landmark size={15} /> Konfirmasi Dana Masuk &amp; Rilis {rp(pendingSettlementRp)}
                    </button>
                  ) : (
                    <span className="admin-toast">
                      <CheckCircle2 size={15} /> Batch Rilis Berhasil — Saldo Tersedia Diperbarui!
                    </span>
                  )}
                </div>
              </div>

              {/* Immutable Ledger Table */}
              <div className="admin-card">
                <h3 className="admin-card-title" style={{ margin: '0 0 10px' }}>
                  Buku Besar Wallet (Append-Only / Immutable Ledger)
                </h3>
                <div className="table-wrap">
                  <table className="softy-table">
                    <thead>
                      <tr>
                        <th>ID Mutasi</th>
                        <th>Waktu</th>
                        <th>Akun</th>
                        <th>Tipe Ledger</th>
                        <th>Nominal</th>
                        <th>Referensi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledger.map((tx) => (
                        <tr key={tx.id}>
                          <td><strong>{tx.id}</strong></td>
                          <td style={{ fontSize: 12, color: '#667085' }}>{tx.time}</td>
                          <td>{tx.account}</td>
                          <td>
                            <span className="admin-badge" style={{ background: '#F1F5F3', color: '#101828' }}>
                              {tx.type}
                            </span>
                          </td>
                          <td
                            className="tabular-nums"
                            style={{
                              fontWeight: 800,
                              color: tx.amountRp < 0 ? '#E11D48' : '#168A52',
                            }}
                          >
                            {tx.amountRp > 0 ? `+${rp(tx.amountRp)}` : `-${rp(Math.abs(tx.amountRp))}`}
                          </td>
                          <td style={{ fontSize: 12, color: '#475467' }}>{tx.ref}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 7. ANTREAN WITHDRAW */}
          {tab === 'withdraw' && (
            <div className="admin-card">
              <h3 className="admin-card-title" style={{ margin: '0 0 12px' }}>
                Antrean Pencairan Saldo (ManualAdminPayoutAdapter · Siap Upgrade Iris)
              </h3>
              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>Pemohon</th>
                      <th>Peran</th>
                      <th>Rekening Tujuan</th>
                      <th>Nominal</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withdraws.map((w) => (
                      <tr key={w.id}>
                        <td><strong>{w.owner}</strong></td>
                        <td>{w.role}</td>
                        <td>{w.bank}</td>
                        <td className="tabular-nums"><strong>{rp(w.amountRp)}</strong></td>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              background: w.status === 'PAID' ? '#E8F6EE' : '#FEF7E0',
                              color: w.status === 'PAID' ? '#0F663C' : '#92400E',
                            }}
                          >
                            {w.status} {w.ref ? `(${w.ref})` : ''}
                          </span>
                        </td>
                        <td>
                          {w.status === 'REQUESTED' ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn-green"
                              style={{ padding: '6px 10px', fontSize: 12 }}
                              onClick={() => {
                                const ref = `TR-${Math.floor(100000 + Math.random() * 900000)}`;
                                setWithdraws((prev) =>
                                  prev.map((row) =>
                                    row.id === w.id ? { ...row, status: 'PAID', ref } : row,
                                  ),
                                );
                                setLedger((prev) => [
                                  {
                                    id: `TX-${Math.floor(9200 + Math.random() * 700)}`,
                                    time: 'Baru saja',
                                    account: w.owner,
                                    role: w.role,
                                    type: 'WITHDRAW_PAID',
                                    amountRp: -w.amountRp,
                                    ref: `Transfer ${ref}`,
                                  },
                                  ...prev,
                                ]);
                              }}
                            >
                              Tandai Sudah Transfer
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
                              ✓ Selesai
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. GEOFENCING PURWOREJO */}
          {tab === 'geofence' && (
            <div className="admin-card">
              <h3 className="admin-card-title" style={{ margin: '0 0 6px' }}>
                Geofencing Kecamatan — Eksklusif Kabupaten Purworejo (PostGIS)
              </h3>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: '#667085' }}>
                Delivery &amp; PuroKirim hanya menerima titik tujuan di kecamatan aktif. Self-Pickup tetap aktif se-Kabupaten Purworejo.
              </p>
              <div className="admin-zone-grid">
                {[
                  { name: 'Purworejo', wave: 'Wave 1' },
                  { name: 'Banyuurip', wave: 'Wave 1' },
                  { name: 'Bayan', wave: 'Wave 1' },
                  { name: 'Kutoarjo', wave: 'Wave 1' },
                  { name: 'Loano', wave: 'Wave 2' },
                  { name: 'Purwodadi', wave: 'Wave 2' },
                  { name: 'Grabag', wave: 'Wave 2' },
                  { name: 'Kemiri', wave: 'Wave 3' },
                  { name: 'Kaligesing', wave: 'Wave 3' },
                  { name: 'Bagelen', wave: 'Wave 3' },
                ].map((z) => {
                  const isOn = activeZones.includes(z.name);
                  return (
                    <div
                      key={z.name}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 11,
                        border: `1px solid ${isOn ? '#A7DFC1' : '#E4E7EC'}`,
                        background: isOn ? '#E8F6EE' : '#F8FAFC',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 13.5 }}>{z.name}</strong>
                        <div style={{ fontSize: 11.5, color: '#667085' }}>
                          {z.wave} · {isOn ? 'Delivery Aktif' : 'Self-Pickup Saja'}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`admin-btn ${isOn ? 'admin-btn-green' : 'admin-btn-ghost'}`}
                        style={{ padding: '5px 10px', fontSize: 11.5 }}
                        onClick={() =>
                          setActiveZones((prev) =>
                            prev.includes(z.name)
                              ? prev.filter((x) => x !== z.name)
                              : [...prev, z.name],
                          )
                        }
                      >
                        {isOn ? 'Aktif' : 'Aktifkan'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 9. TARIF, KOMISI & PROMO */}
          {tab === 'config' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="admin-card">
                <h3 className="admin-card-title" style={{ margin: '0 0 12px' }}>
                  Konfigurasi Tarif &amp; Komisi Dinamis (SystemConfig)
                </h3>
                <div className="grid-2" style={{ gap: 12 }}>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    Komisi UMKM (%)
                    <input
                      type="number"
                      value={merchantComm}
                      onChange={(e) => setMerchantComm(Number(e.target.value))}
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #D0D5DD' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    Potongan Ongkir Driver (%)
                    <input
                      type="number"
                      value={driverComm}
                      onChange={(e) => setDriverComm(Number(e.target.value))}
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #D0D5DD' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    Biaya Layanan Aplikasi — Delivery (Rp)
                    <input
                      type="number"
                      value={deliveryFeeBuyer}
                      onChange={(e) => setDeliveryFeeBuyer(Number(e.target.value))}
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #D0D5DD' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    Biaya Layanan Aplikasi — Self-Pickup (Rp)
                    <input
                      type="number"
                      value={pickupFeeBuyer}
                      onChange={(e) => setPickupFeeBuyer(Number(e.target.value))}
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #D0D5DD' }}
                    />
                  </label>
                  <label style={{ display: 'grid', gap: 4, fontSize: 12.5, fontWeight: 700 }}>
                    Batas Maksimal Transaksi COD (Rp)
                    <input
                      type="number"
                      value={codLimit}
                      onChange={(e) => setCodLimit(Number(e.target.value))}
                      style={{ padding: '9px 11px', borderRadius: 9, border: '1px solid #D0D5DD' }}
                    />
                  </label>
                </div>
                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-green"
                    onClick={() => {
                      setConfigSaved(true);
                      setTimeout(() => setConfigSaved(false), 3000);
                    }}
                  >
                    Simpan Konfigurasi Tarif
                  </button>
                  {configSaved && (
                    <span className="admin-toast">
                      <CheckCircle2 size={14} /> Tersimpan! Berlaku pada order baru berikutnya.
                    </span>
                  )}
                </div>
              </div>

              {/* Promo Voucher Manager */}
              <div className="admin-card">
                <h3 className="admin-card-title" style={{ margin: '0 0 10px' }}>
                  <Tag size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Manajemen Voucher Promo Puro
                </h3>
                <div style={{ display: 'grid', gap: 8 }}>
                  {promos.map((p) => (
                    <div
                      key={p.code}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid #E4E7EC',
                      }}
                    >
                      <div>
                        <strong>{p.code}</strong> · {p.title}
                        <div style={{ fontSize: 12, color: '#667085' }}>
                          Diskon {rp(p.discountRp)} (Min. {rp(p.minOrderRp)}) · Terpakai {p.usedCount}/{p.quota}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`admin-btn ${p.active ? 'admin-btn-green' : 'admin-btn-ghost'}`}
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() =>
                          setPromos((prev) =>
                            prev.map((row) =>
                              row.code === p.code ? { ...row, active: !row.active } : row,
                            ),
                          )
                        }
                      >
                        {p.active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 10. HELPDESK & LIVE CHAT CS */}
          {tab === 'helpdesk' && (
            <div className="admin-map-layout">
              <div className="admin-card" style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
                <h3 className="admin-card-title" style={{ margin: '0 0 4px' }}>
                  Inbox Tiket CS ({openTicketCount} Terbuka)
                </h3>
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setActiveTicketId(t.id)}
                    style={{
                      padding: '11px 12px',
                      borderRadius: 10,
                      border: `1.5px solid ${
                        selectedTicket?.id === t.id ? '#168A52' : '#E4E7EC'
                      }`,
                      background: selectedTicket?.id === t.id ? '#F4FBF7' : '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span
                        className="admin-badge"
                        style={{
                          background: t.priority === 'URGENT' ? '#FFE4E6' : '#F3ECFC',
                          color: t.priority === 'URGENT' ? '#BE123C' : '#5B2C98',
                        }}
                      >
                        {t.priority} · {t.role}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#667085' }}>
                        {t.status}
                      </span>
                    </div>
                    <strong style={{ display: 'block', fontSize: 13.5, marginTop: 5 }}>
                      {t.subject}
                    </strong>
                    <span style={{ fontSize: 11.5, color: '#667085' }}>
                      {t.code} · Order #{t.orderCode}
                    </span>
                  </div>
                ))}
              </div>

              {selectedTicket && (
                <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: 15 }}>{selectedTicket.subject}</strong>
                      <div style={{ fontSize: 12, color: '#667085' }}>
                        {selectedTicket.role} · {selectedTicket.code} · #{selectedTicket.orderCode}
                      </div>
                    </div>
                    {selectedTicket.status === 'OPEN' && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-green"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() =>
                          setTickets((prev) =>
                            prev.map((row) =>
                              row.id === selectedTicket.id ? { ...row, status: 'RESOLVED' } : row,
                            ),
                          )
                        }
                      >
                        Tandai Selesai
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gap: 8,
                      background: '#F6F8F7',
                      borderRadius: 10,
                      padding: 12,
                      minHeight: 200,
                      alignContent: 'start',
                    }}
                  >
                    {selectedTicket.messages.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          justifySelf: m.from === 'CS' ? 'end' : 'start',
                          maxWidth: '85%',
                          background: m.from === 'CS' ? '#168A52' : '#FFFFFF',
                          color: m.from === 'CS' ? '#FFFFFF' : '#101828',
                          padding: '9px 12px',
                          borderRadius: 11,
                          fontSize: 13,
                          boxShadow: '0 1px 2px rgba(16,24,40,0.06)',
                        }}
                      >
                        <div>{m.text}</div>
                        <div
                          style={{
                            fontSize: 10,
                            opacity: 0.75,
                            marginTop: 3,
                            textAlign: 'right',
                          }}
                        >
                          {m.from} · {m.time}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={csReplyDraft}
                      onChange={(e) => setCsReplyDraft(e.target.value)}
                      placeholder="Balas langsung ke pengguna..."
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: 9,
                        border: '1px solid #D0D5DD',
                        fontSize: 13,
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-green"
                      onClick={() => {
                        if (!csReplyDraft.trim()) return;
                        const text = csReplyDraft.trim();
                        setCsReplyDraft('');
                        setTickets((prev) =>
                          prev.map((row) =>
                            row.id === selectedTicket.id
                              ? {
                                  ...row,
                                  messages: [
                                    ...row.messages,
                                    { from: 'CS', text, time: 'Baru saja' },
                                  ],
                                }
                              : row,
                          ),
                        );
                      }}
                    >
                      <Send size={14} /> Kirim
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Simulated KYC Private Presigned Document Preview Modal */}
      {previewKyc && (
        <div className="admin-modal-overlay" onClick={() => setPreviewKyc(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <p className="admin-chart-eyebrow">PRESIGNED PRIVATE KYC (EXPIRE 5 MENIT)</p>
                <h3 style={{ margin: 0, fontSize: 17 }}>{previewKyc.name}</h3>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                style={{ padding: 6 }}
                onClick={() => setPreviewKyc(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                background: '#F6F8F7',
                borderRadius: 12,
                padding: 14,
                display: 'grid',
                gap: 6,
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              <div><strong>Peran:</strong> {previewKyc.role} · {previewKyc.district}</div>
              <div><strong>NIK KTP:</strong> {previewKyc.nik} (Valid format 3306 Purworejo)</div>
              <div><strong>Detail Usaha / Kendaraan:</strong> {previewKyc.plateOrStore}</div>
              <div><strong>Berkas Terunggah:</strong> {previewKyc.docs}</div>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() => {
                  setKycList((prev) =>
                    prev.map((row) =>
                      row.id === previewKyc.id ? { ...row, status: 'REJECTED' } : row,
                    ),
                  );
                  setPreviewKyc(null);
                }}
              >
                Tolak KYC
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-green"
                onClick={() => {
                  setKycList((prev) =>
                    prev.map((row) =>
                      row.id === previewKyc.id ? { ...row, status: 'APPROVED' } : row,
                    ),
                  );
                  setPreviewKyc(null);
                }}
              >
                Verifikasi &amp; Aktifkan Mitra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
