export interface DriverLedgerEntry {
  id: string;
  title: string;
  subtitle: string;
  amountRp: number;
  bucket: 'AVAILABLE' | 'PENDING' | 'DEPOSIT' | 'WITHDRAW';
}

export interface TripRecord {
  id: string;
  service: 'PuroFood' | 'PuroKirim' | 'PuroMart';
  timeLabel: string;
  route: string;
  meta: string;
  netEarningRp: number;
}

export interface DriverChatMsg {
  id: string;
  sender: 'DRIVER' | 'BUYER';
  text: string;
  time: string;
  read?: boolean;
  isProofPhoto?: boolean;
  imageUrl?: string;
}

export const WEEKLY_DRIVER_INCOME = [
  { day: 'Sen', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Sel', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Rab', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Kam', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Jum', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Sab', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
  { day: 'Min', short: '0', rp: 0, trips: 0, note: 'Belum ada order selesai' },
];

export const INITIAL_DRIVER_LEDGER: DriverLedgerEntry[] = [];

export const INITIAL_TRIPS: TripRecord[] = [];

export const EMERGENCY_REASONS = [
  { id: 'r1', label: 'Ban bocor / mogok di jalan', icon: 'build-outline' as const },
  { id: 'r2', label: 'Pembeli COD tidak merespons >10 menit', icon: 'person-remove-outline' as const },
  { id: 'r3', label: 'Warung tutup mendadak', icon: 'storefront-outline' as const },
  { id: 'r4', label: 'Hujan deras / akses banjir', icon: 'rainy-outline' as const },
] as const;

export const INITIAL_DRIVER_CHAT_MSGS: DriverChatMsg[] = [];
