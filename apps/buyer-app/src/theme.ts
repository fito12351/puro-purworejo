import { Platform } from 'react-native';

export const theme = {
  colors: {
    primary: '#168A52',
    primaryDark: '#0F663C',
    primaryLight: '#E8F6EE',
    primaryMid: '#24A867',
    purple: '#6D3BB3',
    purpleLight: '#F3ECFC',
    gold: '#F5B82E',
    goldLight: '#FEF7E0',
    amber: '#D97706',
    danger: '#E11D48',
    dangerLight: '#FFE4E6',
    info: '#2563EB',
    infoLight: '#EFF6FF',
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
    whatsapp: '#25D366',
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    full: 999,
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
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.09,
        shadowRadius: 14,
      },
      android: { elevation: 5 },
      default: {},
    }),
    lg: Platform.select({
      ios: {
        shadowColor: '#0F663C',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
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
