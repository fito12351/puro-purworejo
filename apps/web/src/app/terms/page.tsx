import Link from 'next/link';

export const metadata = {
  title: 'Syarat & Ketentuan — Puro, PuroMitra & PuroDriver',
};

export default function TermsPage() {
  return (
    <div style={{ background: 'var(--puro-surface-purple)', minHeight: '100vh', padding: '40px 20px' }}>
      <div className="softy-card legal-card">
        <Link href="/" style={{ fontWeight: 800, color: 'var(--puro-primary)' }}>
          ← Kembali ke Beranda Puro
        </Link>
        <h1 style={{ fontSize: 36, marginTop: 16 }}>
          Syarat &amp; Ketentuan Layanan — Puro
        </h1>
        <p style={{ color: 'var(--puro-muted)', fontWeight: 700 }}>
          Wilayah Layanan: Khusus Kabupaten Purworejo, Jawa Tengah
        </p>

        <h2>1. Layanan Puro</h2>
        <p>
          Puro menyediakan platform teknologi perantara untuk <strong>PuroFood</strong>,{' '}
          <strong>PuroMart</strong> (Antar Driver &amp; Ambil Sendiri/Self-Pickup), dan{' '}
          <strong>PuroKirim</strong> (kirim paket titik-ke-titik maksimal 20 kg) khusus wilayah
          Kabupaten Purworejo.
        </p>

        <h2>2. Pembayaran, COD &amp; Pembatalan</h2>
        <ul>
          <li>
            Pembayaran Non-Tunai diproses melalui Midtrans (QRIS, E-Wallet, Virtual Account) dengan
            Biaya Layanan Aplikasi transparan tanpa biaya tambahan khusus QRIS.
          </li>
          <li>
            Pembayaran Tunai (COD) dibatasi maksimal Rp50.000 untuk pengguna dengan WhatsApp
            terverifikasi. Pembatalan sepihak COD sebanyak 2 kali menonaktifkan fitur COD secara
            otomatis.
          </li>
          <li>
            Setelah UMKM menerima pesanan (<em>Sedang Disiapkan</em>), Pembeli tidak dapat
            membatalkan pesanan secara sepihak.
          </li>
        </ul>

        <h2>3. Bagi Hasil &amp; Jadwal Pencairan Mitra</h2>
        <p>
          Standar bagi hasil Puro adalah komisi UMKM <strong>5%</strong> (UMKM menerima 95%) dan
          potongan ongkir driver <strong>10%</strong> (Driver menerima 90%). Pendapatan non-tunai
          langsung tercatat di <strong>Saldo Tertahan</strong> dan berpindah ke{' '}
          <strong>Saldo Siap Tarik</strong> dalam <strong>H+1 s/d H+2 hari kerja (Senin–Jumat)</strong>{' '}
          mengikuti jadwal kliring bank/Midtrans.
        </p>

        <h2>4. Barang Terlarang PuroKirim &amp; Customer Service</h2>
        <p>
          Dilarang mengirim narkotika, senjata, bahan mudah terbakar/meledak, hewan hidup, uang
          tunai, atau barang ilegal. Nilai barang wajar disarankan maksimal Rp500.000. Seluruh
          kendala pesanan wajib dilaporkan ke <strong>CS Puro</strong> maksimal 1×24 jam disertai
          foto bukti.
        </p>
      </div>
    </div>
  );
}
