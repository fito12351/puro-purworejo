/**
 * Design Tokens Resmi Puro (Softy × Purworejo)
 * Dipakai bersama oleh apps/web, apps/buyer-app, apps/merchant-app, & apps/driver-app.
 */
export const softyPuroTokens = {
  colors: {
    ink: '#172620',
    primary: '#1F8A5B',       // Hijau Purworejo (Puro Pembeli)
    primaryDeep: '#146340',
    secondary: '#6D3BB3',     // Ungu Manggis Kaligesing (PuroMitra)
    accent: '#F6C945',        // Kuning Emas Purworejo (CTA & PuroDriver)
    bgPage: '#FFFFFF',
    surfaceGreen: '#EAF7F0',
    surfacePurple: '#F3ECFC',
    surfaceYellow: '#FEF6D8',
    textMuted: '#4B6359',
    textOnDark: '#DCF2E7',
    divider: '#D0E4DA',
    success: '#249F5D',
    danger: '#E5484D',
    whatsapp: '#25D366',
  },
  typography: {
    displayFont: 'Baloo 2',
    bodyFont: 'Nunito',
  },
  borders: {
    width: 2,
    radiusPill: 999,
    radiusInput: 16,
    radiusCard: 24,
    radiusPanel: 28,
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

export type SoftyPuroTokens = typeof softyPuroTokens;
