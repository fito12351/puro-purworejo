'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Wilayah mana saja yang dilayani oleh Puro?',
    a: 'Puro khusus melayani Kabupaten Purworejo. Pada Gelombang 1 (Wave 1), layanan antar aktif di koridor Purworejo Kota, Banyuurip, Bayan, dan Kutoarjo, lalu diperluas bertahap ke seluruh 16 kecamatan. Untuk Ambil Sendiri (Self-Pickup), warga dari kecamatan mana pun di Purworejo bebas memesan!',
  },
  {
    q: 'Kenapa harga makanan di Puro bisa sama dengan harga warung?',
    a: 'Karena komisi Puro untuk UMKM cuma 5% (jauh di bawah aplikasi besar 20%–30%), sehingga pemilik warung nggak perlu menaikkan harga tinggi-tinggi di aplikasi.',
  },
  {
    q: 'Bagaimana jadwal pencairan saldo untuk PuroMitra dan PuroDriver?',
    a: 'Begitu pesanan selesai, penghasilan langsung masuk real-time ke Saldo Tertahan. Mengikuti jadwal kliring bank/Midtrans, saldo otomatis berpindah ke Saldo Siap Tarik pada H+1 s/d H+2 hari kerja (Senin–Jumat) dan bisa langsung di-withdraw ke rekening bank atau e-wallet.',
  },
  {
    q: 'Apakah bisa bayar Tunai (COD) dan QRIS?',
    a: 'Bisa keduanya! Kami merekomendasikan QRIS (cepat & praktis via Midtrans), E-Wallet, atau Virtual Account. Tersedia juga pembayaran Tunai/COD hingga Rp50.000 bagi pengguna yang sudah menyelesaikan verifikasi WhatsApp gratis.',
  },
  {
    q: 'Bagaimana kalau ada kendala pesanan, makanan tumpah, atau salah kirim?',
    a: 'Langsung klik "Laporkan Masalah" di halaman detail pesanan untuk terhubung ke Live Chat Customer Service (CS) Puro atau hubungi WhatsApp CS Resmi kami setiap hari pukul 08.00–21.00 WIB.',
  },
];

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div style={{ minWidth: 0 }}>
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q} className="faq-item">
            <button
              type="button"
              className="faq-trigger"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
            >
              <span>{item.q}</span>
              <span
                style={{
                  width: 30,
                  height: 30,
                  flexShrink: 0,
                  borderRadius: 8,
                  border: '1.5px solid var(--puro-ink)',
                  background: isOpen ? 'var(--puro-ink)' : 'var(--puro-accent)',
                  color: isOpen ? '#fff' : 'var(--puro-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isOpen ? <Minus size={16} /> : <Plus size={16} />}
              </span>
            </button>
            {isOpen && (
              <p style={{ margin: '10px 0 0', color: 'var(--puro-muted)', fontSize: 15 }}>
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
