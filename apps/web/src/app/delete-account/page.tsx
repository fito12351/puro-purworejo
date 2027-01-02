'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { createPuroApiClient, type UserRole } from '@puro/shared';

export default function DeleteAccountPage() {
  const api = useMemo(
    () =>
      createPuroApiClient({
        baseUrl:
          process.env.NEXT_PUBLIC_API_URL ??
          (process.env.NODE_ENV === 'production'
            ? 'https://puro-api-purworejo.vercel.app'
            : 'http://localhost:4000'),
      }),
    [],
  );

  const [submitted, setSubmitted] = useState(false);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appName, setAppName] = useState<'Puro (Pembeli)' | 'PuroMitra (UMKM)' | 'PuroDriver (Driver)'>('Puro (Pembeli)');

  const roleFromApp = (): UserRole => {
    if (appName === 'PuroMitra (UMKM)') return 'MERCHANT';
    if (appName === 'PuroDriver (Driver)') return 'DRIVER';
    return 'BUYER';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.submitPublicDeleteRequest({
        identifier: email.trim(),
        role: roleFromApp(),
        reason: `Aplikasi: ${appName} · WA: ${phone.trim()}`,
      });
      setTicketCode(res.ticketCode);
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        (err as Error).message || 'Gagal mengirim permintaan ke server. Silakan coba beberapa saat lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: 'var(--puro-surface-yellow)', minHeight: '100vh', padding: '40px 20px' }}>
      <div className="softy-card legal-card">
        <Link href="/" style={{ fontWeight: 800, color: 'var(--puro-primary)' }}>
          ← Kembali ke Beranda Puro
        </Link>
        <h1 style={{ fontSize: 34, marginTop: 16 }}>
          Permintaan Penghapusan Akun — Puro, PuroMitra &amp; PuroDriver
        </h1>
        <p>
          Anda dapat menghapus akun langsung dari aplikasi melalui menu{' '}
          <strong>Profil → Hapus Akun</strong>, atau mengajukan penghapusan lewat formulir resmi di
          bawah ini jika aplikasi sudah tidak terpasang di perangkat Anda.
        </p>

        <div
          style={{
            background: 'var(--puro-surface-green)',
            border: '2px solid var(--puro-ink)',
            borderRadius: 16,
            padding: 16,
            margin: '18px 0 24px',
            fontSize: 14,
          }}
        >
          <strong>Syarat &amp; Data yang Dihapus:</strong> Pastikan tidak ada pesanan aktif dan
          seluruh saldo (Tertahan &amp; Siap Tarik) telah ditarik hingga Rp0. Identitas pribadi
          (nama, email, nomor WA, alamat, dan dokumen KYC) akan dihapus/dianonimkan maksimal dalam 7
          hari kerja, sementara catatan akuntansi teranonimkan disimpan terbatas sesuai ketentuan
          audit &amp; perpajakan.
        </div>

        {submitted ? (
          <div
            style={{
              background: 'var(--puro-surface-green)',
              border: '2px solid var(--puro-ink)',
              borderRadius: 20,
              padding: 24,
            }}
          >
            <h2 style={{ marginTop: 0 }}>Permintaan Diterima ({ticketCode ?? 'TERCATAT'})</h2>
            <p style={{ marginBottom: 0 }}>
              Permintaan hapus akun untuk <strong>{email}</strong> ({appName}) telah dicatat resmi di
              sistem Puro. Tim CS Puro akan mengirimkan konfirmasi verifikasi kepemilikan akun maksimal
              dalam 1–2 hari kerja.
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'grid', gap: 16 }}>
            {errorMsg && (
              <div
                style={{
                  background: '#FFE4E6',
                  border: '2px solid #E11D48',
                  borderRadius: 12,
                  padding: '10px 14px',
                  color: '#9F1239',
                  fontWeight: 800,
                  fontSize: 13.5,
                }}
              >
                {errorMsg}
              </div>
            )}

            <label style={{ display: 'grid', gap: 6, fontWeight: 800 }}>
              Aplikasi yang Digunakan
              <select
                value={appName}
                onChange={(e) =>
                  setAppName(
                    e.target.value as 'Puro (Pembeli)' | 'PuroMitra (UMKM)' | 'PuroDriver (Driver)',
                  )
                }
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: '2px solid var(--puro-ink)',
                  fontFamily: 'inherit',
                  fontSize: 15,
                }}
              >
                <option value="Puro (Pembeli)">Puro (Pembeli)</option>
                <option value="PuroMitra (UMKM)">PuroMitra (UMKM)</option>
                <option value="PuroDriver (Driver)">PuroDriver (Driver)</option>
              </select>
            </label>

            <label style={{ display: 'grid', gap: 6, fontWeight: 800 }}>
              Email Akun Terdaftar
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gmail.com"
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: '2px solid var(--puro-ink)',
                  fontFamily: 'inherit',
                  fontSize: 15,
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontWeight: 800 }}>
              Nomor WhatsApp Terdaftar
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: '2px solid var(--puro-ink)',
                  fontFamily: 'inherit',
                  fontSize: 15,
                }}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="softy-btn"
              style={{
                background: 'var(--puro-danger)',
                color: '#fff',
                padding: '13px 24px',
                fontSize: 16,
                justifySelf: 'start',
                opacity: submitting ? 0.65 : 1,
              }}
            >
              {submitting ? 'Mengirim Permintaan...' : 'Ajukan Penghapusan Akun Permanen'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
