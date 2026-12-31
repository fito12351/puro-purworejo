'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Bike,
  CheckCircle2,
  Headphones,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { calculateOrderBreakdown, WAVE_1_PURWOREJO_ZONES } from '@puro/shared';
import { LandingFaq } from '@/components/LandingFaq';
import { SiteNavbar } from '@/components/SiteNavbar';
import {
  SOFTY_BOUNCE,
  SOFTY_SPRING,
  SoftyAnimatedNumber,
  SoftyFloat,
  SoftyPopCard,
  SoftyPulseDot,
  SoftyReveal,
  SoftyStagger,
  SoftyStaggerItem,
} from '@/components/SoftyMotion';

function formatRp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export function AnimatedLanding() {
  const [simMode, setSimMode] = useState<'DELIVERY' | 'SELF_PICKUP'>('DELIVERY');
  const [simSubtotal, setSimSubtotal] = useState<number>(30_000);
  const [simDistanceKm, setSimDistanceKm] = useState<number>(3);

  const liveBreakdown = calculateOrderBreakdown({
    serviceType: 'PURO_FOOD',
    fulfillmentType: simMode,
    itemsSubtotalRp: simSubtotal,
    distanceMeters: simMode === 'SELF_PICKUP' ? 0 : simDistanceKm * 1000,
  });

  const marqueeItems = [
    'Komisi UMKM Cuma 5%',
    'Driver Terima 90% Ongkir',
    'Khusus Kabupaten Purworejo',
    'Antar Driver & Ambil Sendiri',
    'QRIS & COD Tersedia',
    'Customer Service Lokal Siaga',
  ];

  return (
    <>
      <SiteNavbar />

      <main>
        {/* Split Hero */}
        <section className="hero-wrap">
          <div className="hero-watermark" aria-hidden="true">
            puro
          </div>
          <div className="container hero-grid">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SOFTY_SPRING}
            >
              <motion.span
                className="softy-tag"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SOFTY_BOUNCE, delay: 0.08 }}
                style={{ background: 'var(--puro-secondary)', color: '#fff' }}
              >
                <SoftyPulseDot color="#F6C945" size={9} />
                <MapPin size={14} /> KHUSUS KABUPATEN PURWOREJO
              </motion.span>
              <h1 className="hero-h1">
                Kuliner, Belanja UMKM &amp; Kirim Paket Lokal Purworejo.
              </h1>
              <p className="hero-lead">
                Dukung warung dan driver lokal Purworejo! Pesan makanan <strong>PuroFood</strong>,
                belanja toko <strong>PuroMart</strong> (Antar Driver atau Ambil Sendiri), sampai
                kirim paket <strong>PuroKirim</strong> — harga jujur karena komisi UMKM cuma{' '}
                <strong>5%</strong>.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <motion.a
                  href="#unduh"
                  className="softy-btn softy-btn-accent"
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ y: 2, scale: 0.97 }}
                  transition={SOFTY_BOUNCE}
                  style={{ padding: '12px 22px', fontSize: 15 }}
                >
                  Download di Google Play
                </motion.a>
                <motion.a
                  href="#kemitraan"
                  className="softy-btn"
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ y: 2, scale: 0.97 }}
                  transition={SOFTY_BOUNCE}
                  style={{
                    padding: '12px 20px',
                    fontSize: 15,
                    background: '#fff',
                    color: 'var(--puro-ink)',
                  }}
                >
                  Daftar UMKM / Driver
                </motion.a>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 14,
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: '#e0f7ec',
                }}
              >
                <span>✓ Komisi UMKM cuma 5%</span>
                <span>✓ Driver terima 90% ongkir</span>
                <span>✓ Bayar QRIS &amp; COD</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SOFTY_SPRING, delay: 0.12 }}
            >
              <SoftyFloat distance={6} duration={4.8}>
                <div className="hero-showcase">
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 800,
                      fontSize: 13,
                      color: 'var(--puro-secondary)',
                      textAlign: 'center',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Sparkles size={15} /> 3 Aplikasi, 1 Ekosistem Lokal
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 12,
                      width: '100%',
                    }}
                  >
                    {[
                      { src: '/brand/icon-puro.png', name: 'Puro', role: 'Pembeli' },
                      { src: '/brand/icon-puromitra.png', name: 'PuroMitra', role: 'UMKM' },
                      { src: '/brand/icon-purodriver.png', name: 'PuroDriver', role: 'Driver' },
                    ].map((app, i) => (
                      <motion.div
                        key={app.name}
                        whileHover={{ y: -6, rotate: i === 1 ? 0 : i === 0 ? -4 : 4, scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={SOFTY_BOUNCE}
                        style={{ textAlign: 'center', cursor: 'pointer' }}
                      >
                        <img
                          src={app.src}
                          alt={app.name}
                          width={88}
                          height={88}
                          style={{
                            width: '100%',
                            maxWidth: 88,
                            height: 'auto',
                            borderRadius: 18,
                            border: '2px solid var(--puro-ink)',
                            boxShadow: '0 3px 0 var(--puro-ink)',
                          }}
                        />
                        <div
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontWeight: 800,
                            fontSize: 15,
                            marginTop: 6,
                          }}
                        >
                          {app.name}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--puro-muted)' }}>
                          {app.role}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div
                    style={{
                      background: '#fff',
                      border: '1.5px solid var(--puro-ink)',
                      borderRadius: 10,
                      padding: '9px 12px',
                      fontSize: 12.5,
                      fontWeight: 800,
                      textAlign: 'center',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <SoftyPulseDot color="#249F5D" size={8} />
                    <span>Wave 1 Aktif: Purworejo Kota · Banyuurip · Bayan · Kutoarjo</span>
                  </div>
                </div>
              </SoftyFloat>
            </motion.div>
          </div>
        </section>

        {/* Clean Accent Marquee */}
        <div className="marquee-wrap" aria-hidden="true">
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems].map((item, i) => (
              <span key={i}>★ {item}</span>
            ))}
          </div>
        </div>

        {/* Value Highlights */}
        <section className="section">
          <div className="container">
            <SoftyStagger className="grid-3">
              {[
                {
                  icon: Store,
                  bg: 'var(--puro-surface-purple)',
                  color: 'var(--puro-secondary)',
                  title: 'Ramah UMKM (Komisi 5%)',
                  desc: '4×–6× lebih ringan dibanding aplikasi nasional (20%–30%), jadi harga makanan tetap bersahabat seperti makan di tempat.',
                },
                {
                  icon: Bike,
                  bg: 'var(--puro-surface-yellow)',
                  color: 'var(--puro-ink)',
                  title: 'Driver Terima 90% Ongkir',
                  desc: 'Auto-offer berantai ke driver terdekat biar aman di jalan, tanpa rebutan layar, dengan potongan cuma 10%.',
                },
                {
                  icon: Headphones,
                  bg: 'var(--puro-surface-green)',
                  color: 'var(--puro-primary-deep)',
                  title: 'CS Lokal Purworejo Siaga',
                  desc: 'Ada kendala pesanan atau COD? Tiket & Live Chat CS langsung di dalam aplikasi plus WhatsApp CS resmi setiap hari.',
                },
              ].map((v) => {
                const Icon = v.icon;
                return (
                  <SoftyStaggerItem key={v.title}>
                    <SoftyPopCard className="softy-card" style={{ padding: 22, height: '100%' }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 12,
                          background: v.bg,
                          color: v.color,
                          border: '2px solid var(--puro-ink)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: 14,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <h3 style={{ fontSize: 20, marginBottom: 6 }}>{v.title}</h3>
                      <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>
                        {v.desc}
                      </p>
                    </SoftyPopCard>
                  </SoftyStaggerItem>
                );
              })}
            </SoftyStagger>
          </div>
        </section>

        {/* 3 Layanan Utama & Simulator Tarif Interaktif */}
        <section id="layanan" className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <SoftyReveal style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Layanan Fase 1 · Siap Pakai</div>
              <h2 className="section-h2">Satu Aplikasi untuk Kebutuhan Harian Purworejo</h2>
            </SoftyReveal>

            <SoftyStagger className="grid-3" style={{ marginBottom: 28 }}>
              {[
                {
                  badge: 'DELIVERY & SELF-PICKUP',
                  title: 'PuroFood',
                  icon: UtensilsCrossed,
                  band: 'var(--puro-surface-yellow)',
                  desc: 'Pesan dawet ireng, soto, nasi goreng, hingga kopi kekinian dari UMKM kuliner Purworejo.',
                },
                {
                  badge: 'DELIVERY & SELF-PICKUP',
                  title: 'PuroMart',
                  icon: ShoppingBag,
                  band: 'var(--puro-surface-purple)',
                  desc: 'Belanja sembako, kebutuhan harian, dan oleh-oleh khas Purworejo langsung dari toko sekitar.',
                },
                {
                  badge: 'KIRIM INSTAN PURWOREJO',
                  title: 'PuroKirim',
                  icon: Package,
                  band: 'var(--puro-surface-green)',
                  desc: 'Kirim paket, dokumen, atau titipan barang antar titik di Purworejo (maks. 20 kg) dengan bukti foto.',
                },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <SoftyStaggerItem key={s.title}>
                    <SoftyPopCard
                      className="softy-card"
                      style={{ overflow: 'hidden', height: '100%' }}
                    >
                      <div
                        style={{
                          background: s.band,
                          padding: '14px 18px',
                          borderBottom: '2px solid var(--puro-ink)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontWeight: 800,
                            fontSize: 11.5,
                            letterSpacing: '0.04em',
                          }}
                        >
                          {s.badge}
                        </span>
                        <Icon size={20} />
                      </div>
                      <div style={{ padding: 20 }}>
                        <h3 style={{ fontSize: 22, marginBottom: 6 }}>{s.title}</h3>
                        <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>
                          {s.desc}
                        </p>
                      </div>
                    </SoftyPopCard>
                  </SoftyStaggerItem>
                );
              })}
            </SoftyStagger>

            {/* Interactive Tariff Simulator */}
            <SoftyReveal>
              <div id="simulasi" className="softy-card" style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    background: 'var(--puro-surface-yellow)',
                    padding: '16px 22px',
                    borderBottom: '2px solid var(--puro-ink)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 20 }}>Kalkulator Tarif Transparan Puro</h3>
                    <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--puro-muted)' }}>
                      Geser jarak &amp; nominal belanja — lihat langsung pembagian bersih UMKM (95%)
                      dan Driver (90%)!
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {(['DELIVERY', 'SELF_PICKUP'] as const).map((m) => (
                      <motion.button
                        key={m}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSimMode(m)}
                        className={`softy-btn ${
                          simMode === m ? 'softy-btn-primary' : ''
                        }`}
                        style={{
                          padding: '7px 14px',
                          fontSize: 13,
                          background: simMode === m ? 'var(--puro-primary)' : '#fff',
                          color: simMode === m ? '#fff' : 'var(--puro-ink)',
                        }}
                      >
                        {m === 'DELIVERY' ? 'Antar Driver' : 'Ambil Sendiri'}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div className="grid-2" style={{ padding: 22, alignItems: 'center' }}>
                  <div style={{ display: 'grid', gap: 16 }}>
                    <label style={{ display: 'grid', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800 }}>
                        <span>Subtotal Pesanan UMKM</span>
                        <span className="softy-price" style={{ color: 'var(--puro-primary-deep)' }}>
                          {formatRp(simSubtotal)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15000}
                        max={150000}
                        step={5000}
                        value={simSubtotal}
                        onChange={(e) => setSimSubtotal(Number(e.target.value))}
                        style={{ accentColor: 'var(--puro-primary)', cursor: 'pointer' }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'grid',
                        gap: 6,
                        opacity: simMode === 'SELF_PICKUP' ? 0.45 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 800 }}>
                        <span>Jarak Pengantaran</span>
                        <span className="softy-price" style={{ color: 'var(--puro-secondary)' }}>
                          {simMode === 'SELF_PICKUP' ? '0 km (Ambil di Toko)' : `${simDistanceKm} km`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={12}
                        step={1}
                        disabled={simMode === 'SELF_PICKUP'}
                        value={simDistanceKm}
                        onChange={(e) => setSimDistanceKm(Number(e.target.value))}
                        style={{ accentColor: 'var(--puro-secondary)', cursor: 'pointer' }}
                      />
                    </label>

                    <div
                      style={{
                        background: 'var(--puro-surface-green)',
                        border: '1.5px solid var(--puro-ink)',
                        borderRadius: 12,
                        padding: 12,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      UMKM terima bersih{' '}
                      <strong className="softy-price">
                        <SoftyAnimatedNumber value={liveBreakdown.merchantNetEarningRp} prefix="Rp" />
                      </strong>{' '}
                      (95%)
                      {simMode === 'DELIVERY' ? (
                        <>
                          {' '}
                          · Driver terima bersih{' '}
                          <strong className="softy-price">
                            <SoftyAnimatedNumber value={liveBreakdown.driverNetEarningRp} prefix="Rp" />
                          </strong>{' '}
                          (90%)
                        </>
                      ) : (
                        ' · Tanpa ongkir & tanpa antre pakai PIN 4-digit!'
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#FBFDFC',
                      border: '2px solid var(--puro-ink)',
                      borderRadius: 16,
                      padding: 18,
                      display: 'grid',
                      gap: 10,
                      fontSize: 14.5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Subtotal Pesanan</span>
                      <span className="softy-price">
                        <SoftyAnimatedNumber value={liveBreakdown.itemsSubtotalRp} prefix="Rp" />
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Ongkir Driver</span>
                      <span className="softy-price" style={{ color: simMode === 'SELF_PICKUP' ? 'var(--puro-primary)' : undefined }}>
                        {simMode === 'SELF_PICKUP' ? (
                          'Rp0 (Gratis)'
                        ) : (
                          <SoftyAnimatedNumber value={liveBreakdown.deliveryFeeRp} prefix="Rp" />
                        )}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Biaya Layanan Aplikasi</span>
                      <span className="softy-price">
                        <SoftyAnimatedNumber value={liveBreakdown.buyerPlatformFeeRp} prefix="Rp" />
                      </span>
                    </div>
                    <div
                      style={{
                        borderTop: '2px dashed var(--puro-ink)',
                        paddingTop: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 18,
                      }}
                    >
                      <strong>Total Pembeli</strong>
                      <strong className="softy-price" style={{ color: 'var(--puro-primary-deep)' }}>
                        <SoftyAnimatedNumber value={liveBreakdown.grandTotalRp} prefix="Rp" />
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </SoftyReveal>
          </div>
        </section>

        {/* 3-Step Cara Pakai */}
        <section id="cara-pakai" className="section mint-band">
          <div className="container">
            <SoftyReveal style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Cara Pesan · Super Gampang</div>
              <h2 className="section-h2">3 Langkah Pesan di Puro</h2>
            </SoftyReveal>

            <SoftyStagger className="grid-3">
              {[
                {
                  step: '01',
                  bg: 'var(--puro-accent)',
                  title: 'Pilih Warung atau PuroKirim',
                  desc: 'Masuk 1-klik pakai akun Google atau Email, pilih kuliner/barang UMKM terdekat di Purworejo atau tentukan titik jemput-antar paket.',
                },
                {
                  step: '02',
                  bg: 'var(--puro-surface-purple)',
                  title: 'Pilih Antar Driver / Self-Pickup',
                  desc: 'Bayar praktis pakai QRIS, E-Wallet, Virtual Account (Midtrans), atau Tunai COD sampai Rp50.000.',
                },
                {
                  step: '03',
                  bg: 'var(--puro-surface-green)',
                  title: 'Pantau Live Map Sampai Tiba',
                  desc: 'Lacak posisi driver real-time, chat langsung di dalam aplikasi, atau tunjukkan PIN 4-digit untuk Ambil Sendiri.',
                },
              ].map((item) => (
                <SoftyStaggerItem key={item.step}>
                  <SoftyPopCard className="softy-card" style={{ padding: 22, height: '100%' }}>
                    <span
                      className="softy-tag"
                      style={{ background: item.bg, color: 'var(--puro-ink)', marginBottom: 12 }}
                    >
                      Langkah {item.step}
                    </span>
                    <h3 style={{ fontSize: 20, marginBottom: 6 }}>{item.title}</h3>
                    <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>
                      {item.desc}
                    </p>
                  </SoftyPopCard>
                </SoftyStaggerItem>
              ))}
            </SoftyStagger>

            <SoftyReveal delay={0.1}>
              <div
                className="softy-card"
                style={{
                  marginTop: 20,
                  padding: '16px 20px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  fontSize: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ShieldCheck size={22} color="var(--puro-primary)" />
                  <div>
                    <strong>Zona Aktif Gelombang 1:</strong>{' '}
                    {WAVE_1_PURWOREJO_ZONES.map((z) => z.name.replace('Kecamatan ', '')).join(' · ')}
                  </div>
                </div>
                <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--puro-secondary)' }}>
                  Midtrans (QRIS · GoPay · VA) &amp; COD
                </span>
              </div>
            </SoftyReveal>
          </div>
        </section>

        {/* Duo Kartu Kemitraan */}
        <section id="kemitraan" className="section">
          <div className="container">
            <SoftyReveal style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Tumbuh Bareng Purworejo</div>
              <h2 className="section-h2">Gabung Kloter Pertama Mitra Lokal</h2>
            </SoftyReveal>

            <SoftyStagger className="grid-2">
              <SoftyStaggerItem>
                <SoftyPopCard
                  className="softy-card"
                  style={{
                    background: 'var(--puro-secondary)',
                    color: '#fff',
                    padding: 26,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 18,
                    height: '100%',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                      <img
                        src="/brand/icon-puromitra.png"
                        alt="PuroMitra"
                        width={52}
                        height={52}
                        style={{ borderRadius: 14, border: '2px solid var(--puro-ink)' }}
                      />
                      <div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: 'var(--puro-accent)',
                            letterSpacing: '0.06em',
                          }}
                        >
                          UNTUK WARUNG &amp; TOKO UMKM
                        </span>
                        <h3 style={{ fontSize: 26, color: '#fff' }}>PuroMitra</h3>
                      </div>
                    </div>
                    <p style={{ color: '#f1e8ff', margin: '0 0 14px', fontSize: 14.5 }}>
                      Perluas jangkauan pembeli se-Purworejo tanpa tercekik potongan besar. Gratis
                      dibantu foto &amp; input menu untuk 40 UMKM kloter pertama!
                    </p>
                    <div style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 700 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Komisi ringan cuma 5%
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Pencairan transparan H+1–H+2 hari
                        kerja
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Dapat stiker QR toko siap tempel
                      </div>
                    </div>
                  </div>
                  <a
                    href="https://wa.me/6281234567890?text=Halo%20Admin%20Puro%2C%20saya%20mau%20daftar%20UMKM%20PuroMitra"
                    className="softy-btn softy-btn-accent"
                    style={{ padding: '11px 18px', fontSize: 15, alignSelf: 'flex-start' }}
                  >
                    Daftar UMKM PuroMitra →
                  </a>
                </SoftyPopCard>
              </SoftyStaggerItem>

              <SoftyStaggerItem>
                <SoftyPopCard
                  className="softy-card"
                  style={{
                    background: 'var(--puro-primary-deep)',
                    color: '#fff',
                    padding: 26,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 18,
                    height: '100%',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                      <img
                        src="/brand/icon-purodriver.png"
                        alt="PuroDriver"
                        width={52}
                        height={52}
                        style={{ borderRadius: 14, border: '2px solid var(--puro-ink)' }}
                      />
                      <div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: 'var(--puro-accent)',
                            letterSpacing: '0.06em',
                          }}
                        >
                          UNTUK DRIVER &amp; KURIR LOKAL
                        </span>
                        <h3 style={{ fontSize: 26, color: '#fff' }}>PuroDriver</h3>
                      </div>
                    </div>
                    <p style={{ color: '#dbf3e7', margin: '0 0 14px', fontSize: 14.5 }}>
                      Cari penghasilan fleksibel di kota sendiri. Antar makanan, barang UMKM, dan
                      paket PuroKirim dengan sistem auto-offer yang aman.
                    </p>
                    <div style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 700 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Bawa pulang 90% ongkir bersih
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Order masuk otomatis ke driver
                        terdekat
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={16} color="#F6C945" /> Jam kerja bebas (Online/Offline
                        kapan saja)
                      </div>
                    </div>
                  </div>
                  <a
                    href="https://wa.me/6281234567890?text=Halo%20Admin%20Puro%2C%20saya%20mau%20daftar%20PuroDriver"
                    className="softy-btn softy-btn-accent"
                    style={{ padding: '11px 18px', fontSize: 15, alignSelf: 'flex-start' }}
                  >
                    Daftar Mitra PuroDriver →
                  </a>
                </SoftyPopCard>
              </SoftyStaggerItem>
            </SoftyStagger>
          </div>
        </section>

        {/* FAQ 2-Kolom */}
        <section id="faq" className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="faq-grid">
              <SoftyReveal>
                <div className="section-eyebrow">Pertanyaan Umum</div>
                <h2 className="section-h2">Masih Ada yang Bikin Penasaran?</h2>
                <p style={{ color: 'var(--puro-muted)', marginBottom: 18, fontSize: 15 }}>
                  Tim Customer Service Puro siap bantu setiap hari pukul{' '}
                  <strong>08.00 – 21.00 WIB</strong>.
                </p>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20CS%20Puro%2C%20saya%20ingin%20bertanya"
                  className="softy-btn softy-btn-primary"
                  style={{ padding: '11px 18px', fontSize: 14.5 }}
                >
                  Tanya CS Puro via WhatsApp
                </a>
              </SoftyReveal>
              <SoftyReveal delay={0.08}>
                <LandingFaq />
              </SoftyReveal>
            </div>
          </div>
        </section>

        {/* Pre-Footer & Footer */}
        <section
          id="unduh"
          style={{
            background: 'var(--puro-primary-deep)',
            color: '#fff',
            padding: '56px 0 36px',
            borderTop: '2px solid var(--puro-ink)',
          }}
        >
          <div className="container">
            <SoftyReveal>
              <div
                className="softy-card"
                style={{
                  background: 'var(--puro-accent)',
                  color: 'var(--puro-ink)',
                  padding: '28px 26px',
                  borderRadius: 20,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 20,
                  marginBottom: 40,
                }}
              >
                <div style={{ maxWidth: 600 }}>
                  <h2 style={{ fontSize: 'clamp(24px, 2.6vw, 34px)', marginBottom: 8 }}>
                    Siap Dukung UMKM &amp; Driver Lokal Purworejo?
                  </h2>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 15 }}>
                    Segera hadir di Google Play Store: Puro (Pembeli), PuroMitra (UMKM), dan
                    PuroDriver (Kurir).
                  </p>
                </div>
                <motion.a
                  href="#kemitraan"
                  className="softy-btn"
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SOFTY_BOUNCE}
                  style={{
                    background: 'var(--puro-ink)',
                    color: '#fff',
                    padding: '12px 20px',
                    fontSize: 15,
                  }}
                >
                  Gabung Closed Beta Purworejo
                </motion.a>
              </div>
            </SoftyReveal>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 20,
                paddingBottom: 24,
                borderBottom: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 26 }}>
                  puro
                </div>
                <p style={{ margin: '4px 0 0', color: '#cde7da', maxWidth: 320, fontSize: 13.5 }}>
                  Super-app lokal Kabupaten Purworejo untuk kuliner, belanja UMKM, dan kirim paket
                  instan.
                </p>
              </div>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 14, fontWeight: 700 }}
              >
                <Link href="/privacy" style={{ color: 'var(--puro-accent)' }}>
                  Kebijakan Privasi
                </Link>
                <Link href="/terms" style={{ color: 'var(--puro-accent)' }}>
                  Syarat &amp; Ketentuan
                </Link>
                <Link href="/delete-account" style={{ color: 'var(--puro-accent)' }}>
                  Hapus Akun
                </Link>
                <Link href="/admin" style={{ color: '#fff' }}>
                  Dashboard Admin
                </Link>
              </div>
            </div>

            <div style={{ paddingTop: 18, fontSize: 12.5, color: '#b4dac7' }}>
              © 2027 Puro — Kabupaten Purworejo, Jawa Tengah. Seluruh hak cipta dilindungi.
            </div>
          </div>
        </section>
      </main>

      <motion.a
        href="https://wa.me/6281234567890?text=Halo%20CS%20Puro%2C%20saya%20butuh%20bantuan"
        className="wa-fab"
        whileHover={{ scale: 1.07, y: -3 }}
        whileTap={{ scale: 0.94 }}
        transition={SOFTY_BOUNCE}
        aria-label="Hubungi Customer Service Puro via WhatsApp"
      >
        <SoftyPulseDot color="#FFFFFF" size={8} />
        <Headphones size={18} />
        <span>CS Puro</span>
      </motion.a>
    </>
  );
}
