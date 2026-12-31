'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { SOFTY_BOUNCE, SOFTY_SPRING } from './SoftyMotion';

export function SiteNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="softy-nav">
      <div className="container softy-nav-inner">
        <Link href="/" className="nav-brand" onClick={() => setMenuOpen(false)}>
          <motion.img
            src="/brand/icon-puro.png"
            alt="Logo Puro"
            width={38}
            height={38}
            whileHover={{ rotate: -8, scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={SOFTY_BOUNCE}
          />
          <div>
            <span className="nav-brand-name">puro</span>
            <span className="nav-brand-sub">KHUSUS PURWOREJO</span>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Navigasi utama">
          <a href="#layanan">Layanan</a>
          <a href="#simulasi">Simulasi Tarif</a>
          <a href="#cara-pakai">Cara Pakai</a>
          <a href="#kemitraan">Gabung Mitra</a>
          <a href="#faq">FAQ</a>
          <Link href="/admin" style={{ color: 'var(--puro-secondary)' }}>
            Web Admin
          </Link>
        </nav>

        <motion.a
          href="#unduh"
          className="softy-btn softy-btn-accent nav-desktop-cta"
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ y: 2, scale: 0.97 }}
          transition={SOFTY_BOUNCE}
        >
          Download Puro
        </motion.a>

        <motion.button
          type="button"
          className="nav-mobile-toggle"
          whileTap={{ scale: 0.92 }}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </motion.button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="nav-mobile-drawer"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={SOFTY_SPRING}
          >
            <a href="#layanan" onClick={() => setMenuOpen(false)}>
              Layanan
            </a>
            <a href="#simulasi" onClick={() => setMenuOpen(false)}>
              Simulasi Tarif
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
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
