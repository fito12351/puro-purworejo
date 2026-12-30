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
  Settings,
  ShieldCheck,
  Truck,
  Users,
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
      route: 'Alun-Alun Purworejo → Stasiun Kutoarjo (10.4 km)',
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
        label: 'Live & Fallback Dispatch',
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
      { id: 'geofence', label: 'Geofencing Purworejo', icon: MapPin },
      { id: 'config', label: 'Tarif & Komisi Dinamis', icon: Settings },
      {
        id: 'cs',
        label: 'Helpdesk CS',
        icon: Headphones,
        badge: tickets.filter((t) => t.status === 'OPEN').length,
      },
    ];

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '0 8px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.14)',
            marginBottom: 8,
          }}
        >
          <img
            src="/brand/icon-puro.png"
            alt="Puro"
            width={40}
            height={40}
            style={{ borderRadius: 10, border: '2px solid #F6C945' }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22 }}>
              Puro Admin
            </div>
            <div style={{ fontSize: 11, color: '#a5cbb7' }}>Backoffice Purworejo</div>
          </div>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Icon size={18} />
                {item.label}
              </span>
              {item.badge ? (
                <span
                  style={{
                    background: tab === item.id ? 'var(--puro-ink)' : 'var(--puro-danger)',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '1px 8px',
                    fontSize: 12,
                  }}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}

        <div style={{ marginTop: 'auto', paddingTop: 20 }}>
          <Link
            href="/"
            style={{
              display: 'block',
              textAlign: 'center',
              padding: '10px 12px',
              borderRadius: 12,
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

      {/* Main Workspace */}
      <main style={{ padding: '28px 32px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div>
            <div className="section-eyebrow">Panel Operasional · Kabupaten Purworejo</div>
            <h1 style={{ fontSize: 30 }}>
              {navItems.find((i) => i.id === tab)?.label ?? 'Dashboard'}
            </h1>
          </div>
          <span
            className="eyebrow-pill"
            style={{ background: 'var(--puro-surface-green)', color: 'var(--puro-primary-deep)' }}
          >
            Mode Settlement: Tanpa Dana Talangan (H+1–H+2 Hari Kerja)
          </span>
        </div>

        {/* TAB: OVERVIEW */}
        {tab === 'overview' && (
          <div style={{ display: 'grid', gap: 24 }}>
            <div className="grid-3">
              {[
                { label: 'Order Hari Ini', value: '64 Order', sub: '93.7% selesai sukses', bg: '#fff' },
                {
                  label: 'GMV Hari Ini',
                  value: 'Rp2.480.000',
                  sub: 'Pendapatan bersih Puro: Rp276.500',
                  bg: 'var(--puro-surface-yellow)',
                },
                {
                  label: 'Driver Online Purworejo',
                  value: '18 Driver',
                  sub: 'Wave 1: Purworejo Kota – Kutoarjo',
                  bg: 'var(--puro-surface-green)',
                },
              ].map((card) => (
                <div key={card.label} className="softy-card" style={{ padding: 22, background: card.bg }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--puro-muted)' }}>
                    {card.label}
                  </div>
                  <div className="softy-price" style={{ fontSize: 32, margin: '6px 0' }}>
                    {card.value}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--puro-muted)' }}>
                    {card.sub}
                  </div>
                </div>
              ))}
            </div>

            <div className="softy-card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: 22, marginBottom: 12 }}>Tindakan Cepat Hari Ini</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <button
                  type="button"
                  className="softy-btn softy-btn-accent"
                  style={{ padding: '10px 18px' }}
                  onClick={() => setTab('settlement')}
                >
                  Konfirmasi Batch Settlement Midtrans
                </button>
                <button
                  type="button"
                  className="softy-btn softy-btn-primary"
                  style={{ padding: '10px 18px' }}
                  onClick={() => setTab('withdraw')}
                >
                  Proses Antrean Withdraw ({withdraws.filter((w) => w.status === 'REQUESTED').length})
                </button>
                <button
                  type="button"
                  className="softy-btn softy-btn-secondary"
                  style={{ padding: '10px 18px' }}
                  onClick={() => setTab('cs')}
                >
                  Buka Inbox Helpdesk CS ({tickets.filter((t) => t.status === 'OPEN').length})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: VERIFIKASI MITRA */}
        {tab === 'verifikasi' && (
          <div className="softy-card" style={{ padding: 24 }}>
            <p style={{ marginTop: 0, color: 'var(--puro-muted)', fontSize: 14 }}>
              Dokumen KYC (KTP, Selfie KTP, SIM C, STNK) dibuka melalui <em>Presigned URL</em> privat
              berdurasi 5 menit (bucket <code>puro-private-kyc</code>).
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
                            className="softy-btn softy-btn-primary"
                            style={{ padding: '6px 14px', fontSize: 13 }}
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
          <div className="softy-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <AlertTriangle color="var(--puro-danger)" />
              <strong>Order Eskalasi (`NEEDS_ADMIN_DISPATCH`) — Gagal Auto-Offer 5 Kandidat</strong>
            </div>
            {needsDispatch.map((ord) => (
              <div
                key={ord.orderCode}
                style={{
                  border: '2px solid var(--puro-ink)',
                  borderRadius: 16,
                  padding: 16,
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  background: ord.assignedDriver ? 'var(--puro-surface-green)' : 'var(--puro-surface-yellow)',
                }}
              >
                <div>
                  <strong>{ord.orderCode}</strong> ({ord.service})
                  <div style={{ fontSize: 14 }}>{ord.route}</div>
                </div>
                {ord.assignedDriver ? (
                  <span style={{ fontWeight: 800, color: 'var(--puro-primary-deep)' }}>
                    ✓ Ditugaskan manual ke {ord.assignedDriver}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="softy-btn softy-btn-primary"
                    style={{ padding: '8px 16px', fontSize: 14 }}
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
                    Assign Manual ke Driver Terdekat
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB: SETTLEMENT MIDTRANS */}
        {tab === 'settlement' && (
          <div className="softy-card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 22, marginBottom: 8 }}>
              Konfirmasi Batch Settlement Midtrans (Pending → Available)
            </h2>
            <p style={{ marginTop: 0, color: 'var(--puro-muted)' }}>
              Cocokkan dana yang masuk ke rekening bank khusus Puro dari Midtrans MAP (H+1 s/d H+2
              hari kerja), lalu klik Konfirmasi agar saldo PuroMitra &amp; PuroDriver berpindah dari{' '}
              <code>pending_balance</code> ke <code>available_balance</code> secara atomik.
            </p>
            <div
              style={{
                background: settlementReleased
                  ? 'var(--puro-surface-green)'
                  : 'var(--puro-surface-yellow)',
                border: '2px solid var(--puro-ink)',
                borderRadius: 18,
                padding: 20,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div>
                <strong>Batch STL-20261230-01</strong> · 42 Transaksi QRIS/VA Lunas
                <div className="softy-price" style={{ fontSize: 22, marginTop: 4 }}>
                  Dana Mendarat di Bank: Rp1.842.000 (MDR QRIS: Rp0)
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--puro-muted)' }}>
                  Lepas ke PuroMitra: Rp1.387.000 · Lepas ke PuroDriver: Rp268.200
                </div>
              </div>
              {settlementReleased ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, color: 'var(--puro-primary-deep)' }}>
                  <CheckCircle2 size={20} /> Batch Terkonfirmasi &amp; Saldo Dilepas!
                </span>
              ) : (
                <button
                  type="button"
                  className="softy-btn softy-btn-primary"
                  style={{ padding: '12px 20px', fontSize: 15 }}
                  onClick={() => setSettlementReleased(true)}
                >
                  Konfirmasi Dana Cair ke Bank → Lepas Saldo
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB: WITHDRAW */}
        {tab === 'withdraw' && (
          <div className="softy-card" style={{ padding: 24 }}>
            <div className="table-wrap">
              <table className="softy-table">
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Mitra</th>
                    <th>Tujuan Transfer</th>
                    <th>Nominal (Available)</th>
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
                            ✓ Selesai Ditransfer
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="softy-btn softy-btn-accent"
                            style={{ padding: '6px 14px', fontSize: 13 }}
                            onClick={() =>
                              setWithdraws((prev) =>
                                prev.map((x) =>
                                  x.code === w.code ? { ...x, status: 'COMPLETED' } : x,
                                ),
                              )
                            }
                          >
                            Tandai Selesai Transfer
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
          <div className="softy-card" style={{ padding: 24 }}>
            <p style={{ marginTop: 0, color: 'var(--puro-muted)' }}>
              Aktifkan atau nonaktifkan zona kecamatan Purworejo untuk layanan <strong>Delivery</strong>{' '}
              tanpa update aplikasi Play Store. <em>Self-Pickup</em> tetap bebas se-Purworejo.
            </p>
            <div className="grid-3">
              {zones.map((z) => (
                <div
                  key={z.code}
                  style={{
                    border: '2px solid var(--puro-ink)',
                    borderRadius: 18,
                    padding: 16,
                    background: z.isActive ? 'var(--puro-surface-green)' : '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <strong>{z.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--puro-muted)', fontWeight: 700 }}>
                      Wave {z.wave} · {z.isActive ? 'AKTIF' : 'BELUM AKTIF'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`softy-btn ${z.isActive ? 'softy-btn-primary' : ''}`}
                    style={{
                      padding: '6px 14px',
                      fontSize: 13,
                      background: z.isActive ? undefined : '#eee',
                    }}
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
            <div className="softy-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
              <h2 style={{ fontSize: 22 }}>Pengaturan Tarif &amp; Komisi (Live)</h2>
              {[
                { label: 'Komisi UMKM (bps: 500 = 5%)', key: 'merchantCommissionBps' as const },
                { label: 'Potongan Ongkir Driver (bps: 1000 = 10%)', key: 'driverCommissionBps' as const },
                { label: 'Biaya Layanan Delivery (Rp)', key: 'buyerFeeDeliveryRp' as const },
                { label: 'Biaya Layanan Self-Pickup (Rp)', key: 'buyerFeeSelfPickupRp' as const },
                { label: 'Ongkir Dasar 2 km Pertama (Rp)', key: 'baseDeliveryFeeRp' as const },
                { label: 'Tarif Tambahan per km (Rp)', key: 'perKmDeliveryFeeRp' as const },
                { label: 'Batas Maksimal COD (Rp)', key: 'maxCodAmountRp' as const },
              ].map((field) => (
                <label key={field.key} style={{ display: 'grid', gap: 4, fontSize: 14, fontWeight: 800 }}>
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
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '2px solid var(--puro-ink)',
                      fontFamily: 'inherit',
                      fontWeight: 700,
                    }}
                  />
                </label>
              ))}
            </div>

            <div className="softy-card" style={{ padding: 24, background: 'var(--puro-surface-yellow)' }}>
              <h2 style={{ fontSize: 22, marginBottom: 12 }}>Simulasi Real-Time Order Rp30.000 (3 km)</h2>
              <div style={{ display: 'grid', gap: 10, fontSize: 16 }}>
                <div>Total Dibayar Pembeli: <strong className="softy-price">{rp(previewSim.grandTotalRp)}</strong></div>
                <div>Ongkir Dihitung OSRM/Tarif: <strong className="softy-price">{rp(previewSim.deliveryFeeRp)}</strong></div>
                <div>Hak Bersih PuroMitra: <strong className="softy-price">{rp(previewSim.merchantNetEarningRp)}</strong></div>
                <div>Hak Bersih PuroDriver: <strong className="softy-price">{rp(previewSim.driverNetEarningRp)}</strong></div>
                <div>Pendapatan Bersih Puro: <strong className="softy-price">{rp(previewSim.platformNetRevenueRp)}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: HELPDESK CS */}
        {tab === 'cs' && (
          <div className="softy-card" style={{ padding: 24, display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: 22 }}>Inbox Tiket &amp; Live Chat Customer Service</h2>
            {tickets.map((t) => (
              <div
                key={t.code}
                style={{
                  border: '2px solid var(--puro-ink)',
                  borderRadius: 18,
                  padding: 18,
                  background: t.status === 'RESOLVED' ? 'var(--puro-surface-green)' : '#fff',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span
                      style={{
                        background:
                          t.priority === 'URGENT' ? 'var(--puro-danger)' : 'var(--puro-secondary)',
                        color: '#fff',
                        padding: '2px 10px',
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      {t.priority}
                    </span>
                    <strong>{t.code}</strong> · {t.role} · Order <code>{t.orderCode}</code>
                  </div>
                  <div style={{ fontWeight: 700 }}>{t.subject}</div>
                </div>
                {t.status === 'RESOLVED' ? (
                  <span style={{ fontWeight: 800, color: 'var(--puro-primary-deep)' }}>
                    ✓ Terselesaikan
                  </span>
                ) : (
                  <button
                    type="button"
                    className="softy-btn softy-btn-primary"
                    style={{ padding: '8px 16px', fontSize: 14 }}
                    onClick={() =>
                      setTickets((prev) =>
                        prev.map((x) => (x.code === t.code ? { ...x, status: 'RESOLVED' } : x)),
                      )
                    }
                  >
                    Tandai Selesai (Resolve)
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
