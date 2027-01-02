'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import {
  AlertTriangle,
  Battery,
  CheckCircle2,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  Phone,
  RefreshCw,
  Signal,
  UserCheck,
} from 'lucide-react';
import { buildGoogleMapsViewUrl } from '@puro/shared';
import type { DriverMapStatus, LiveDriverPin } from './sandboxAdminData';

const LeafletFleetCanvas = dynamic(() => import('./LeafletFleetCanvas'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 420,
        borderRadius: 14,
        border: '2px solid #172620',
        background: '#EAF7F0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        color: '#172620',
        fontSize: 14,
      }}
    >
      Memuat peta jalan Kabupaten Purworejo (OpenStreetMap)...
    </div>
  ),
});

interface Props {
  drivers: LiveDriverPin[];
  onReassignDriver: (driverId: string) => void;
  onResolveIssue: (driverId: string) => void;
  onSimulateMove: () => void;
  onRefreshLive?: () => void;
}

export function PurworejoFleetMap({
  drivers,
  onReassignDriver,
  onResolveIssue,
  onSimulateMove,
  onRefreshLive,
}: Props) {
  const [filter, setFilter] = useState<'ALL' | DriverMapStatus>('ALL');
  const [showZones, setShowZones] = useState(true);
  const [fitTrigger, setFitTrigger] = useState(0);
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

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => setShowZones((v) => !v)}
            >
              <Layers size={14} /> {showZones ? 'Sembunyikan Zona Wave 1' : 'Tampilkan Zona Wave 1'}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => setFitTrigger((c) => c + 1)}
            >
              <Maximize2 size={14} /> Fokus Semua Armada
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => {
                if (onRefreshLive) {
                  onRefreshLive();
                  notify('Sinkronisasi koordinat GPS terbaru dari database Puro...');
                } else {
                  onSimulateMove();
                  notify('Koordinat GPS driver di-refresh.');
                }
              }}
            >
              <RefreshCw size={14} /> Refresh GPS Live
            </button>
          </div>
        </div>

        {toast && (
          <div className="admin-toast" style={{ marginTop: 10 }}>
            <CheckCircle2 size={15} /> {toast}
          </div>
        )}
      </div>

      {/* Main Map + Inspector Split */}
      <div className="admin-map-layout">
        {/* Live Purworejo Leaflet OpenStreetMap Operations Map */}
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
                Peta Armada PuroDriver &amp; Batas Zona Wave 1 (OSM + OSRM)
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
                <i style={{ background: '#1F8A5B' }} /> Online Siaga
              </span>
            </div>
          </div>

          <LeafletFleetCanvas
            drivers={visibleDrivers}
            selectedId={selected?.id ?? ''}
            showZones={showZones}
            fitTrigger={fitTrigger}
            onSelectDriver={setSelectedId}
          />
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
              <a
                href={buildGoogleMapsViewUrl(selected.lat, selected.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn admin-btn-yellow"
                style={{ textDecoration: 'none', justifyContent: 'center' }}
              >
                <ExternalLink size={14} /> Buka Posisi di Google Maps
              </a>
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
