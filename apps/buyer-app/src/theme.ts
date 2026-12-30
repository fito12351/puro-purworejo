import { Platform } from 'react-native';

/**
 * Design Tokens Resmi Puro (Pembeli) — disinkronkan 100% dari Stitch DESIGN.md
 * Palet: Hijau Purworejo (#168A52) · Ungu Manggis (#6D3BB3) · Kuning Emas (#F5B82E)
 */
export const theme = {
  colors: {
    primary: '#168A52',
    primaryDark: '#0F663C',
    primaryDeep: '#0F6D40',
    primaryHero: '#123D29',
    primaryMid: '#1FA062',
    primaryLight: '#E8F6EE',
    primarySoft: '#E8F6EE',
    primaryBento: '#E9F7EF',

    secondary: '#6D3BB3',
    secondarySoft: '#F3ECFC',
    purple: '#6D3BB3',
    purpleLight: '#F3ECFC',

    accent: '#F5B82E',
    accentSoft: '#FEF7E0',
    accentAmber: '#D97706',
    gold: '#F5B82E',
    goldLight: '#FEF7E0',
    amber: '#D97706',

    bg: '#F6F8F7',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F5F3',

    ink: '#101828',
    text: '#1D2939',
    textSecondary: '#475467',
    textMuted: '#667085',

    border: '#E4E7EC',
    borderLight: '#F0F2F5',
    white: '#FFFFFF',

    success: '#168751',
    danger: '#E11D48',
    dangerLight: '#FFE4E6',
    info: '#2563EB',
    infoLight: '#EFF6FF',
    whatsapp: '#25D366',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    section: 20,
    page: 16,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    hero: 28,
    full: 9999,
  },
  shadow: {
    sm: Platform.select({
      ios: {
        shadowColor: '#101828',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: { elevation: 2 },
      default: {},
    }),
    md: Platform.select({
      ios: {
        shadowColor: '#101828',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
      default: {},
    }),
    lg: Platform.select({
      ios: {
        shadowColor: '#0F663C',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
      default: {},
    }),
  },
} as const;

export function formatRp(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
}
