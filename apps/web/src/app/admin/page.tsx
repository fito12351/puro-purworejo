'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Headphones,
  LayoutDashboard,
  MapPin,
  Menu,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  calculateOrderBreakdown,
  DEFAULT_SYSTEM_CONFIG,
  type SystemConfig,
  WAVE_1_PURWOREJO_ZONES,
} from '@puro/shared';

type AdminTab =
  | 'overview'
  | 'verifikasi'
  | 'dispatch'
  | 'settlement'
  | 'withdraw'
  | 'geofence'
  | 'config'
  | 'cs';

function rp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const [zones, setZones] = useState([
    ...WAVE_1_PURWOREJO_ZONES.map((z) => ({ ...z })),
    { code: 'LOANO', name: 'Kecamatan Loano', wave: 2, isActive: false },
    { code: 'GEBANG', name: 'Kecamatan Gebang', wave: 2, isActive: false },
    { code: 'PURWODADI', name: 'Kecamatan Purwodadi', wave: 2, isActive: false },
    { code: 'KEMIRI', name: 'Kecamatan Kemiri', wave: 2, isActive: false },
    { code: 'KALIGESING', name: 'Kecamatan Kaligesing', wave: 2, isActive: false },
  ]);

  const [pendingMitra, setPendingMitra] = useState([
    {
      id: 'M-01',
      name: 'Warung Dawet Ireng Mbak Sari',
      type: 'PuroMitra (PuroFood)',
      area: 'Bayan, Purworejo',
      bank: 'BRI • 3120-01-xxxx',
      status: 'PENDING',
    },
    {
      id: 'D-01',
      name: 'Agus Setiawan (Honda Beat AA 4512 CL)',
      type: 'PuroDriver',
      area: 'Kutoarjo, Purworejo',
      bank: 'DANA • 0857-xxxx-881',
      status: 'PENDING',
    },
  ]);

  const [settlementReleased, setSettlementReleased] = useState(false);

  const [withdraws, setWithdraws] = useState([
    {
      code: 'WD-20261230-001',
      partner: 'Warung Bu Siti (PuroMitra)',
      bank: 'BRI 3120-01-88912 a.n. Siti Aminah',
      amountRp: 285_000,
      status: 'REQUESTED' as 'REQUESTED' | 'COMPLETED',
    },
    {
      code: 'WD-20261230-002',
      partner: 'Rudi Hartono (PuroDriver)',
      bank: 'BCA 2240-99123 a.n. Rudi Hartono',
      amountRp: 144_000,
      status: 'REQUESTED' as 'REQUESTED' | 'COMPLETED',
    },
  ]);

  const [tickets, setTickets] = useState([
    {
      code: 'CS-20261230-004',
      role: 'DRIVER',
      orderCode: 'PURO-20261230-0019',
      priority: 'URGENT',
      subject: 'Pembeli COD tidak mengangkat telepon > 12 menit di titik antar',
      status: 'OPEN' as 'OPEN' | 'RESOLVED',
    },
    {
      code: 'CS-20261230-003',
      role: 'BUYER',
      orderCode: 'PURO-20261230-0014',
      priority: 'HIGH',
      subject: 'Es teh tumpah sedikit saat sampai, mohon bantuan pengecekan',
      status: 'OPEN' as 'OPEN' | 'RESOLVED',
    },
  ]);

  const [needsDispatch, setNeedsDispatch] = useState([
    {
      orderCode: 'PURO-20261230-0021',
      service: 'PURO_KIRIM',
      route: 'Alun-Alun Purworejo → Stasiun Kutoarjo (10,4 km)',
      attempts: 5,
      assignedDriver: '' as string,
    },
  ]);

  const previewSim = calculateOrderBreakdown({
    serviceType: 'PURO_FOOD',
    fulfillmentType: 'DELIVERY',
    itemsSubtotalRp: 30_000,
    distanceMeters: 3000,
    config,
  });

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] =
    [
      { id: 'overview', label: 'Overview KPI', icon: LayoutDashboard },
      {
        id: 'verifikasi',
        label: 'Verifikasi Mitra',
        icon: Users,
        badge: pendingMitra.filter((m) => m.status === 'PENDING').length,
      },
      {
        id: 'dispatch',
        label: 'Fallback Dispatch',
        icon: Truck,
        badge: needsDispatch.filter((d) => !d.assignedDriver).length,
      },
      { id: 'settlement', label: 'Settlement Midtrans', icon: ShieldCheck },
      {
        id: 'withdraw',
        label: 'Antrean Withdraw',
        icon: Banknote,
        badge: withdraws.filter((w) => w.status === 'REQUESTED').length,
      },
      { id: 'geofence', label: 'Geofencing', icon: MapPin },
      { id: 'config', label: 'Tarif & Komisi', icon: Settings },
      {
        id: 'cs',
        label: 'Helpdesk CS',
        icon: Headphones,
        badge: tickets.filter((t) => t.status === 'OPEN').length,
      },
    ];

  const activeLabel = navItems.find((i) => i.id === tab)?.label ?? 'Dashboard';

  return (
    <div className="admin-shell">
      {/* Clean Sticky Mobile Topbar (Phone/Tablet) */}
      <header className="admin-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="admin-mobile-menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu admin"
          >
            <Menu size={19} />
          </button>
          <img
            src="/brand/icon-puro.png"
            alt="Puro"
            width={28}
            height={28}
            style={{ borderRadius: 7, border: '1.5px solid #F6C945' }}
          />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 17 }}>
            {activeLabel}
          </span>
        </div>
        <Link href="/" style={{ fontSize: 12, fontWeight: 700, color: '#F6C945' }}>
          Beranda
        </Link>
      </header>

      {/* Backdrop for Mobile Drawer */}
      <div
        className={`admin-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar (Desktop Sticky / Mobile Slide-Over Drawer) */}
      <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '0 6px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.14)',
            marginBottom: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/brand/icon-puro.png"
              alt="Puro"
              width={34}
              height={34}
              style={{ borderRadius: 8, border: '1.5px solid #F6C945' }}
            />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18 }}>
                Puro Admin
              </div>
              <div style={{ fontSize: 11, color: '#9bc4af' }}>Backoffice Purworejo</div>
            </div>
          </div>
          {drawerOpen && (
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu admin"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => {
                setTab(item.id);
                setDrawerOpen(false);
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                <Icon size={16} />
                {item.label}
              </span>
              {item.badge ? (
                <span
                  className="admin-badge"
                  style={{
                    background: tab === item.id ? 'var(--puro-ink)' : 'var(--puro-danger)',
                    color: '#fff',
                  }}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}

        <div style={{ marginTop: 'auto', paddingTop: 16 }}>
          <Link
            href="/"
            style={{
              display: 'block',
              textAlign: 'center',
              padding: '9px 12px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.2)',
              fontSize: 13,
              fontWeight: 700,
              color: '#cde7da',
            }}
          >
            ← Lihat Landing Page
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        <div className="admin-content">
          {/* Compact Page Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              paddingBottom: 14,
              borderBottom: '1.5px solid #dce6e1',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--puro-secondary)' }}>
                PANEL OPERASIONAL · KABUPATEN PURWOREJO
              </div>
              <h1 style={{ fontSize: 24, marginTop: 2 }}>{activeLabel}</h1>
            </div>
            <span
              className="admin-badge"
              style={{
                background: 'var(--puro-surface-green)',
                color: 'var(--puro-primary-deep)',
                border: '1px solid #b8d9c8',
                padding: '6px 10px',
                fontSize: 12,
              }}
            >
              Settlement: Tanpa Dana Talangan (H+1–H+2 Hari Kerja)
            </span>
          </div>

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="admin-kpi-grid">
                {[
                  { label: 'Order Hari Ini', value: '64 Order', sub: '93,7% selesai sukses', accent: '#1F8A5B' },
                  {
                    label: 'GMV Hari Ini',
                    value: 'Rp2.480.000',
                    sub: 'Pendapatan Puro: Rp276.500',
                    accent: '#6D3BB3',
                  },
                  {
                    label: 'Driver Online',
                    value: '18 Driver',
                    sub: 'Wave 1: Purworejo – Kutoarjo',
                    accent: '#D4A017',
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="admin-card"
                    style={{ borderTop: `4px solid ${card.accent}` }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--puro-muted)' }}>
                      {card.label}
                    </div>
                    <div className="softy-price" style={{ fontSize: 24, margin: '4px 0' }}>
                      {card.value}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--puro-muted)' }}>{card.sub}</div>
                  </div>
                ))}
              </div>

              <div className="admin-card">
                <h2 style={{ fontSize: 17, marginBottom: 12 }}>Tindakan Cepat Hari Ini</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-accent"
                    onClick={() => setTab('settlement')}
                  >
                    Konfirmasi Batch Settlement Midtrans
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => setTab('withdraw')}
                  >
                    Antrean Withdraw ({withdraws.filter((w) => w.status === 'REQUESTED').length})
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setTab('cs')}
                  >
                    Inbox Helpdesk CS ({tickets.filter((t) => t.status === 'OPEN').length})
                  </button>
                </div>
              </div>
            </>
          )}

          {/* TAB: VERIFIKASI MITRA */}
          {tab === 'verifikasi' && (
            <div className="admin-card">
              <p style={{ margin: '0 0 14px', color: 'var(--puro-muted)', fontSize: 13.5 }}>
                Dokumen KYC (KTP, Selfie KTP, SIM C, STNK) diakses via <em>Presigned URL</em> 5
                menit dari bucket privat <code>puro-private-kyc</code>.
              </p>
              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nama Mitra</th>
                      <th>Role</th>
                      <th>Area</th>
                      <th>Rekening</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingMitra.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{m.id}</strong></td>
                        <td>{m.name}</td>
                        <td>{m.type}</td>
                        <td>{m.area}</td>
                        <td>{m.bank}</td>
                        <td>
                          {m.status === 'APPROVED' ? (
                            <span style={{ color: 'var(--puro-success)', fontWeight: 800 }}>
                              ✓ Disetujui
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn-primary"
                              onClick={() =>
                                setPendingMitra((prev) =>
                                  prev.map((x) => (x.id === m.id ? { ...x, status: 'APPROVED' } : x)),
                                )
                              }
                            >
                              Approve KYC
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: FALLBACK DISPATCH */}
          {tab === 'dispatch' && (
            <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <AlertTriangle size={18} color="var(--puro-danger)" />
                <strong>Order Eskalasi (`NEEDS_ADMIN_DISPATCH`) — Gagal Auto-Offer 5 Kandidat</strong>
              </div>
              {needsDispatch.map((ord) => (
                <div
                  key={ord.orderCode}
                  style={{
                    border: '1.5px solid #cfdcd5',
                    borderRadius: 10,
                    padding: 14,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    background: ord.assignedDriver ? 'var(--puro-surface-green)' : '#fffdf4',
                  }}
                >
                  <div>
                    <strong>{ord.orderCode}</strong> ({ord.service})
                    <div style={{ fontSize: 13.5, color: 'var(--puro-muted)' }}>{ord.route}</div>
                  </div>
                  {ord.assignedDriver ? (
                    <span style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--puro-primary-deep)' }}>
                      ✓ Ditugaskan ke {ord.assignedDriver}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() =>
                        setNeedsDispatch((prev) =>
                          prev.map((x) =>
                            x.orderCode === ord.orderCode
                              ? { ...x, assignedDriver: 'Budi Santoso (Kutoarjo)' }
                              : x,
                          ),
                        )
                      }
                    >
                      Assign Manual Driver
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB: SETTLEMENT MIDTRANS */}
          {tab === 'settlement' && (
            <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
              <div>
                <h2 style={{ fontSize: 18, marginBottom: 4 }}>
                  Konfirmasi Batch Settlement Midtrans (Pending → Available)
                </h2>
                <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 13.5 }}>
                  Cocokkan dana yang masuk ke rekening bank khusus Puro dari Midtrans MAP (H+1 s/d
                  H+2 hari kerja), lalu konfirmasi agar saldo berpindah atomik dari{' '}
                  <code>pending_balance</code> ke <code>available_balance</code>.
                </p>
              </div>
              <div
                style={{
                  background: settlementReleased ? 'var(--puro-surface-green)' : '#fffdf4',
                  border: '1.5px solid #cfdcd5',
                  borderRadius: 10,
                  padding: 16,
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    Batch STL-20261230-01 · 42 Transaksi QRIS/VA Lunas
                  </div>
                  <div className="softy-price" style={{ fontSize: 20, margin: '4px 0' }}>
                    Dana Masuk Bank: Rp1.842.000 (MDR QRIS: Rp0)
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--puro-muted)' }}>
                    PuroMitra: Rp1.387.000 · PuroDriver: Rp268.200
                  </div>
                </div>
                {settlementReleased ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 800,
                      fontSize: 13.5,
                      color: 'var(--puro-primary-deep)',
                    }}
                  >
                    <CheckCircle2 size={18} /> Batch Terkonfirmasi &amp; Saldo Dilepas
                  </span>
                ) : (
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => setSettlementReleased(true)}
                  >
                    Konfirmasi Cair → Lepas Saldo
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB: WITHDRAW */}
          {tab === 'withdraw' && (
            <div className="admin-card">
              <div className="table-wrap">
                <table className="softy-table">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Mitra</th>
                      <th>Tujuan Transfer</th>
                      <th>Nominal</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withdraws.map((w) => (
                      <tr key={w.code}>
                        <td><strong>{w.code}</strong></td>
                        <td>{w.partner}</td>
                        <td>{w.bank}</td>
                        <td className="softy-price">{rp(w.amountRp)}</td>
                        <td>
                          {w.status === 'COMPLETED' ? (
                            <span style={{ color: 'var(--puro-success)', fontWeight: 800 }}>
                              ✓ Selesai
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn-accent"
                              onClick={() =>
                                setWithdraws((prev) =>
                                  prev.map((x) =>
                                    x.code === w.code ? { ...x, status: 'COMPLETED' } : x,
                                  ),
                                )
                              }
                            >
                              Tandai Selesai
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: GEOFENCING */}
          {tab === 'geofence' && (
            <div className="admin-card">
              <p style={{ margin: '0 0 14px', color: 'var(--puro-muted)', fontSize: 13.5 }}>
                Aktifkan atau nonaktifkan zona kecamatan Purworejo untuk layanan <strong>Delivery</strong>{' '}
                tanpa update aplikasi Play Store. <em>Self-Pickup</em> tetap bebas se-Purworejo.
              </p>
              <div className="admin-zone-grid">
                {zones.map((z) => (
                  <div
                    key={z.code}
                    style={{
                      border: '1.5px solid #cfdcd5',
                      borderRadius: 10,
                      padding: 12,
                      background: z.isActive ? 'var(--puro-surface-green)' : '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{z.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--puro-muted)' }}>
                        Wave {z.wave} · {z.isActive ? 'Aktif' : 'Nonaktif'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`admin-btn ${z.isActive ? 'admin-btn-primary' : ''}`}
                      style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() =>
                        setZones((prev) =>
                          prev.map((x) =>
                            x.code === z.code ? { ...x, isActive: !x.isActive } : x,
                          ),
                        )
                      }
                    >
                      {z.isActive ? 'ON' : 'OFF'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CONFIG DINAMIS */}
          {tab === 'config' && (
            <div className="grid-2">
              <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
                <h2 style={{ fontSize: 17 }}>Pengaturan Tarif &amp; Komisi</h2>
                {[
                  { label: 'Komisi UMKM (bps: 500 = 5%)', key: 'merchantCommissionBps' as const },
                  { label: 'Potongan Ongkir Driver (bps: 1000 = 10%)', key: 'driverCommissionBps' as const },
                  { label: 'Biaya Layanan Delivery (Rp)', key: 'buyerFeeDeliveryRp' as const },
                  { label: 'Biaya Layanan Self-Pickup (Rp)', key: 'buyerFeeSelfPickupRp' as const },
                  { label: 'Ongkir Dasar 2 km Pertama (Rp)', key: 'baseDeliveryFeeRp' as const },
                  { label: 'Tarif Tambahan per km (Rp)', key: 'perKmDeliveryFeeRp' as const },
                  { label: 'Batas Maksimal COD (Rp)', key: 'maxCodAmountRp' as const },
                ].map((field) => (
                  <label key={field.key} style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700 }}>
                    {field.label}
                    <input
                      type="number"
                      value={config[field.key]}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value) || 0,
                        }))
                      }
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1.5px solid #b9cac1',
                        fontFamily: 'inherit',
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    />
                  </label>
                ))}
              </div>

              <div
                className="admin-card"
                style={{ background: '#fffdf4', alignSelf: 'start', display: 'grid', gap: 8 }}
              >
                <h2 style={{ fontSize: 17, marginBottom: 4 }}>
                  Simulasi Real-Time Order Rp30.000 (3 km)
                </h2>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span>Total Pembeli</span>
                  <strong className="softy-price">{rp(previewSim.grandTotalRp)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span>Ongkir Dihitung</span>
                  <strong className="softy-price">{rp(previewSim.deliveryFeeRp)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span>Hak Bersih PuroMitra</span>
                  <strong className="softy-price">{rp(previewSim.merchantNetEarningRp)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span>Hak Bersih PuroDriver</span>
                  <strong className="softy-price">{rp(previewSim.driverNetEarningRp)}</strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 15,
                    borderTop: '1px solid #e2dcc4',
                    paddingTop: 8,
                  }}
                >
                  <strong>Pendapatan Bersih Puro</strong>
                  <strong className="softy-price">{rp(previewSim.platformNetRevenueRp)}</strong>
                </div>
              </div>
            </div>
          )}

          {/* TAB: HELPDESK CS */}
          {tab === 'cs' && (
            <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
              <h2 style={{ fontSize: 17 }}>Inbox Tiket &amp; Live Chat Customer Service</h2>
              {tickets.map((t) => (
                <div
                  key={t.code}
                  style={{
                    border: '1.5px solid #cfdcd5',
                    borderRadius: 10,
                    padding: 14,
                    background: t.status === 'RESOLVED' ? 'var(--puro-surface-green)' : '#ffffff',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 4,
                        fontSize: 13,
                      }}
                    >
                      <span
                        className="admin-badge"
                        style={{
                          background:
                            t.priority === 'URGENT' ? 'var(--puro-danger)' : 'var(--puro-secondary)',
                          color: '#fff',
                        }}
                      >
                        {t.priority}
                      </span>
                      <strong>{t.code}</strong> · {t.role} · <code>{t.orderCode}</code>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{t.subject}</div>
                  </div>
                  {t.status === 'RESOLVED' ? (
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: 13,
                        color: 'var(--puro-primary-deep)',
                      }}
                    >
                      ✓ Terselesaikan
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={() =>
                        setTickets((prev) =>
                          prev.map((x) => (x.code === t.code ? { ...x, status: 'RESOLVED' } : x)),
                        )
                      }
                    >
                      Tandai Selesai
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
