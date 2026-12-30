'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function DeleteAccountPage() {
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appName, setAppName] = useState('Puro (Pembeli)');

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
            <h2 style={{ marginTop: 0 }}>Permintaan Diterima</h2>
            <p style={{ marginBottom: 0 }}>
              Permintaan hapus akun untuk <strong>{email}</strong> ({appName}) telah dicatat. Tim CS
              Puro akan mengirimkan konfirmasi verifikasi kepemilikan akun maksimal dalam 2 hari
              kerja.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            style={{ display: 'grid', gap: 16 }}
          >
            <label style={{ display: 'grid', gap: 6, fontWeight: 800 }}>
              Aplikasi yang Digunakan
              <select
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: '2px solid var(--puro-ink)',
                  fontFamily: 'inherit',
                  fontSize: 15,
                }}
              >
                <option>Puro (Pembeli)</option>
                <option>PuroMitra (UMKM)</option>
                <option>PuroDriver (Driver)</option>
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
              className="softy-btn"
              style={{
                background: 'var(--puro-danger)',
                color: '#fff',
                padding: '13px 24px',
                fontSize: 16,
                justifySelf: 'start',
              }}
            >
              Ajukan Penghapusan Akun Permanen
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
