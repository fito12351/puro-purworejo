import { Platform } from 'react-native';

/**
 * Design Tokens Resmi PuroMitra (UMKM) — disinkronkan dari Stitch DESIGN.md
 * Identitas: Royal Manggis Purple (#6D3BB3) + Puro Emerald (#168A52) + Purworejo Gold (#F5B82E)
 */
export const merchantTheme = {
  colors: {
    purple: '#6D3BB3',
    purpleDark: '#4D2586',
    purpleSoft: '#F3ECFC',
    purpleText: '#430088',

    emerald: '#168A52',
    emeraldDark: '#0F663C',
    emeraldSoft: '#E8F6EE',

    gold: '#F5B82E',
    goldSoft: '#FEF7E0',
    amber: '#D97706',

    danger: '#E11D48',
    dangerSoft: '#FFE4E6',
    info: '#2563EB',
    infoSoft: '#EFF6FF',
    whatsapp: '#25D366',

    bg: '#F6F8F7',
    surface: '#FFFFFF',
    ink: '#101828',
    text: '#1D2939',
    textSecondary: '#475467',
    textMuted: '#667085',
    border: '#E4E7EC',
    borderLight: '#F0F2F5',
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
        shadowColor: '#4D2586',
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
