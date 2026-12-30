import Link from 'next/link';
import {
  Bike,
  CheckCircle2,
  Headphones,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { calculateOrderBreakdown, WAVE_1_PURWOREJO_ZONES } from '@puro/shared';
import { LandingFaq } from '@/components/LandingFaq';
import { SiteNavbar } from '@/components/SiteNavbar';

function formatRp(n: number): string {
  return `Rp${n.toLocaleString('id-ID')}`;
}

export default function HomePage() {
  const sampleDelivery = calculateOrderBreakdown({
    serviceType: 'PURO_FOOD',
    fulfillmentType: 'DELIVERY',
    itemsSubtotalRp: 30_000,
    distanceMeters: 3000,
    deliveryFeeOverrideRp: 8_000,
  });

  const samplePickup = calculateOrderBreakdown({
    serviceType: 'PURO_FOOD',
    fulfillmentType: 'SELF_PICKUP',
    itemsSubtotalRp: 30_000,
    distanceMeters: 0,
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
            <div>
              <span
                className="softy-tag"
                style={{ background: 'var(--puro-secondary)', color: '#fff' }}
              >
                <MapPin size={14} /> KHUSUS KABUPATEN PURWOREJO
              </span>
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
                <a
                  href="#unduh"
                  className="softy-btn softy-btn-accent"
                  style={{ padding: '12px 22px', fontSize: 15 }}
                >
                  Download di Google Play
                </a>
                <a
                  href="#kemitraan"
                  className="softy-btn"
                  style={{
                    padding: '12px 20px',
                    fontSize: 15,
                    background: '#fff',
                    color: 'var(--puro-ink)',
                  }}
                >
                  Daftar UMKM / Driver
                </a>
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
            </div>

            <div>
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
                  }}
                >
                  3 Aplikasi, 1 Ekosistem Lokal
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
                  ].map((app) => (
                    <div key={app.name} style={{ textAlign: 'center' }}>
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
                    </div>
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
                  }}
                >
                  Wave 1 Aktif: Purworejo Kota · Banyuurip · Bayan · Kutoarjo
                </div>
              </div>
            </div>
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
            <div className="grid-3">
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
                  <div key={v.title} className="softy-card" style={{ padding: 22 }}>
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
                    <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>{v.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3 Layanan Utama & Simulasi Tarif */}
        <section id="layanan" className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Layanan Fase 1 · Siap Pakai</div>
              <h2 className="section-h2">Satu Aplikasi untuk Kebutuhan Harian Purworejo</h2>
            </div>

            <div className="grid-3" style={{ marginBottom: 24 }}>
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
                  <div
                    key={s.title}
                    className="softy-card softy-card-hover"
                    style={{ overflow: 'hidden' }}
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
                      <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid-2">
              <div className="softy-card" style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    background: 'var(--puro-surface-yellow)',
                    padding: '14px 20px',
                    borderBottom: '2px solid var(--puro-ink)',
                  }}
                >
                  <h3 style={{ fontSize: 19 }}>Contoh Hitungan Delivery (Jarak 3 km)</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--puro-muted)' }}>
                    Pesan Rp30.000 di Warung Bu Siti · Bayar QRIS Midtrans
                  </p>
                </div>
                <div style={{ padding: 20, display: 'grid', gap: 8, fontSize: 14.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal Pesanan</span>
                    <span className="softy-price">{formatRp(sampleDelivery.itemsSubtotalRp)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Ongkir Driver</span>
                    <span className="softy-price">{formatRp(sampleDelivery.deliveryFeeRp)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Biaya Layanan Aplikasi</span>
                    <span className="softy-price">
                      {formatRp(sampleDelivery.buyerPlatformFeeRp)}
                    </span>
                  </div>
                  <div
                    style={{
                      borderTop: '1.5px dashed var(--puro-ink)',
                      paddingTop: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 16,
                    }}
                  >
                    <strong>Total Pembeli</strong>
                    <strong className="softy-price">{formatRp(sampleDelivery.grandTotalRp)}</strong>
                  </div>
                  <div
                    style={{
                      background: 'var(--puro-surface-green)',
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    UMKM terima bersih <strong>{formatRp(sampleDelivery.merchantNetEarningRp)}</strong>{' '}
                    (95%) · Driver terima bersih{' '}
                    <strong>{formatRp(sampleDelivery.driverNetEarningRp)}</strong> (90%)
                  </div>
                </div>
              </div>

              <div className="softy-card" style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    background: 'var(--puro-surface-purple)',
                    padding: '14px 20px',
                    borderBottom: '2px solid var(--puro-ink)',
                  }}
                >
                  <h3 style={{ fontSize: 19 }}>Contoh Hitungan Ambil Sendiri (Self-Pickup)</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--puro-muted)' }}>
                    Pesan dari rumah, ambil di warung pakai PIN 4-digit tanpa antre
                  </p>
                </div>
                <div style={{ padding: 20, display: 'grid', gap: 8, fontSize: 14.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Subtotal Pesanan</span>
                    <span className="softy-price">{formatRp(samplePickup.itemsSubtotalRp)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Ongkir</span>
                    <span className="softy-price" style={{ color: 'var(--puro-primary)' }}>
                      Rp0 (Gratis)
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Biaya Layanan Self-Pickup</span>
                    <span className="softy-price">{formatRp(samplePickup.buyerPlatformFeeRp)}</span>
                  </div>
                  <div
                    style={{
                      borderTop: '1.5px dashed var(--puro-ink)',
                      paddingTop: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 16,
                    }}
                  >
                    <strong>Total Pembeli</strong>
                    <strong className="softy-price">{formatRp(samplePickup.grandTotalRp)}</strong>
                  </div>
                  <div
                    style={{
                      background: 'var(--puro-surface-purple)',
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    Bebas dipakai warga dari seluruh 16 kecamatan Purworejo saat sedang menuju toko!
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Cara Pakai */}
        <section id="cara-pakai" className="section mint-band">
          <div className="container">
            <div style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Cara Pesan · Super Gampang</div>
              <h2 className="section-h2">3 Langkah Pesan di Puro</h2>
            </div>

            <div className="grid-3">
              {[
                {
                  step: '01',
                  bg: 'var(--puro-accent)',
                  title: 'Pilih Warung atau PuroKirim',
                  desc: 'Masuk 1-klik pakai akun Google, pilih kuliner/barang UMKM terdekat di Purworejo atau tentukan titik jemput-antar paket.',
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
                <div key={item.step} className="softy-card" style={{ padding: 22 }}>
                  <span
                    className="softy-tag"
                    style={{ background: item.bg, color: 'var(--puro-ink)', marginBottom: 12 }}
                  >
                    Langkah {item.step}
                  </span>
                  <h3 style={{ fontSize: 20, marginBottom: 6 }}>{item.title}</h3>
                  <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 14.5 }}>{item.desc}</p>
                </div>
              ))}
            </div>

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
          </div>
        </section>

        {/* Duo Kartu Kemitraan */}
        <section id="kemitraan" className="section">
          <div className="container">
            <div style={{ marginBottom: 24 }}>
              <div className="section-eyebrow">Tumbuh Bareng Purworejo</div>
              <h2 className="section-h2">Gabung Kloter Pertama Mitra Lokal</h2>
            </div>

            <div className="grid-2">
              <div
                className="softy-card"
                style={{
                  background: 'var(--puro-secondary)',
                  color: '#fff',
                  padding: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 18,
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
              </div>

              <div
                className="softy-card"
                style={{
                  background: 'var(--puro-primary-deep)',
                  color: '#fff',
                  padding: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 18,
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
              </div>
            </div>
          </div>
        </section>

        {/* FAQ 2-Kolom (Clean Responsive — NO inline grid override!) */}
        <section id="faq" className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="faq-grid">
              <div>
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
              </div>
              <LandingFaq />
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
              <a
                href="#kemitraan"
                className="softy-btn"
                style={{
                  background: 'var(--puro-ink)',
                  color: '#fff',
                  padding: '12px 20px',
                  fontSize: 15,
                }}
              >
                Gabung Closed Beta Purworejo
              </a>
            </div>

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

      <a
        href="https://wa.me/6281234567890?text=Halo%20CS%20Puro%2C%20saya%20butuh%20bantuan"
        className="wa-fab"
        aria-label="Hubungi Customer Service Puro via WhatsApp"
      >
        <Headphones size={18} />
        <span>CS Puro</span>
      </a>
    </>
  );
}
