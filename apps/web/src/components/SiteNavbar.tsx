'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export function SiteNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="softy-nav">
      <div className="container softy-nav-inner">
        <Link href="/" className="nav-brand" onClick={() => setMenuOpen(false)}>
          <img src="/brand/icon-puro.png" alt="Logo Puro" width={38} height={38} />
          <div>
            <span className="nav-brand-name">puro</span>
            <span className="nav-brand-sub">KHUSUS PURWOREJO</span>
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

        <a href="#unduh" className="softy-btn softy-btn-accent nav-desktop-cta">
          Download Puro
        </a>

        <button
          type="button"
          className="nav-mobile-toggle"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <div className="nav-mobile-drawer">
          <a href="#layanan" onClick={() => setMenuOpen(false)}>
            Layanan
          </a>
          <a href="#cara-pakai" onClick={() => setMenuOpen(false)}>
            Cara Pakai
          </a>
          <a href="#kemitraan" onClick={() => setMenuOpen(false)}>
            Gabung Mitra
          </a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>
            FAQ
          </a>
          <Link
            href="/admin"
            onClick={() => setMenuOpen(false)}
            style={{ color: 'var(--puro-secondary)' }}
          >
            Dashboard Admin
          </Link>
          <a
            href="#unduh"
            onClick={() => setMenuOpen(false)}
            className="softy-btn softy-btn-accent"
            style={{ padding: '11px 16px', marginTop: 4 }}
          >
            Download Puro
          </a>
        </div>
      )}
    </header>
  );
}
