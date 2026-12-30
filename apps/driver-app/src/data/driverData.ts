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
}

export const WEEKLY_DRIVER_INCOME = [
  { day: 'Sen', short: '82rb', rp: 82000, trips: 7, note: '7 order selesai · Purworejo Kota' },
  { day: 'Sel', short: '114rb', rp: 114000, trips: 11, note: '11 order selesai · 8 Food, 3 Kirim' },
  { day: 'Rab', short: '96rb', rp: 96000, trips: 9, note: '9 order selesai · 100% tepat waktu' },
  { day: 'Kam', short: '124rb', rp: 124000, trips: 11, note: '11 order selesai · Koridor Kutoarjo' },
  { day: 'Jum', short: '146rb', rp: 146000, trips: 13, note: '13 order selesai · Rekor minggu ini' },
  { day: 'Sab', short: '102rb', rp: 102000, trips: 10, note: '10 order selesai · 7 PuroFood, 3 PuroKirim' },
  { day: 'Min', short: '98rb', rp: 98400, trips: 9, note: '9 order selesai · 100% tanpa kendala' },
];

export const INITIAL_DRIVER_LEDGER: DriverLedgerEntry[] = [
  {
    id: 'dl1',
    title: '90% Ongkir · PURO-0041',
    subtitle: 'Order PuroFood · Non-Tunai (Siap Tarik)',
    amountRp: 7200,
    bucket: 'AVAILABLE',
  },
  {
    id: 'dl2',
    title: '90% Ongkir · PURO-0048',
    subtitle: 'Order PuroFood · Pending kliring H+1–H+2',
    amountRp: 10800,
    bucket: 'PENDING',
  },
  {
    id: 'dl3',
    title: 'Potongan COD · PURO-0046',
    subtitle: '10% komisi ongkir + biaya layanan dari Deposit COD',
    amountRp: -2800,
    bucket: 'DEPOSIT',
  },
];

export const INITIAL_TRIPS: TripRecord[] = [
  {
    id: 'tr1',
    service: 'PuroFood',
    timeLabel: 'Hari ini, 14:15',
    route: 'Warung Bu Siti → Jl. Tentara Pelajar',
    meta: '3.4 km · Selesai tepat waktu',
    netEarningRp: 7200,
  },
  {
    id: 'tr2',
    service: 'PuroKirim',
    timeLabel: 'Hari ini, 11:40',
    route: 'Alun-Alun Purworejo → Stasiun Kutoarjo',
    meta: '6.1 km · Paket dokumen aman',
    netEarningRp: 12600,
  },
  {
    id: 'tr3',
    service: 'PuroMart',
    timeLabel: 'Hari ini, 09:10',
    route: 'Pasar Baledono → Perum Kembang Arum',
    meta: '4.8 km · Belanja harian',
    netEarningRp: 10800,
  },
  {
    id: 'tr4',
    service: 'PuroFood',
    timeLabel: 'Kemarin, 18:20',
    route: 'Dawet Ireng Baledono → RSUD Tjokronegoro',
    meta: '4.2 km · Pembayaran QRIS',
    netEarningRp: 9000,
  },
];

export const EMERGENCY_REASONS = [
  { id: 'r1', label: 'Ban bocor / mogok di jalan', icon: 'build-outline' as const },
  { id: 'r2', label: 'Pembeli COD tidak merespons >10 menit', icon: 'person-remove-outline' as const },
  { id: 'r3', label: 'Warung tutup mendadak', icon: 'storefront-outline' as const },
  { id: 'r4', label: 'Hujan deras / akses banjir', icon: 'rainy-outline' as const },
] as const;

export const INITIAL_DRIVER_CHAT_MSGS: DriverChatMsg[] = [
  {
    id: 'dc1',
    sender: 'BUYER',
    text: 'Mas, nanti pas sampai depan pagar hijau Jl. Tentara Pelajar No. 9 kabari ya, uang pas sudah siap.',
    time: '14:22',
  },
  {
    id: 'dc2',
    sender: 'DRIVER',
    text: 'Siap Pak Bagus, pesanan dari Warung Bu Siti sudah saya ambil dan sedang dalam perjalanan ke sana.',
    time: '14:24',
    read: true,
  },
  {
    id: 'dc3',
    sender: 'DRIVER',
    text: 'Saya sudah di depan alamat pagar hijau, silakan keluar Pak Bagus.',
    time: '14:27',
    read: true,
  },
];
