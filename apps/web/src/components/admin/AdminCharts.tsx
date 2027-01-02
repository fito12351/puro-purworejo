'use client';

import { useState } from 'react';
import {
  PEAK_HOURS,
  REVENUE_30D,
  REVENUE_7D,
  type LiveOrderRow,
  type RevenuePoint,
} from './sandboxAdminData';

function rp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

export function AdminCharts({ orders = [] }: { orders?: LiveOrderRow[] }) {
  const [range, setRange] = useState<'7D' | '30D'>('7D');
  const data: RevenuePoint[] = range === '7D' ? REVENUE_7D : REVENUE_30D;
  const [hoveredIdx, setHoveredIdx] = useState<number>(data.length - 1);

  const maxGmv = Math.max(1, ...data.map((d) => d.gmvK)) * 1.15;
  const activePoint: RevenuePoint =
    data[Math.min(hoveredIdx, data.length - 1)] ?? data[0]!;
  const maxPeak = Math.max(1, ...PEAK_HOURS.map((p) => p.orders));

  const totalOrders = orders.length;
  const foodCount = orders.filter((o) => o.service === 'PuroFood').length;
  const martCount = orders.filter((o) => o.service === 'PuroMart').length;
  const kirimCount = orders.filter((o) => o.service === 'PuroKirim').length;
  const pctOf = (n: number) => (totalOrders > 0 ? Math.round((n / totalOrders) * 100) : 0);
  const foodPct = pctOf(foodCount);
  const martPct = pctOf(martCount);
  const kirimPct = pctOf(kirimCount);
  const qrisCount = orders.filter((o) => o.payment === 'QRIS').length;
  const codCount = orders.filter((o) => o.payment === 'COD').length;
  const vaCount = orders.filter((o) => o.payment === 'VA').length;
  const qrisPct = pctOf(qrisCount);
  const codPct = pctOf(codCount);
  const vaPct = pctOf(vaCount);
  const nonCashPct = qrisPct + vaPct;
  const circum = 276;
  const foodDash = totalOrders > 0 ? Math.round((foodCount / totalOrders) * circum) : 0;
  const martDash = totalOrders > 0 ? Math.round((martCount / totalOrders) * circum) : 0;
  const kirimDash = totalOrders > 0 ? Math.round((kirimCount / totalOrders) * circum) : 0;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Row 1: GMV & Pendapatan Chart + Service/Payment Mix */}
      <div className="admin-charts-main-grid">
        {/* Main Revenue & Orders Chart */}
        <div className="admin-card">
          <div className="admin-chart-head">
            <div>
              <p className="admin-chart-eyebrow">ANALITIK TRANSAKSI PURWOREJO</p>
              <h3 className="admin-card-title" style={{ margin: 0 }}>
                Grafik GMV &amp; Pendapatan Bersih Puro
              </h3>
            </div>
            <div className="admin-seg">
              <button
                type="button"
                onClick={() => {
                  setRange('7D');
                  setHoveredIdx(5);
                }}
                className={`admin-seg-btn ${range === '7D' ? 'active' : ''}`}
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => {
                  setRange('30D');
                  setHoveredIdx(3);
                }}
                className={`admin-seg-btn ${range === '30D' ? 'active' : ''}`}
              >
                30 Hari
              </button>
            </div>
          </div>

          {/* Selected Data Point Summary Strip */}
          <div className="admin-chart-summary">
            <div>
              <span className="admin-chart-lbl">Periode {activePoint.label}</span>
              <strong className="admin-chart-val">{rp(activePoint.gmvK * 1000)}</strong>
            </div>
            <div>
              <span className="admin-chart-lbl">Total Order</span>
              <strong className="admin-chart-val">{activePoint.orders} order</strong>
            </div>
            <div>
              <span className="admin-chart-lbl">Pendapatan Puro</span>
              <strong className="admin-chart-val" style={{ color: '#168A52' }}>
                {rp(activePoint.netK * 1000)}
              </strong>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox="0 0 560 210" style={{ width: '100%', minWidth: 320, height: 'auto', display: 'block' }}>
              {[0, 1, 2, 3].map((row) => {
                const y = 26 + row * 48;
                return (
                  <line
                    key={row}
                    x1={28}
                    y1={y}
                    x2={548}
                    y2={y}
                    stroke="#EDF2EF"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {data.map((pt, idx) => {
                const slotW = 500 / data.length;
                const barW = Math.min(44, slotW * 0.46);
                const x = 36 + idx * slotW + (slotW - barW) / 2;
                const barH = pt.gmvK > 0 ? Math.max(12, (pt.gmvK / maxGmv) * 145) : 6;
                const y = 170 - barH;
                const netH = pt.netK > 0 ? Math.max(6, (pt.netK / maxGmv) * 145) : 0;
                const selected = idx === Math.min(hoveredIdx, data.length - 1);

                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={8}
                      fill={selected ? '#168A52' : '#BCE5CE'}
                    />
                    <rect
                      x={x}
                      y={170 - netH}
                      width={barW}
                      height={netH}
                      rx={5}
                      fill={selected ? '#F5B82E' : '#6D3BB3'}
                      opacity={0.9}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 7}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={selected ? '#101828' : '#667085'}
                    >
                      {pt.orders}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={192}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill={selected ? '#101828' : '#667085'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="admin-legend-row">
            <span>
              <i style={{ background: '#168A52' }} /> GMV Transaksi (Hover/Klik batang)
            </span>
            <span>
              <i style={{ background: '#F5B82E' }} /> Pendapatan Bersih Puro
            </span>
          </div>
        </div>

        {/* Service & Payment Breakdown Card */}
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <p className="admin-chart-eyebrow">KOMPOSISI LAYANAN</p>
            <h3 className="admin-card-title" style={{ margin: 0 }}>
              Porsi Layanan &amp; Pembayaran
            </h3>
          </div>

          {/* Crisp SVG Donut Chart */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <svg width={118} height={118} viewBox="0 0 120 120">
              <circle cx={60} cy={60} r={44} fill="none" stroke="#EAF7F0" strokeWidth={16} />
              {/* PuroFood */}
              {foodDash > 0 && (
                <circle
                  cx={60}
                  cy={60}
                  r={44}
                  fill="none"
                  stroke="#168A52"
                  strokeWidth={16}
                  strokeDasharray={`${foodDash} ${circum}`}
                  transform="rotate(-90 60 60)"
                />
              )}
              {/* PuroMart */}
              {martDash > 0 && (
                <circle
                  cx={60}
                  cy={60}
                  r={44}
                  fill="none"
                  stroke="#6D3BB3"
                  strokeWidth={16}
                  strokeDasharray={`${martDash} ${circum}`}
                  strokeDashoffset={-foodDash}
                  transform="rotate(-90 60 60)"
                />
              )}
              {/* PuroKirim */}
              {kirimDash > 0 && (
                <circle
                  cx={60}
                  cy={60}
                  r={44}
                  fill="none"
                  stroke="#F5B82E"
                  strokeWidth={16}
                  strokeDasharray={`${kirimDash} ${circum}`}
                  strokeDashoffset={-(foodDash + martDash)}
                  transform="rotate(-90 60 60)"
                />
              )}
              <text x={60} y={56} textAnchor="middle" fontSize="16" fontWeight="800" fill="#101828">
                {totalOrders}
              </text>
              <text x={60} y={72} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#667085">
                Order Live
              </text>
            </svg>

            <div style={{ flex: 1, minWidth: 130, display: 'grid', gap: 8 }}>
              {[
                { name: 'PuroFood', pct: `${foodPct}%`, color: '#168A52', val: `${foodCount} order` },
                { name: 'PuroMart', pct: `${martPct}%`, color: '#6D3BB3', val: `${martCount} order` },
                { name: 'PuroKirim', pct: `${kirimPct}%`, color: '#F5B82E', val: `${kirimCount} order` },
              ].map((s) => (
                <div
                  key={s.name}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 3,
                        background: s.color,
                        display: 'inline-block',
                      }}
                    />
                    {s.name}
                  </span>
                  <span style={{ color: '#475467', fontWeight: 700 }}>
                    {s.pct} <small style={{ color: '#667085', fontWeight: 500 }}>({s.val})</small>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Split Stacked Bar */}
          <div style={{ borderTop: '1px solid #EAECF0', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
              <span>Metode Bayar (Non-Tunai {nonCashPct}%)</span>
              <span style={{ color: '#168A52' }}>
                {totalOrders > 0 ? 'Data Live' : 'Menunggu Transaksi'}
              </span>
            </div>
            <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', gap: 2, background: '#EDF2EF' }}>
              <div style={{ width: `${qrisPct}%`, background: '#168A52' }} title={`QRIS ${qrisPct}%`} />
              <div style={{ width: `${codPct}%`, background: '#F5B82E' }} title={`COD ${codPct}%`} />
              <div style={{ width: `${vaPct}%`, background: '#6D3BB3' }} title={`VA ${vaPct}%`} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#667085', marginTop: 6 }}>
              <span>QRIS {qrisPct}%</span>
              <span>COD {codPct}%</span>
              <span>VA {vaPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Peak Hour Order Heatmap / Bar */}
      <div className="admin-card">
        <div className="admin-chart-head">
          <div>
            <p className="admin-chart-eyebrow">JAM SIBUK HARIAN PURWOREJO</p>
            <h3 className="admin-card-title" style={{ margin: 0 }}>
              Distribusi Order per Jam
            </h3>
          </div>
          <span className="admin-badge" style={{ background: '#EAF7F0', color: '#146340', borderColor: '#BCE5CE' }}>
            {totalOrders > 0 ? `${totalOrders} order tercatat` : 'Menunggu order live pertama'}
          </span>
        </div>
        <div className="admin-peak-grid">
          {PEAK_HOURS.map((p) => {
            const pct = Math.round((p.orders / maxPeak) * 100);
            const isRush = p.orders >= 20;
            return (
              <div key={p.hour} className="admin-peak-col">
                <span className="admin-peak-num">{p.orders}</span>
                <div className="admin-peak-track">
                  <div
                    className="admin-peak-fill"
                    style={{
                      height: `${pct}%`,
                      background: isRush ? '#168A52' : '#A7DFC1',
                    }}
                  />
                </div>
                <span className="admin-peak-hour">{p.hour}:00</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
