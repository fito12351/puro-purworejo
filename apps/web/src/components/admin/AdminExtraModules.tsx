'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { SystemConfig } from '@puro/shared';
import { SOFTY_BOUNCE, SOFTY_SPRING } from '../SoftyMotion';
import type { PromoCodeRow } from './sandboxAdminData';
import type {
  AdminOperator,
  AuditLogEntry,
  DirectoryDriver,
  DirectoryMerchant,
  PurworejoDistrict,
} from './stitchAdminData';

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

/* ============================================================================
 * MODULE: DIREKTORI MITRA UMKM & DRIVER (Stitch MitraDirectory.html)
 * ============================================================================ */
export function MitraDirectoryModule({
  merchants,
  drivers,
  onToggleMerchantStatus,
  onToggleDriverStatus,
}: {
  merchants: DirectoryMerchant[];
  drivers: DirectoryDriver[];
  onToggleMerchantStatus: (id: string) => void;
  onToggleDriverStatus: (id: string) => void;
}) {
  const [subTab, setSubTab] = useState<'UMKM' | 'DRIVER'>('UMKM');
  const [q, setQ] = useState('');

  const filteredMerchants = merchants.filter(
    (m) =>
      !q.trim() ||
      m.name.toLowerCase().includes(q.toLowerCase()) ||
      m.district.toLowerCase().includes(q.toLowerCase()),
  );
  const filteredDrivers = drivers.filter(
    (d) =>
      !q.trim() ||
      d.name.toLowerCase().includes(q.toLowerCase()) ||
      d.plate.toLowerCase().includes(q.toLowerCase()) ||
      d.district.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Top 3 Directory KPIs */}
      <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>UMKM Aktif &amp; Buka</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
            46 Toko
          </div>
          <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
            32 PuroFood · 14 PuroMart (Wave 1)
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Driver Online &amp; Siaga</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
            22 Driver
          </div>
          <div style={{ fontSize: 12, color: '#6D3BB3', fontWeight: 700 }}>
            30 Total Terverifikasi · Koridor Purworejo–Kutoarjo
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Rating Rata-Rata Ekosistem</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#101828', marginTop: 4 }}>
            ★ 4.89
          </div>
          <div style={{ fontSize: 12, color: '#D97706', fontWeight: 700 }}>
            Komisi 5% UMKM · 90% Ongkir Driver
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setSubTab('UMKM')}
              className={`admin-btn ${subTab === 'UMKM' ? 'admin-btn-secondary' : 'admin-btn-ghost'}`}
            >
              <Store size={15} /> Mitra UMKM ({merchants.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('DRIVER')}
              className={`admin-btn ${subTab === 'DRIVER' ? 'admin-btn-green' : 'admin-btn-ghost'}`}
            >
              <Truck size={15} /> Mitra Driver ({drivers.length})
            </button>
          </div>

          <div style={{ position: 'relative', minWidth: 250 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#667085' }} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={subTab === 'UMKM' ? 'Cari warung atau kecamatan...' : 'Cari nama driver atau plat AA...'}
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                borderRadius: 10,
                border: '1px solid #d0d5dd',
                fontSize: 13,
              }}
            />
          </div>
        </div>

        <div className="table-wrap">
          {subTab === 'UMKM' ? (
            <table className="softy-table">
              <thead>
                <tr>
                  <th>Nama UMKM</th>
                  <th>Layanan</th>
                  <th>Kecamatan</th>
                  <th>Order / Bln</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredMerchants.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ fontWeight: 800, color: '#101828' }}>{m.name}</div>
                      <div style={{ fontSize: 11.5, color: '#667085' }}>Pemilik: {m.owner}</div>
                    </td>
                    <td>
                      <span
                        className="admin-badge"
                        style={{
                          background: m.service === 'PuroFood' ? '#E8F6EE' : '#F3ECFC',
                          color: m.service === 'PuroFood' ? '#0F663C' : '#6D3BB3',
                        }}
                      >
                        {m.service}
                      </span>
                    </td>
                    <td>{m.district}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{m.ordersMonth}</td>
                    <td style={{ fontWeight: 700 }}>★ {m.rating.toFixed(1)}</td>
                    <td>
                      <span
                        className="admin-badge"
                        style={{
                          background: m.status === 'ACTIVE' ? '#E8F6EE' : '#FFE4E6',
                          color: m.status === 'ACTIVE' ? '#0F663C' : '#E11D48',
                        }}
                      >
                        {m.status === 'ACTIVE' ? 'AKTIF' : 'DITANGGUHKAN'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost"
                        onClick={() => onToggleMerchantStatus(m.id)}
                      >
                        {m.status === 'ACTIVE' ? 'Suspend' : 'Aktifkan'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="softy-table">
              <thead>
                <tr>
                  <th>Nama Driver</th>
                  <th>Kendaraan &amp; Plat</th>
                  <th>Area</th>
                  <th>Deposit COD</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDrivers.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 800, color: '#101828' }}>{d.name}</td>
                    <td>
                      <div>{d.plate}</div>
                      <div style={{ fontSize: 11.5, color: '#667085' }}>{d.vehicle}</div>
                    </td>
                    <td>{d.district}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 800, color: '#0F663C' }}>
                      {rp(d.depositCodRp)}
                    </td>
                    <td style={{ fontWeight: 700 }}>★ {d.rating.toFixed(2)}</td>
                    <td>
                      <span
                        className="admin-badge"
                        style={{
                          background:
                            d.status === 'ONLINE'
                              ? '#E8F6EE'
                              : d.status === 'OFFLINE'
                                ? '#F2F4F7'
                                : '#FFE4E6',
                          color:
                            d.status === 'ONLINE'
                              ? '#0F663C'
                              : d.status === 'OFFLINE'
                                ? '#475467'
                                : '#E11D48',
                        }}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost"
                        onClick={() => onToggleDriverStatus(d.id)}
                      >
                        {d.status === 'SUSPENDED' ? 'Aktifkan' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODULE: GEOFENCING 16 KECAMATAN & PENGATURAN TARIF (Stitch GeofencingTarif.html)
 * ============================================================================ */
export function GeofencingAndTarifModule({
  districts,
  config,
  onToggleDistrict,
  onSaveConfig,
}: {
  districts: PurworejoDistrict[];
  config: SystemConfig;
  onToggleDistrict: (code: string) => void;
  onSaveConfig: (next: SystemConfig) => void;
}) {
  const [draft, setDraft] = useState<SystemConfig>(config);
  const [releaseMode, setReleaseMode] = useState<'MANUAL_SETTLEMENT_BATCH' | 'INSTANT_RELEASE'>(
    config.settlementReleaseMode ?? 'MANUAL_SETTLEMENT_BATCH',
  );

  useEffect(() => {
    setDraft(config);
    setReleaseMode(config.settlementReleaseMode ?? 'MANUAL_SETTLEMENT_BATCH');
  }, [config]);

  const activeCount = districts.filter((d) => d.active).length;

  return (
    <div className="admin-map-layout">
      {/* Left: 16 Districts Polygon Toggle */}
      <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800 }}>
              Geofencing Kabupaten Purworejo (16 Kecamatan)
            </h3>
            <div style={{ fontSize: 12.5, color: '#667085' }}>
              {activeCount} Kecamatan Aktif · {16 - activeCount} Kecamatan Wave 2 Nonaktif · Pembeli
              seluruh Purworejo tetap bebas pesan Self-Pickup.
            </div>
          </div>
          <span className="admin-badge" style={{ background: '#E8F6EE', color: '#0F663C' }}>
            PostGIS ST_Contains
          </span>
        </div>

        <div className="admin-zone-grid">
          {districts.map((d) => (
            <div
              key={d.code}
              style={{
                padding: '11px 13px',
                borderRadius: 12,
                border: `1.5px solid ${d.active ? '#168A52' : '#E4E7EC'}`,
                background: d.active ? '#F4FBF7' : '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 13.5, color: '#101828', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={13} color={d.active ? '#168A52' : '#98A2B3'} />
                  {d.name}
                </div>
                <div style={{ fontSize: 11, color: '#667085' }}>
                  Wave {d.wave} · {d.merchants} UMKM · {d.drivers} Driver
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleDistrict(d.code)}
                className={`admin-btn ${d.active ? 'admin-btn-green' : 'admin-btn-ghost'}`}
                style={{ padding: '5px 10px', fontSize: 11.5 }}
              >
                {d.active ? 'ON' : 'OFF'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Right: SystemConfig Dynamic Tariff Form */}
      <div className="admin-card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
        <h3 style={{ fontSize: 16, fontWeight: 800 }}>Pengaturan Tarif &amp; Komisi Dinamis</h3>
        <div style={{ fontSize: 12, color: '#667085' }}>
          Perubahan hanya berlaku untuk order baru (snapshot order lama tetap aman).
        </div>

        {(
          [
            ['Komisi UMKM (bps · 500 = 5%)', 'merchantCommissionBps'],
            ['Potongan Ongkir Driver (bps · 1000 = 10%)', 'driverCommissionBps'],
            ['Biaya Layanan Aplikasi — Delivery (Rp)', 'buyerFeeDeliveryRp'],
            ['Biaya Layanan Aplikasi — Self-Pickup (Rp)', 'buyerFeeSelfPickupRp'],
            ['Ongkir Dasar 2 km pertama (Rp)', 'baseDeliveryFeeRp'],
            ['Tarif per km berikutnya (Rp)', 'perKmDeliveryFeeRp'],
            ['Batas Maksimal COD (Rp)', 'maxCodAmountRp'],
            ['Jarak Antar Maksimal (meter · 12000 = 12 km)', 'maxDeliveryDistanceM'],
          ] as const
        ).map(([label, field]) => (
          <label key={field} style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#344054' }}>{label}</span>
            <input
              type="number"
              value={draft[field]}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, [field]: Number(e.target.value) || 0 }))
              }
              style={{
                padding: '8px 11px',
                borderRadius: 9,
                border: '1px solid #d0d5dd',
                fontSize: 13.5,
                fontWeight: 700,
              }}
            />
          </label>
        ))}

        <label style={{ display: 'grid', gap: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#344054' }}>
            Settlement Release Mode
          </span>
          <select
            value={releaseMode}
            onChange={(e) =>
              setReleaseMode(e.target.value as 'MANUAL_SETTLEMENT_BATCH' | 'INSTANT_RELEASE')
            }
            style={{
              padding: '8px 11px',
              borderRadius: 9,
              border: '1px solid #d0d5dd',
              fontSize: 13,
              fontWeight: 700,
              background: '#FFFFFF',
            }}
          >
            <option value="MANUAL_SETTLEMENT_BATCH">
              MANUAL_SETTLEMENT_BATCH (H+1–H+2 Hari Kerja · Tanpa Dana Talangan)
            </option>
            <option value="INSTANT_RELEASE">INSTANT_RELEASE (Fase 2 · Kas Modal Besar)</option>
          </select>
        </label>

        <button
          type="button"
          className="admin-btn admin-btn-green"
          style={{ width: '100%', padding: '11px 14px', marginTop: 4 }}
          onClick={() => onSaveConfig({ ...draft, settlementReleaseMode: releaseMode })}
        >
          <CheckCircle2 size={16} /> Simpan Konfigurasi Tarif
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODULE: PROMO & AUDIT LOG (Stitch PromoAudit.html)
 * ============================================================================ */
export function PromoAndAuditModule({
  promos,
  auditLogs,
  onTogglePromo,
  onAddPromo,
}: {
  promos: PromoCodeRow[];
  auditLogs: AuditLogEntry[];
  onTogglePromo: (code: string) => void;
  onAddPromo: (row: PromoCodeRow) => void;
}) {
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDisc, setNewDisc] = useState('5000');

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Voucher Promo Aktif</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>
            {promos.filter((p) => p.active).length} Kampanye
          </div>
          <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
            Subsidi Ongkir &amp; Diskon UMKM Purworejo
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>
            Total Subsidi Terpakai Hari Ini
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>Rp342.000</div>
          <div style={{ fontSize: 12, color: '#D97706', fontWeight: 700 }}>
            57 dari 200 kuota harian terpakai
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Catatan Audit Log</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>{auditLogs.length} Aksi</div>
          <div style={{ fontSize: 12, color: '#6D3BB3', fontWeight: 700 }}>
            Append-only · Terikat akun operator
          </div>
        </div>
      </div>

      {/* Promo Cards + Quick Add */}
      <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Tag size={17} color="#168A52" /> Kampanye Voucher &amp; Banner Home
          </h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Kode (cth: PURWOREJO10)"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
            />
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Judul promo"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
            />
            <input
              value={newDisc}
              onChange={(e) => setNewDisc(e.target.value)}
              type="number"
              placeholder="Diskon Rp"
              style={{ width: 96, padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-green"
              onClick={() => {
                if (!newCode.trim()) return;
                onAddPromo({
                  code: newCode.trim(),
                  title: newTitle.trim() || 'Promo Lokal Purworejo',
                  discountRp: Number(newDisc) || 5000,
                  minOrderRp: 20000,
                  usedCount: 0,
                  quota: 100,
                  active: true,
                });
                setNewCode('');
                setNewTitle('');
              }}
            >
              <Plus size={14} /> Tambah
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="softy-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Deskripsi Promo</th>
                <th>Diskon</th>
                <th>Kuota Terpakai</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.code}>
                  <td style={{ fontWeight: 900, color: '#0F663C' }}>{p.code}</td>
                  <td>{p.title}</td>
                  <td style={{ fontWeight: 800 }}>{rp(p.discountRp)}</td>
                  <td>
                    {p.usedCount} / {p.quota}
                  </td>
                  <td>
                    <span
                      className="admin-badge"
                      style={{
                        background: p.active ? '#E8F6EE' : '#F2F4F7',
                        color: p.active ? '#0F663C' : '#667085',
                      }}
                    >
                      {p.active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => onTogglePromo(p.code)}
                    >
                      {p.active ? 'Matikan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log */}
      <div className="admin-card" style={{ display: 'grid', gap: 12 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
          <History size={17} color="#6D3BB3" /> Immutable Admin Audit Log
        </h3>
        <div className="table-wrap">
          <table className="softy-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Operator</th>
                <th>Kategori</th>
                <th>Aksi</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ color: '#667085', fontSize: 12.5 }}>{log.time}</td>
                  <td style={{ fontWeight: 800 }}>{log.actor}</td>
                  <td>
                    <span className="admin-badge" style={{ background: '#F3ECFC', color: '#6D3BB3' }}>
                      {log.category}
                    </span>
                  </td>
                  <td>{log.action}</td>
                  <td style={{ fontWeight: 700 }}>{log.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODULE: MANAJEMEN TIM ADMIN & ROLE (Stitch AdminTeam.html)
 * ============================================================================ */
export function AdminTeamModule({
  operators,
  onInviteOperator,
}: {
  operators: AdminOperator[];
  onInviteOperator: (op: AdminOperator) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminOperator['role']>('OPS_DISPATCH');

  const roleMap: Record<AdminOperator['role'], string> = {
    SUPER_ADMIN: 'Super Admin · Owner',
    OPS_DISPATCH: 'Ops & Dispatch',
    FINANCE_ADMIN: 'Finance & Settlement',
    CS_AGENT: 'Customer Service & KYC',
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Total Admin Aktif</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>{operators.length} Operator</div>
          <div style={{ fontSize: 12, color: '#168A52', fontWeight: 700 }}>
            Semua sesi terautentikasi 2FA
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Role Terkonfigurasi</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>4 Level RBAC</div>
          <div style={{ fontSize: 12, color: '#6D3BB3', fontWeight: 700 }}>
            Super Admin · Ops · Finance · CS
          </div>
        </div>
        <div className="admin-card">
          <div style={{ fontSize: 12, color: '#667085', fontWeight: 700 }}>Keamanan Bucket KYC</div>
          <div style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>Presigned 5 mnt</div>
          <div style={{ fontSize: 12, color: '#D97706', fontWeight: 700 }}>
            Akses tercatat di Audit Log
          </div>
        </div>
      </div>

      <div className="admin-card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Users size={17} color="#168A52" /> Daftar Operator Puro Command
          </h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama operator baru"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@puro.id"
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5 }}
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminOperator['role'])}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #d0d5dd', fontSize: 12.5, background: '#fff' }}
            >
              <option value="OPS_DISPATCH">Ops &amp; Dispatch</option>
              <option value="FINANCE_ADMIN">Finance &amp; Settlement</option>
              <option value="CS_AGENT">Customer Service</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            <button
              type="button"
              className="admin-btn admin-btn-green"
              onClick={() => {
                if (!name.trim() || !email.trim()) return;
                const initials = name
                  .trim()
                  .split(' ')
                  .map((x) => x[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                onInviteOperator({
                  id: `op-${Date.now()}`,
                  name: name.trim(),
                  initials,
                  email: email.trim(),
                  role,
                  roleLabel: roleMap[role],
                  twoFaEnabled: true,
                  lastActive: 'Undangan dikirim',
                  status: 'INVITED',
                });
                setName('');
                setEmail('');
              }}
            >
              <UserPlus size={14} /> Undang Operator
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="softy-table">
            <thead>
              <tr>
                <th>Operator</th>
                <th>Email</th>
                <th>Role &amp; Hak Akses</th>
                <th>2FA</th>
                <th>Aktivitas</th>
              </tr>
            </thead>
            <tbody>
              {operators.map((op) => (
                <tr key={op.id}>
                  <td style={{ fontWeight: 800 }}>{op.name}</td>
                  <td style={{ color: '#475467' }}>{op.email}</td>
                  <td>
                    <span className="admin-badge" style={{ background: '#F3ECFC', color: '#6D3BB3' }}>
                      {op.roleLabel}
                    </span>
                  </td>
                  <td>
                    <span className="admin-badge" style={{ background: '#E8F6EE', color: '#0F663C' }}>
                      <KeyRound size={11} style={{ marginRight: 4 }} /> Aktif
                    </span>
                  </td>
                  <td style={{ fontSize: 12.5, color: '#667085' }}>{op.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MODULE: LOGIN ADMIN PURO COMMAND (Production JWT Auth + Softy Motion)
 * ============================================================================ */
export function AdminLoginView({
  onLogin,
  loading,
  error,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}) {
  const [email, setEmail] = useState('admin@puro.id');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onLogin(email.trim(), password);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0F2B1E 0%, #146340 55%, #168A52 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SOFTY_SPRING}
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#FFFFFF',
          borderRadius: 22,
          border: '2px solid #172620',
          padding: 28,
          boxShadow: '0 8px 0 #172620',
          display: 'grid',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <motion.img
            src="/brand/icon-puro.png"
            alt="Puro Command"
            width={46}
            height={46}
            whileHover={{ rotate: -8, scale: 1.06 }}
            transition={SOFTY_BOUNCE}
            style={{ borderRadius: 12, border: '2px solid #172620' }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 21, color: '#101828' }}>
              Puro Command
            </div>
            <div style={{ fontSize: 12, color: '#667085', fontWeight: 600 }}>
              Login Operasional Production · Purworejo
            </div>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: '#FFF1F2',
              border: '1.5px solid #E11D48',
              color: '#9F1239',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {error}
          </div>
        )}

        <label style={{ display: 'grid', gap: 5 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#344054' }}>Email Operasional</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            placeholder="admin@puro.id"
            style={{ padding: '10px 12px', borderRadius: 10, border: '1.5px solid #172620', fontSize: 14 }}
          />
        </label>

        <label style={{ display: 'grid', gap: 5 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#344054' }}>Kata Sandi</span>
          <div style={{ position: 'relative' }}>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPwd ? 'text' : 'password'}
              required
              placeholder="Masukkan kata sandi admin"
              style={{
                width: '100%',
                padding: '10px 38px 10px 12px',
                borderRadius: 10,
                border: '1.5px solid #172620',
                fontSize: 14,
              }}
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              style={{
                position: 'absolute',
                right: 10,
                top: 10,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#667085',
              }}
            >
              {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </label>

        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ y: -2 }}
          whileTap={{ y: 2, scale: 0.98 }}
          transition={SOFTY_BOUNCE}
          className="softy-btn softy-btn-primary"
          style={{ width: '100%', padding: '12px 16px', fontSize: 14.5, opacity: loading ? 0.7 : 1 }}
        >
          <Lock size={16} /> {loading ? 'Menghubungkan ke Server Puro...' : 'Masuk Dashboard Live'}
        </motion.button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontSize: 12,
            color: '#667085',
          }}
        >
          <ShieldCheck size={14} color="#168A52" /> JWT Terenkripsi · PostgreSQL Production API
        </div>
      </motion.form>
    </div>
  );
}
