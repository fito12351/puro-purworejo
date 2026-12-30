import Link from 'next/link';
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
      {/* 1. Sticky Navbar */}
      <header className="softy-nav">
        <div className="container softy-nav-inner">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="/brand/icon-puro.png"
              alt="Logo Puro"
              width={44}
              height={44}
              style={{
                borderRadius: 12,
                border: '2px solid var(--puro-ink)',
                boxShadow: '0 2px 0 var(--puro-ink)',
              }}
            />
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: 26,
                  color: 'var(--puro-primary-deep)',
                  display: 'block',
                  lineHeight: 1,
                }}
              >
                puro
              </span>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--puro-secondary)' }}>
                KHUSUS PURWOREJO
              </span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Navigasi utama">
            <a href="#layanan">Layanan</a>
            <a href="#cara-pakai">Cara Pakai</a>
            <a href="#kemitraan">Gabung Mitra</a>
            <a href="#faq">FAQ</a>
            <Link href="/admin" style={{ color: 'var(--puro-secondary)' }}>
              Web Admin
            </Link>
          </nav>

          <a
            href="#unduh"
            className="softy-btn softy-btn-accent"
            style={{ padding: '10px 20px', fontSize: 15 }}
          >
            Download Puro
          </a>
        </div>
      </header>

      <main>
        {/* 2. Split Hero + Organic Hills + Tilted Marquee */}
        <section className="hero-wrap">
          <div className="hero-watermark" aria-hidden="true">
            puro
          </div>
          <div className="container hero-grid">
            <div>
              <span
                className="eyebrow-pill"
                style={{ background: 'var(--puro-secondary)', color: '#fff' }}
              >
                <MapPin size={15} /> KHUSUS KABUPATEN PURWOREJO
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

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
                <a
                  href="#unduh"
                  className="softy-btn softy-btn-accent"
                  style={{ padding: '14px 26px', fontSize: 17 }}
                >
                  Download di Google Play
                </a>
                <a
                  href="#kemitraan"
                  className="softy-btn"
                  style={{
                    padding: '14px 24px',
                    fontSize: 17,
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
                  gap: 16,
                  fontSize: 14,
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
              <div className="hero-circle">
                <span
                  className="eyebrow-pill"
                  style={{
                    background: '#fff',
                    color: 'var(--puro-secondary)',
                    fontSize: 13,
                  }}
                >
                  <Sparkles size={14} /> 3 Aplikasi, 1 Ekosistem Lokal
                </span>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 14,
                    width: '100%',
                  }}
                >
                  {[
                    {
                      src: '/brand/icon-puro.png',
                      name: 'Puro',
                      role: 'Pembeli',
                    },
                    {
                      src: '/brand/icon-puromitra.png',
                      name: 'PuroMitra',
                      role: 'UMKM',
                    },
                    {
                      src: '/brand/icon-purodriver.png',
                      name: 'PuroDriver',
                      role: 'Driver',
                    },
                  ].map((app) => (
                    <div key={app.name} style={{ textAlign: 'center', color: 'var(--puro-ink)' }}>
                      <img
                        src={app.src}
                        alt={app.name}
                        width={96}
                        height={96}
                        style={{
                          width: '100%',
                          height: 'auto',
                          borderRadius: 22,
                          border: '2px solid var(--puro-ink)',
                          boxShadow: '0 4px 0 var(--puro-ink)',
                        }}
                      />
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 800,
                          fontSize: 16,
                          marginTop: 8,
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
                    border: '2px solid var(--puro-ink)',
                    borderRadius: 16,
                    padding: '10px 16px',
                    fontSize: 13,
                    fontWeight: 800,
                    color: 'var(--puro-ink)',
                    textAlign: 'center',
                  }}
                >
                  Wave 1 Aktif: Purworejo Kota · Banyuurip · Bayan · Kutoarjo
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tilted Accent Marquee Ribbon */}
        <div className="marquee-wrap" aria-hidden="true">
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems].map((item, i) => (
              <span key={i}>★ {item}</span>
            ))}
          </div>
        </div>

        {/* 3. Value Highlights Strip */}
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
                  <div key={v.title} className="softy-card" style={{ padding: 28 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 18,
                        background: v.bg,
                        color: v.color,
                        border: '2px solid var(--puro-ink)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 16,
                      }}
                    >
                      <Icon size={26} />
                    </div>
                    <h3 style={{ fontSize: 22, marginBottom: 8 }}>{v.title}</h3>
                    <p style={{ margin: 0, color: 'var(--puro-muted)', fontSize: 15 }}>{v.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. 3 Layanan Utama & Transparansi Tarif */}
        <section id="layanan" className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div style={{ marginBottom: 32 }}>
              <div className="section-eyebrow">Layanan Fase 1 · Siap Pakai</div>
              <h2 className="section-h2">Satu Aplikasi untuk Semua Kebutuhan Harian Purworejo</h2>
            </div>

            <div className="grid-3" style={{ marginBottom: 32 }}>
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
                        padding: '20px 24px',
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
                          fontSize: 12,
                          letterSpacing: '0.04em',
                        }}
                      >
                        {s.badge}
                      </span>
                      <Icon size={24} />
                    </div>
                    <div style={{ padding: 24 }}>
                      <h3 style={{ fontSize: 26, marginBottom: 8 }}>{s.title}</h3>
                      <p style={{ margin: 0, color: 'var(--puro-muted)' }}>{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simulasi Tarif Transparan (Live dari @puro/shared) */}
            <div className="grid-2">
              <div className="softy-card" style={{ overflow: 'hidden' }}>
                <div
                  style={{
                    background: 'var(--puro-surface-yellow)',
                    padding: '18px 24px',
                    borderBottom: '2px solid var(--puro-ink)',
                  }}
                >
                  <h3 style={{ fontSize: 22 }}>Contoh Hitungan Delivery (Jarak 3 km)</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--puro-muted)' }}>
                    Pesan Rp30.000 di Warung Bu Siti · Bayar QRIS Midtrans
                  </p>
                </div>
                <div style={{ padding: 24, display: 'grid', gap: 10 }}>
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
                      borderTop: '2px dashed var(--puro-ink)',
                      paddingTop: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 18,
                    }}
                  >
                    <strong>Total Pembeli</strong>
                    <strong className="softy-price">{formatRp(sampleDelivery.grandTotalRp)}</strong>
                  </div>
                  <div
                    style={{
                      background: 'var(--puro-surface-green)',
                      borderRadius: 14,
                      padding: 12,
                      fontSize: 13,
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
                    padding: '18px 24px',
                    borderBottom: '2px solid var(--puro-ink)',
                  }}
                >
                  <h3 style={{ fontSize: 22 }}>Contoh Hitungan Ambil Sendiri (Self-Pickup)</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--puro-muted)' }}>
                    Pesan dari rumah, ambil di warung pakai PIN 4-digit tanpa antre
                  </p>
                </div>
                <div style={{ padding: 24, display: 'grid', gap: 10 }}>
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
                      borderTop: '2px dashed var(--puro-ink)',
                      paddingTop: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 18,
                    }}
                  >
                    <strong>Total Pembeli</strong>
                    <strong className="softy-price">{formatRp(samplePickup.grandTotalRp)}</strong>
                  </div>
                  <div
                    style={{
                      background: 'var(--puro-surface-purple)',
                      borderRadius: 14,
                      padding: 12,
                      fontSize: 13,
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

        {/* 5. Full-Bleed Mint 3-Step Cara Pakai */}
        <section id="cara-pakai" className="section mint-band">
          <div className="container">
            <div style={{ marginBottom: 36 }}>
              <div className="section-eyebrow">Cara Pesan · Super Gampang</div>
              <h2 className="section-h2">3 Langkah Pesan di Puro</h2>
            </div>

            <div className="grid-3">
              {[
                {
                  step: 'Langkah 1',
                  bg: 'var(--puro-accent)',
                  title: 'Pilih Warung atau PuroKirim',
                  desc: 'Masuk 1-klik pakai akun Google, pilih kuliner/barang UMKM terdekat di Purworejo atau tentukan titik jemput-antar paket.',
                },
                {
                  step: 'Langkah 2',
                  bg: '#fff',
                  title: 'Pilih Antar Driver / Self-Pickup',
                  desc: 'Bayar praktis pakai QRIS, E-Wallet, Virtual Account (Midtrans), atau Tunai COD sampai Rp50.000.',
                },
                {
                  step: 'Langkah 3',
                  bg: '#fff',
                  title: 'Pantau Live Map Sampai Tiba',
                  desc: 'Lacak posisi driver real-time, chat langsung di dalam aplikasi, atau tunjukkan PIN 4-digit untuk Ambil Sendiri.',
                },
              ].map((item) => (
                <div key={item.step} className="softy-card" style={{ padding: 28 }}>
                  <span
                    className="eyebrow-pill"
                    style={{ background: item.bg, color: 'var(--puro-ink)', marginBottom: 16 }}
                  >
                    {item.step}
                  </span>
                  <h3 style={{ fontSize: 23, marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ margin: 0, color: 'var(--puro-muted)' }}>{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Zona Wave 1 Bar */}
            <div
              className="softy-card"
              style={{
                marginTop: 28,
                padding: '20px 26px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <ShieldCheck size={28} color="var(--puro-primary)" />
                <div>
                  <strong>Zona Aktif Gelombang 1:</strong>{' '}
                  {WAVE_1_PURWOREJO_ZONES.map((z) => z.name.replace('Kecamatan ', '')).join(' · ')}
                </div>
              </div>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--puro-secondary)' }}>
                Pembayaran aman via Midtrans (QRIS · GoPay · VA) &amp; COD
              </span>
            </div>
          </div>
        </section>

        {/* 6. Duo Kartu Kemitraan (PuroMitra & PuroDriver) */}
        <section id="kemitraan" className="section">
          <div className="container">
            <div style={{ marginBottom: 32 }}>
              <div className="section-eyebrow">Tumbuh Bareng Purworejo</div>
              <h2 className="section-h2">Gabung Kloter Pertama Mitra Lokal</h2>
            </div>

            <div className="grid-2">
              {/* Kartu PuroMitra */}
              <div
                className="softy-card"
                style={{
                  background: 'var(--puro-secondary)',
                  color: '#fff',
                  padding: 32,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 20,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                    <img
                      src="/brand/icon-puromitra.png"
                      alt="PuroMitra"
                      width={60}
                      height={60}
                      style={{ borderRadius: 16, border: '2px solid var(--puro-ink)' }}
                    />
                    <div>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          color: 'var(--puro-accent)',
                          letterSpacing: '0.06em',
                        }}
                      >
                        UNTUK WARUNG &amp; TOKO UMKM
                      </span>
                      <h3 style={{ fontSize: 30, color: '#fff' }}>PuroMitra</h3>
                    </div>
                  </div>
                  <p style={{ color: '#f1e8ff', margin: '0 0 18px' }}>
                    Perluas jangkauan pembeli se-Purworejo tanpa tercekik potongan besar. Gratis
                    dibantu foto &amp; input menu untuk 40 UMKM kloter pertama!
                  </p>
                  <div style={{ display: 'grid', gap: 8, fontSize: 15, fontWeight: 700 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Komisi ringan cuma 5%
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Pencairan transparan H+1–H+2 hari
                      kerja
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Dapat stiker QR toko siap tempel
                    </div>
                  </div>
                </div>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20Admin%20Puro%2C%20saya%20mau%20daftar%20UMKM%20PuroMitra"
                  className="softy-btn softy-btn-accent"
                  style={{ padding: '13px 22px', fontSize: 16, alignSelf: 'flex-start' }}
                >
                  Daftar UMKM PuroMitra →
                </a>
              </div>

              {/* Kartu PuroDriver */}
              <div
                className="softy-card"
                style={{
                  background: 'var(--puro-primary-deep)',
                  color: '#fff',
                  padding: 32,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 20,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                    <img
                      src="/brand/icon-purodriver.png"
                      alt="PuroDriver"
                      width={60}
                      height={60}
                      style={{ borderRadius: 16, border: '2px solid var(--puro-ink)' }}
                    />
                    <div>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          color: 'var(--puro-accent)',
                          letterSpacing: '0.06em',
                        }}
                      >
                        UNTUK DRIVER &amp; KURIR LOKAL
                      </span>
                      <h3 style={{ fontSize: 30, color: '#fff' }}>PuroDriver</h3>
                    </div>
                  </div>
                  <p style={{ color: '#dbf3e7', margin: '0 0 18px' }}>
                    Cari penghasilan fleksibel di kota sendiri. Antar makanan, barang UMKM, dan
                    paket PuroKirim dengan sistem auto-offer yang aman.
                  </p>
                  <div style={{ display: 'grid', gap: 8, fontSize: 15, fontWeight: 700 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Bawa pulang 90% ongkir bersih
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Order masuk otomatis ke driver
                      terdekat
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="#F6C945" /> Jam kerja bebas (Online/Offline
                      kapan saja)
                    </div>
                  </div>
                </div>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20Admin%20Puro%2C%20saya%20mau%20daftar%20PuroDriver"
                  className="softy-btn softy-btn-accent"
                  style={{ padding: '13px 22px', fontSize: 16, alignSelf: 'flex-start' }}
                >
                  Daftar Mitra PuroDriver →
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ 2-Kolom */}
        <section id="faq" className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(260px, 360px) 1fr',
                gap: 40,
                alignItems: 'start',
              }}
              className="grid-2"
            >
              <div>
                <div className="section-eyebrow">Pertanyaan Umum</div>
                <h2 className="section-h2">Masih Ada yang Bikin Penasaran?</h2>
                <p style={{ color: 'var(--puro-muted)', marginBottom: 20 }}>
                  Tim Customer Service Puro siap bantu setiap hari pukul{' '}
                  <strong>08.00 – 21.00 WIB</strong>.
                </p>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20CS%20Puro%2C%20saya%20ingin%20bertanya"
                  className="softy-btn softy-btn-primary"
                  style={{ padding: '12px 22px', fontSize: 15 }}
                >
                  Tanya CS Puro via WhatsApp
                </a>
              </div>
              <LandingFaq />
            </div>
          </div>
        </section>

        {/* 8. Pre-Footer Accent CTA & Deep Footer */}
        <section
          id="unduh"
          style={{
            background: 'var(--puro-primary-deep)',
            color: '#fff',
            padding: '72px 0 40px',
            borderTop: '2px solid var(--puro-ink)',
          }}
        >
          <div className="container">
            <div
              className="softy-card"
              style={{
                background: 'var(--puro-accent)',
                color: 'var(--puro-ink)',
                padding: '36px 32px',
                borderRadius: 32,
                boxShadow: '0 6px 0 var(--puro-ink)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
                marginBottom: 48,
              }}
            >
              <div style={{ maxWidth: 620 }}>
                <h2 style={{ fontSize: 'clamp(28px, 3vw, 40px)', marginBottom: 10 }}>
                  Siap Dukung UMKM &amp; Driver Lokal Purworejo?
                </h2>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>
                  Segera hadir di Google Play Store: Puro (Pembeli), PuroMitra (UMKM), dan
                  PuroDriver (Kurir).
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <a
                  href="#kemitraan"
                  className="softy-btn"
                  style={{
                    background: 'var(--puro-ink)',
                    color: '#fff',
                    padding: '14px 24px',
                    fontSize: 16,
                  }}
                >
                  Gabung Closed Beta Purworejo
                </a>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 24,
                paddingBottom: 28,
                borderBottom: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28 }}>
                  puro
                </div>
                <p style={{ margin: '6px 0 0', color: '#cde7da', maxWidth: 340, fontSize: 14 }}>
                  Super-app lokal Kabupaten Purworejo untuk kuliner, belanja UMKM, dan kirim paket
                  instan.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, fontSize: 14, fontWeight: 700 }}>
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

            <div style={{ paddingTop: 20, fontSize: 13, color: '#b4dac7' }}>
              © 2027 Puro — Kabupaten Purworejo, Jawa Tengah. Seluruh hak cipta dilindungi.
            </div>
          </div>
        </section>
      </main>

      {/* 9. Floating WhatsApp CS FAB */}
      <a
        href="https://wa.me/6281234567890?text=Halo%20CS%20Puro%2C%20saya%20butuh%20bantuan"
        className="wa-fab"
        aria-label="Hubungi Customer Service Puro via WhatsApp"
      >
        <Headphones size={22} />
        <span>CS Puro</span>
      </a>
    </>
  );
}
