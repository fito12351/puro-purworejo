# Brand Guidelines & Design Tokens (`Softy × Purworejo`) — Puro

> **Nama Brand Resmi:** **Puro** *(panggilan akrab Purworejo — singkat, lokal, mudah diingat)*  
> **Keluarga Aplikasi:**
> - **Puro** (App Pembeli — layanan **PuroFood**, **PuroMart**, **PuroKirim**)
> - **PuroMitra** (App UMKM / Penjual PuroFood & PuroMart)
> - **PuroDriver** (App Mitra Driver / Kurir)
> - **Puro Web** (Landing Page `Softy` + Dashboard Admin)
>
> **Kepatuhan Play Store:** Seluruh aset logo dan ikon bersifat original (wordmark `puro` dengan aksen buah manggis Kaligesing) — **TIDAK** menggunakan lambang perisai resmi Pemerintah Kabupaten Purworejo.

---

## 1. Daftar Aset Visual Produksi di Folder Ini

| File PNG & SVG | Kegunaan | Ukuran Target Produksi |
| :--- | :--- | :--- |
| `icon-puro.png` / `.svg` | Icon Play Store **Puro** (Pembeli) — Hijau Purworejo + manggis pada huruf `o` | `512×512 px` (adaptive safe-zone) |
| `icon-puromitra.png` / `.svg` | Icon Play Store **PuroMitra** (UMKM) — Ungu Manggis + kanopi toko + pill `MITRA` | `512×512 px` (adaptive safe-zone) |
| `icon-purodriver.png` / `.svg` | Icon Play Store **PuroDriver** (Driver) — Kuning Emas + helm kurir + pill `DRIVER` | `512×512 px` (adaptive safe-zone) |
| `feature-graphic-puro.png` / `.svg` | Banner Feature Graphic listing Google Play Store | `1024×500 px` |
| `stiker-umkm-puro.png` / `.svg` | Stiker kaca/gerobak untuk 30 UMKM pilot (area kotak QR siap tempel) | Cetak `15×15 cm` / `12×12 cm` vinyl |

---

## 2. Design Tokens (`packages/ui-softy/tokens.ts`)

```ts
export const softyPuroTokens = {
  colors: {
    ink: '#172620',           // Teks utama, border 2px solid, hard offset shadow
    primary: '#1F8A5B',       // Hijau Purworejo (Puro Pembeli, Hero, Active Pill)
    primaryDeep: '#146340',   // Deep surface, Footer, Hover state
    secondary: '#6D3BB3',     // Ungu Manggis Kaligesing (PuroMitra, Eyebrow, Focus ring)
    accent: '#F6C945',        // Kuning Emas Purworejo (CTA Utama, PuroDriver, Marquee, Highlight Card)
    bgPage: '#FFFFFF',
    surfaceGreen: '#EAF7F0',  // Soft band, inset box, filter track
    surfacePurple: '#F3ECFC', // Soft merchant header band
    surfaceYellow: '#FEF6D8', // Soft callout / highlight band
    textMuted: '#4B6359',
    textOnDark: '#DCF2E7',
    divider: '#D0E4DA',
    success: '#249F5D',
    danger: '#E5484D',
    whatsapp: '#25D366',
  },
  typography: {
    displayFont: 'Baloo 2',   // Heading, CTA button, badge, price (tabular-nums)
    bodyFont: 'Nunito',       // Body copy, form input, description
  },
  borders: {
    width: 2,                 // 2px solid #172620
    radiusPill: 999,
    radiusCard: 24,
    radiusPanel: 28,
    radiusInput: 16,
  },
  shadows: {
    buttonCss: '0 4px 0 #172620',
    buttonPressedCss: '0 1px 0 #172620',
    cardCss: '0 5px 0 #172620',
    ctaBannerCss: '0 6px 0 #172620',
    rnOffsetButton: 4,
    rnOffsetCard: 5,
  },
} as const;
```
