'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Battery,
  CheckCircle2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Signal,
  UserCheck,
} from 'lucide-react';
import type { DriverMapStatus, LiveDriverPin } from './sandboxAdminData';

interface Props {
  drivers: LiveDriverPin[];
  onReassignDriver: (driverId: string) => void;
  onResolveIssue: (driverId: string) => void;
  onSimulateMove: () => void;
}

export function PurworejoFleetMap({
  drivers,
  onReassignDriver,
  onResolveIssue,
  onSimulateMove,
}: Props) {
  const [filter, setFilter] = useState<'ALL' | DriverMapStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>(
    drivers.find((d) => d.status === 'ISSUE')?.id ?? drivers[0]?.id ?? '',
  );
  const [toast, setToast] = useState<string | null>(null);

  const visibleDrivers = drivers.filter((d) =>
    filter === 'ALL' ? true : d.status === filter,
  );
  const selected =
    drivers.find((d) => d.id === selectedId) ?? visibleDrivers[0] ?? drivers[0];

  const issueCount = drivers.filter((d) => d.status === 'ISSUE').length;
  const deliveryCount = drivers.filter((d) => d.status === 'ON_DELIVERY').length;
  const onlineCount = drivers.filter((d) => d.status === 'ONLINE').length;

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Top Map Toolbar */}
      <div className="admin-card" style={{ padding: '14px 16px' }}>
        <div className="admin-map-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(
              [
                ['ALL', `Semua (${drivers.length})`],
                ['ISSUE', `Terkendala (${issueCount})`],
                ['ON_DELIVERY', `Sedang Antar (${deliveryCount})`],
                ['ONLINE', `Siaga Online (${onlineCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`admin-filter-chip ${filter === key ? 'active' : ''} ${
                  key === 'ISSUE' ? 'danger' : ''
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="admin-btn admin-btn-ghost"
            onClick={() => {
              onSimulateMove();
              notify('Koordinat GPS driver di-refresh (Simulasi Redis GEO heartbeat).');
            }}
          >
            <RefreshCw size={14} /> Simulasi Update GPS
          </button>
        </div>

        {toast && (
          <div className="admin-toast" style={{ marginTop: 10 }}>
            <CheckCircle2 size={15} /> {toast}
          </div>
        )}
      </div>

      {/* Main Map + Inspector Split */}
      <div className="admin-map-layout">
        {/* Interactive Purworejo SVG Operations Map */}
        <div className="admin-card" style={{ padding: 14 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <p className="admin-chart-eyebrow">LIVE GPS FLEET MONITOR · KABUPATEN PURWOREJO</p>
              <strong style={{ fontSize: 15, color: '#101828' }}>
                Peta Lokasi Driver &amp; Deteksi Kendala Lapangan
              </strong>
            </div>
            <div className="admin-legend-row" style={{ marginTop: 0 }}>
              <span>
                <i style={{ background: '#E11D48' }} /> Terkendala
              </span>
              <span>
                <i style={{ background: '#2563EB' }} /> Mengantar
              </span>
              <span>
                <i style={{ background: '#168A52' }} /> Online Siaga
              </span>
            </div>
          </div>

          <div className="admin-svg-map-frame">
            <svg viewBox="0 0 720 380" style={{ width: '100%', height: 'auto', display: 'block' }}>
              {/* Base Canvas */}
              <rect x="0" y="0" width="720" height="380" fill="#EFF5F0" />

              {/* Wave 1 Geofence Polygon (Purworejo Kota - Banyuurip - Bayan - Kutoarjo) */}
              <path
                d="M 74 140 L 245 102 L 495 82 L 664 114 L 672 288 L 486 334 L 220 318 L 68 286 Z"
                fill="#DDF3E6"
                stroke="#168A52"
                strokeWidth="2"
                strokeDasharray="7 5"
                opacity="0.72"
              />

              {/* Sungai Bogowonto */}
              <path
                d="M 412 0 Q 396 112 362 195 T 318 380"
                stroke="#B6DCFA"
                strokeWidth="18"
                fill="none"
                strokeLinecap="round"
              />

              {/* Main Purworejo Arterial Roads */}
              <path d="M 40 218 Q 220 202 390 184 T 690 156" stroke="#FFFFFF" strokeWidth="11" fill="none" />
              <path d="M 148 80 L 148 340" stroke="#FFFFFF" strokeWidth="9" fill="none" />
              <path d="M 526 60 L 526 350" stroke="#FFFFFF" strokeWidth="10" fill="none" />
              <path d="M 300 100 L 300 326" stroke="#FFFFFF" strokeWidth="8" fill="none" />
              <path d="M 420 278 L 664 278" stroke="#FFFFFF" strokeWidth="8" fill="none" />

              {/* Landmark Blocks */}
              <rect x="502" y="164" width="68" height="38" rx="8" fill="#BBE7CC" stroke="#168A52" strokeWidth="1" />
              <text x="536" y="187" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0F663C">
                ALUN-ALUN
              </text>

              <text x="148" y="148" textAnchor="middle" fontSize="10" fontWeight="800" fill="#475467">
                KUTOARJO
              </text>
              <text x="122" y="294" textAnchor="middle" fontSize="9" fontWeight="700" fill="#667085">
                Stasiun Kutoarjo
              </text>
              <text x="300" y="168" textAnchor="middle" fontSize="10" fontWeight="800" fill="#475467">
                BAYAN
              </text>
              <text x="614" y="142" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475467">
                Pasar Baledono
              </text>
              <text x="486" y="324" textAnchor="middle" fontSize="10" fontWeight="800" fill="#475467">
                BANYUURIP
              </text>
              <text x="598" y="356" textAnchor="middle" fontSize="9" fontWeight="700" fill="#168A52">
                ZONA AKTIF WAVE 1
              </text>

              {/* Active Delivery / Issue Route Lines */}
              {visibleDrivers.map((d) =>
                d.routeTarget ? (
                  <g key={`route-${d.id}`}>
                    <line
                      x1={d.x}
                      y1={d.y}
                      x2={d.routeTarget.x}
                      y2={d.routeTarget.y}
                      stroke={d.status === 'ISSUE' ? '#E11D48' : '#2563EB'}
                      strokeWidth="2.5"
                      strokeDasharray="5 4"
                    />
                    <circle
                      cx={d.routeTarget.x}
                      cy={d.routeTarget.y}
                      r="5"
                      fill="#101828"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                ) : null,
              )}

              {/* Driver Markers */}
              {visibleDrivers.map((d) => {
                const isSel = selected?.id === d.id;
                const fill =
                  d.status === 'ISSUE'
                    ? '#E11D48'
                    : d.status === 'ON_DELIVERY'
                    ? '#2563EB'
                    : '#168A52';
                return (
                  <g
                    key={d.id}
                    transform={`translate(${d.x}, ${d.y})`}
                    onClick={() => setSelectedId(d.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {d.status === 'ISSUE' && (
                      <circle cx="0" cy="0" r="22" fill="#E11D48" opacity="0.22" />
                    )}
                    {isSel && (
                      <circle
                        cx="0"
                        cy="0"
                        r="17"
                        fill="none"
                        stroke="#101828"
                        strokeWidth="2.5"
                      />
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r="11"
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      {d.status === 'ISSUE' ? '!' : d.id.replace('DRV-', '')}
                    </text>
                    <rect
                      x="-36"
                      y="-28"
                      width="72"
                      height="15"
                      rx="4"
                      fill={isSel ? '#101828' : 'rgba(255,255,255,0.92)'}
                    />
                    <text
                      x="0"
                      y="-17.5"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill={isSel ? '#FFFFFF' : '#101828'}
                    >
                      {d.name.split(' ')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Driver Inspector & Quick Action Panel */}
        {selected && (
          <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <span
                  className="admin-badge"
                  style={{
                    background:
                      selected.status === 'ISSUE'
                        ? '#FFE4E6'
                        : selected.status === 'ON_DELIVERY'
                        ? '#EFF6FF'
                        : '#E8F6EE',
                    color:
                      selected.status === 'ISSUE'
                        ? '#BE123C'
                        : selected.status === 'ON_DELIVERY'
                        ? '#1D4ED8'
                        : '#0F663C',
                    borderColor: 'transparent',
                  }}
                >
                  {selected.status === 'ISSUE'
                    ? 'TERKENDALA DI LAPANGAN'
                    : selected.status === 'ON_DELIVERY'
                    ? 'SEDANG MENGANTAR'
                    : 'ONLINE SIAGA'}
                </span>
                <h3 style={{ margin: '6px 0 2px', fontSize: 17, color: '#101828' }}>
                  {selected.name}
                </h3>
                <p style={{ margin: 0, fontSize: 12.5, color: '#667085' }}>
                  {selected.id} · {selected.plate} · ★ {selected.rating}
                </p>
              </div>
            </div>

            {selected.status === 'ISSUE' && (
              <div className="admin-issue-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: '#BE123C', fontSize: 13 }}>
                  <AlertTriangle size={15} /> {selected.issueType} ({selected.stuckMinutes} mnt)
                </div>
                <p style={{ margin: '5px 0 0', fontSize: 12.5, color: '#475467', lineHeight: 1.5 }}>
                  {selected.issueDetail}
                </p>
              </div>
            )}

            <div className="admin-telemetry-grid">
              <div className="admin-telemetry-item">
                <MapPin size={14} color="#168A52" />
                <div>
                  <small>Lokasi Terakhir</small>
                  <strong>{selected.area}</strong>
                </div>
              </div>
              <div className="admin-telemetry-item">
                <Navigation size={14} color="#2563EB" />
                <div>
                  <small>Koordinat &amp; Kecepatan</small>
                  <strong>
                    {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)} ({selected.speedKmh} km/j)
                  </strong>
                </div>
              </div>
              <div className="admin-telemetry-item">
                <Battery size={14} color={selected.batteryPct < 25 ? '#E11D48' : '#168A52'} />
                <div>
                  <small>Baterai HP</small>
                  <strong>{selected.batteryPct}%</strong>
                </div>
              </div>
              <div className="admin-telemetry-item">
                <Signal size={14} color={selected.signal === 'Lemah' ? '#E11D48' : '#168A52'} />
                <div>
                  <small>Sinyal GPS</small>
                  <strong>{selected.signal}</strong>
                </div>
              </div>
            </div>

            {selected.activeOrderCode && (
              <div style={{ fontSize: 12.5, background: '#F6F8F7', padding: '9px 11px', borderRadius: 9 }}>
                <strong>Order Aktif:</strong> #{selected.activeOrderCode}
                {selected.routeTarget ? ` → ${selected.routeTarget.label}` : ''}
              </div>
            )}

            <div style={{ display: 'grid', gap: 8, marginTop: 'auto' }}>
              {selected.status === 'ISSUE' && (
                <>
                  <button
                    type="button"
                    className="admin-btn admin-btn-green"
                    onClick={() => {
                      onReassignDriver(selected.id);
                      notify(
                        `Order #${selected.activeOrderCode} berhasil di-reassign ke driver terdekat & status ${selected.name} diamankan!`,
                      );
                    }}
                  >
                    <UserCheck size={15} /> Reassign ke Driver Terdekat
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-yellow"
                    onClick={() => {
                      onResolveIssue(selected.id);
                      notify(`Kendala ${selected.name} ditandai selesai — status kembali Online.`);
                    }}
                  >
                    <CheckCircle2 size={15} /> Tandai Kendala Selesai
                  </button>
                </>
              )}
              <button
                type="button"
                className="admin-btn admin-btn-ghost"
                onClick={() =>
                  notify(`Membuka panggilan / WhatsApp darurat ke ${selected.name} (${selected.phone})`)
                }
              >
                <Phone size={14} /> Hubungi Driver ({selected.phone})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated List of Drivers With Active Field Issues */}
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <h3 className="admin-card-title" style={{ margin: 0 }}>
            Daftar Driver Terkendala Saat Ini ({issueCount})
          </h3>
          <span style={{ fontSize: 12, color: '#667085' }}>
            Klik baris untuk fokuskan pin di peta atas
          </span>
        </div>

        {issueCount === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: '#168A52', fontWeight: 700 }}>
            Semua armada PuroDriver Purworejo beroperasi normal — 0 kendala aktif!
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {drivers
              .filter((d) => d.status === 'ISSUE')
              .map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={`admin-issue-row ${selected?.id === d.id ? 'selected' : ''}`}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 13.5, color: '#101828' }}>
                        {d.name} ({d.plate})
                      </strong>
                      <span className="admin-badge" style={{ background: '#FFE4E6', color: '#BE123C', borderColor: 'transparent' }}>
                        {d.issueType}
                      </span>
                      <span style={{ fontSize: 12, color: '#667085' }}>
                        Tertahan {d.stuckMinutes} mnt · Order #{d.activeOrderCode}
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#475467' }}>
                      {d.area} — {d.issueDetail}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="admin-btn admin-btn-green"
                    onClick={(e) => {
                      e.stopPropagation();
                      onReassignDriver(d.id);
                      notify(`Order #${d.activeOrderCode} di-reassign ke driver terdekat.`);
                    }}
                  >
                    Reassign
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
