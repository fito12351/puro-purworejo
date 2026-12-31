import type { Metadata } from 'next';
import { Baloo_2, Nunito } from 'next/font/google';
import { SoftyMotionProvider } from '@/components/SoftyMotion';
import './globals.css';

const baloo = Baloo_2({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-body',
});

export const metadata: Metadata = {
  title: 'Puro — Kuliner, Belanja UMKM & Kirim Paket Lokal Purworejo',
  description:
    'Aplikasi lokal khusus Kabupaten Purworejo: PuroFood, PuroMart (Antar Driver & Ambil Sendiri), dan PuroKirim. Komisi UMKM cuma 5%, Driver terima 90% ongkir.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${baloo.variable} ${nunito.variable}`}>
      <body>
        <SoftyMotionProvider>{children}</SoftyMotionProvider>
      </body>
    </html>
  );
}
