import Link from 'next/link';

export const metadata = {
  title: 'Kebijakan Privasi — Puro, PuroMitra & PuroDriver',
};

export default function PrivacyPage() {
  return (
    <div style={{ background: 'var(--puro-surface-green)', minHeight: '100vh', padding: '40px 20px' }}>
      <div className="softy-card legal-card">
        <Link href="/" style={{ fontWeight: 800, color: 'var(--puro-primary)' }}>
          ← Kembali ke Beranda Puro
        </Link>
        <h1 style={{ fontSize: 36, marginTop: 16 }}>
          Kebijakan Privasi — Puro, PuroMitra &amp; PuroDriver
        </h1>
        <p style={{ color: 'var(--puro-muted)', fontWeight: 700 }}>
          Berlaku efektif: 1 Januari 2027 · Kabupaten Purworejo, Jawa Tengah · Kontak: halo@puro.id
        </p>

        <h2>1. Data yang Kami Kumpulkan</h2>
        <ul>
          <li>
            <strong>Data Akun &amp; Kontak:</strong> Nama lengkap, email (Google Sign-In / email),
            nomor WhatsApp terverifikasi, alamat tersimpan, dan token notifikasi FCM.
          </li>
          <li>
            <strong>Aplikasi Puro (Pembeli):</strong> Mengakses lokasi <em>Foreground</em> saja saat
            aplikasi dibuka untuk validasi zona Purworejo &amp; alamat antar. Tidak mengakses lokasi
            latar belakang.
          </li>
          <li>
            <strong>Aplikasi PuroMitra (UMKM):</strong> Data usaha, foto KTP, foto toko, katalog
            produk, dan rekening pencairan. Tidak mengakses lokasi latar belakang.
          </li>
          <li>
            <strong>Aplikasi PuroDriver (Pengungkapan Lokasi Latar Belakang):</strong>{' '}
            PuroDriver mengumpulkan data lokasi latar belakang (<code>ACCESS_BACKGROUND_LOCATION</code>)
            bahkan saat aplikasi ditutup atau tidak aktif di layar depan <strong>HANYA</strong> ketika
            Mitra Driver mengaktifkan status <strong>ONLINE</strong> atau sedang mengantar pesanan,
            semata-mata untuk mencocokkan order terdekat di Purworejo dan menampilkan pelacakan
            pengantaran <em>real-time</em> kepada Pembeli. Pelacakan berhenti otomatis saat Driver
            beralih ke <strong>OFFLINE</strong>.
          </li>
        </ul>

        <h2>2. Keamanan Dokumen KYC &amp; Pihak Ketiga</h2>
        <p>
          Seluruh foto KTP, swafoto KTP, SIM C, dan STNK disimpan di penyimpanan privat terenkripsi
          (tanpa URL publik terbuka) dan hanya dapat dilihat oleh admin verifikasi melalui tautan
          berbatas waktu maksimal 5 menit. Kami tidak pernah menjual data pengguna. Pemrosesan
          pembayaran dilakukan melalui Midtrans berizin Bank Indonesia.
        </p>

        <h2>3. Hak Pengguna &amp; Penghapusan Akun</h2>
        <p>
          Sesuai UU No. 27 Tahun 2022 (UU PDP), Anda dapat mengakses, memperbarui, atau meminta
          penghapusan akun permanen kapan saja melalui menu <strong>Profil → Hapus Akun</strong> di
          aplikasi atau melalui{' '}
          <Link href="/delete-account" style={{ color: 'var(--puro-secondary)', fontWeight: 800 }}>
            halaman Permintaan Hapus Akun
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
