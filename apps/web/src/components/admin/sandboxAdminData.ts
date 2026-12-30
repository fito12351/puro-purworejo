export type DriverMapStatus = 'ONLINE' | 'ON_DELIVERY' | 'ISSUE';

export interface LiveDriverPin {
  id: string;
  name: string;
  plate: string;
  phone: string;
  area: string;
  lat: number;
  lng: number;
  /** SVG map coordinates (0..720, 0..400) */
  x: number;
  y: number;
  status: DriverMapStatus;
  batteryPct: number;
  signal: 'Kuat' | 'Sedang' | 'Lemah';
  speedKmh: number;
  activeOrderCode?: string;
  routeTarget?: { x: number; y: number; label: string };
  issueType?: string;
  issueDetail?: string;
  stuckMinutes?: number;
  depositRp: number;
  rating: number;
}

export interface LiveOrderRow {
  id: string;
  code: string;
  service: 'PuroFood' | 'PuroMart' | 'PuroKirim';
  fulfillment: 'Delivery' | 'Self-Pickup';
  customer: string;
  merchant: string;
  driver: string;
  payment: 'QRIS' | 'COD' | 'VA';
  totalRp: number;
  status:
    | 'ON_DELIVERY'
    | 'PREPARING'
    | 'NEEDS_ADMIN_DISPATCH'
    | 'ISSUE_DELAY'
    | 'COMPLETED';
  time: string;
  area: string;
}

export interface RevenuePoint {
  label: string;
  gmvK: number; // dalam ribuan Rp
  orders: number;
  netK: number; // pendapatan bersih Puro dalam ribuan Rp
}

export interface LedgerRow {
  id: string;
  time: string;
  account: string;
  role: 'UMKM' | 'Driver' | 'Platform';
  type: 'CREDIT_PENDING' | 'SETTLEMENT_RELEASE' | 'WITHDRAW_PAID' | 'COD_DEPOSIT_DEDUCT';
  amountRp: number;
  ref: string;
}

export interface PromoCodeRow {
  code: string;
  title: string;
  discountRp: number;
  minOrderRp: number;
  usedCount: number;
  quota: number;
  active: boolean;
}

export const REVENUE_7D: RevenuePoint[] = [
  { label: 'Sen', gmvK: 1840, orders: 48, netK: 204 },
  { label: 'Sel', gmvK: 2120, orders: 56, netK: 236 },
  { label: 'Rab', gmvK: 1960, orders: 51, netK: 218 },
  { label: 'Kam', gmvK: 2390, orders: 62, netK: 266 },
  { label: 'Jum', gmvK: 2890, orders: 76, netK: 321 },
  { label: 'Sab', gmvK: 3420, orders: 89, netK: 382 },
  { label: 'Min', gmvK: 2680, orders: 71, netK: 298 },
];

export const REVENUE_30D: RevenuePoint[] = [
  { label: 'Mgg 1', gmvK: 11200, orders: 294, netK: 1245 },
  { label: 'Mgg 2', gmvK: 13650, orders: 358, netK: 1512 },
  { label: 'Mgg 3', gmvK: 15480, orders: 406, netK: 1720 },
  { label: 'Mgg 4', gmvK: 17300, orders: 453, netK: 1925 },
];

export const PEAK_HOURS = [
  { hour: '08', orders: 6 },
  { hour: '10', orders: 10 },
  { hour: '12', orders: 21 },
  { hour: '14', orders: 12 },
  { hour: '16', orders: 14 },
  { hour: '18', orders: 24 },
  { hour: '20', orders: 17 },
  { hour: '21', orders: 8 },
];

export const INITIAL_DRIVERS: LiveDriverPin[] = [
  {
    id: 'DRV-04',
    name: 'Hendra Saputra',
    plate: 'AA 6102 CL',
    phone: '0812-2790-1142',
    area: 'Jl. Raya Bayan KM 4',
    lat: -7.7164,
    lng: 109.9631,
    x: 274,
    y: 212,
    status: 'ISSUE',
    batteryPct: 41,
    signal: 'Kuat',
    speedKmh: 0,
    activeOrderCode: 'PURO-0045',
    routeTarget: { x: 168, y: 246, label: 'Perum Kutoarjo Indah' },
    issueType: 'Ban Bocor di Jalan',
    issueDetail:
      'Ban belakang bocor 800m sebelum lokasi pembeli. Makanan masih hangat tersegel, butuh reassign driver terdekat.',
    stuckMinutes: 14,
    depositRp: 40000,
    rating: 4.88,
  },
  {
    id: 'DRV-07',
    name: 'Riko Pradana',
    plate: 'AA 3349 UL',
    phone: '0857-4321-8890',
    area: 'Dekat Stasiun Kutoarjo',
    lat: -7.7248,
    lng: 109.9112,
    x: 126,
    y: 256,
    status: 'ISSUE',
    batteryPct: 26,
    signal: 'Sedang',
    speedKmh: 0,
    activeOrderCode: 'PURO-0047',
    issueType: 'Pembeli COD Tidak Merespons',
    issueDetail:
      'Sudah menunggu 12 menit di titik antar & 3× telepon tidak diangkat. Nominal COD Rp38.000 (Sate Winong).',
    stuckMinutes: 12,
    depositRp: 32000,
    rating: 4.92,
  },
  {
    id: 'DRV-11',
    name: 'Agus Wibowo',
    plate: 'AA 5218 RL',
    phone: '0821-3881-4402',
    area: 'Jl. KHA Dahlan, Banyuurip',
    lat: -7.7341,
    lng: 110.0082,
    x: 492,
    y: 298,
    status: 'ISSUE',
    batteryPct: 14,
    signal: 'Lemah',
    speedKmh: 0,
    activeOrderCode: 'PURO-0043',
    issueType: 'GPS Terputus & Warung Tutup',
    issueDetail:
      'Heartbeat Redis GPS terputus 4 menit. Driver melapor warung mitra kehabisan stok gas.',
    stuckMinutes: 8,
    depositRp: 18000,
    rating: 4.79,
  },
  {
    id: 'DRV-01',
    name: 'Budi Santoso',
    plate: 'AA 4512 CL',
    phone: '0813-2800-5511',
    area: 'Jl. Ahmad Yani, Purworejo Kota',
    lat: -7.7112,
    lng: 110.0079,
    x: 516,
    y: 148,
    status: 'ON_DELIVERY',
    batteryPct: 82,
    signal: 'Kuat',
    speedKmh: 28,
    activeOrderCode: 'PURO-0048',
    routeTarget: { x: 586, y: 118, label: 'Sindurjan No. 14' },
    depositRp: 25000,
    rating: 4.95,
  },
  {
    id: 'DRV-02',
    name: 'Slamet Riyadi',
    plate: 'AA 2891 DL',
    phone: '0852-9210-1234',
    area: 'Alun-Alun Purworejo',
    lat: -7.7131,
    lng: 110.0091,
    x: 548,
    y: 194,
    status: 'ONLINE',
    batteryPct: 91,
    signal: 'Kuat',
    speedKmh: 0,
    depositRp: 50000,
    rating: 4.91,
  },
  {
    id: 'DRV-05',
    name: 'Wahyu Hidayat',
    plate: 'AA 7741 KL',
    phone: '0819-0421-9012',
    area: 'Pasar Baledono',
    lat: -7.7055,
    lng: 110.0154,
    x: 612,
    y: 162,
    status: 'ON_DELIVERY',
    batteryPct: 74,
    signal: 'Kuat',
    speedKmh: 24,
    activeOrderCode: 'PURO-0050',
    routeTarget: { x: 644, y: 232, label: 'Baledono Timur' },
    depositRp: 35000,
    rating: 4.9,
  },
  {
    id: 'DRV-08',
    name: 'Dimas Setiawan',
    plate: 'AA 4189 ML',
    phone: '0856-4119-2031',
    area: 'Simpang Bayan',
    lat: -7.7155,
    lng: 109.951,
    x: 326,
    y: 192,
    status: 'ONLINE',
    batteryPct: 88,
    signal: 'Kuat',
    speedKmh: 0,
    depositRp: 45000,
    rating: 4.94,
  },
  {
    id: 'DRV-09',
    name: 'Eko Prasetyo',
    plate: 'AA 9012 JL',
    phone: '0812-1540-9910',
    area: 'Alun-Alun Kutoarjo',
    lat: -7.721,
    lng: 109.918,
    x: 164,
    y: 184,
    status: 'ONLINE',
    batteryPct: 68,
    signal: 'Kuat',
    speedKmh: 0,
    depositRp: 30000,
    rating: 4.86,
  },
  {
    id: 'DRV-12',
    name: 'Fajar Ramadhan',
    plate: 'AA 3321 CL',
    phone: '0822-2110-7765',
    area: 'Jl. Pemuda Purworejo',
    lat: -7.709,
    lng: 110.001,
    x: 446,
    y: 132,
    status: 'ON_DELIVERY',
    batteryPct: 63,
    signal: 'Kuat',
    speedKmh: 31,
    activeOrderCode: 'PURO-0051',
    routeTarget: { x: 382, y: 116, label: 'Jl. Brigjen Katamso' },
    depositRp: 22000,
    rating: 4.93,
  },
  {
    id: 'DRV-14',
    name: 'Nugroho Adi',
    plate: 'AA 6640 TL',
    phone: '0858-6601-3190',
    area: 'Banyuurip Barat',
    lat: -7.731,
    lng: 109.988,
    x: 416,
    y: 268,
    status: 'ON_DELIVERY',
    batteryPct: 79,
    signal: 'Kuat',
    speedKmh: 22,
    activeOrderCode: 'PURO-0052',
    routeTarget: { x: 356, y: 294, label: 'Perum Banyuurip Asri' },
    depositRp: 28000,
    rating: 4.89,
  },
];

export const INITIAL_ORDERS_MONITOR: LiveOrderRow[] = [
  {
    id: 'ord-1',
    code: 'PURO-0045',
    service: 'PuroFood',
    fulfillment: 'Delivery',
    customer: 'Rina Wijaya',
    merchant: 'Warung Bu Siti',
    driver: 'Hendra Saputra (Ban Bocor)',
    payment: 'QRIS',
    totalRp: 44000,
    status: 'ISSUE_DELAY',
    time: '09:02',
    area: 'Bayan',
  },
  {
    id: 'ord-2',
    code: 'PURO-0047',
    service: 'PuroFood',
    fulfillment: 'Delivery',
    customer: 'Andi Kurniawan',
    merchant: 'Sate Winong Pak Slamet',
    driver: 'Riko Pradana (COD No Resp)',
    payment: 'COD',
    totalRp: 38000,
    status: 'ISSUE_DELAY',
    time: '09:08',
    area: 'Kutoarjo',
  },
  {
    id: 'ord-3',
    code: 'PURO-0048',
    service: 'PuroFood',
    fulfillment: 'Delivery',
    customer: 'Fito Pratama',
    merchant: 'Warung Bu Siti',
    driver: 'Budi Santoso',
    payment: 'QRIS',
    totalRp: 34000,
    status: 'ON_DELIVERY',
    time: '09:15',
    area: 'Purworejo Kota',
  },
  {
    id: 'ord-4',
    code: 'PURO-0050',
    service: 'PuroMart',
    fulfillment: 'Delivery',
    customer: 'Sri Handayani',
    merchant: 'Pasar Baledono Fresh Mart',
    driver: 'Wahyu Hidayat',
    payment: 'QRIS',
    totalRp: 52000,
    status: 'ON_DELIVERY',
    time: '09:18',
    area: 'Purworejo Kota',
  },
  {
    id: 'ord-5',
    code: 'PURO-0051',
    service: 'PuroKirim',
    fulfillment: 'Delivery',
    customer: 'Klinik Medika',
    merchant: 'Pickup Jl. Pemuda',
    driver: 'Fajar Ramadhan',
    payment: 'VA',
    totalRp: 14000,
    status: 'ON_DELIVERY',
    time: '09:20',
    area: 'Purworejo Kota',
  },
  {
    id: 'ord-6',
    code: 'PURO-0044',
    service: 'PuroFood',
    fulfillment: 'Self-Pickup',
    customer: 'Lutfi Hakim',
    merchant: 'Kopi Kaligesing Roastery',
    driver: 'Ambil Sendiri (PIN 7210)',
    payment: 'QRIS',
    totalRp: 33000,
    status: 'PREPARING',
    time: '09:19',
    area: 'Banyuurip',
  },
  {
    id: 'ord-7',
    code: 'PURO-0042',
    service: 'PuroMart',
    fulfillment: 'Delivery',
    customer: 'Nadia Putri',
    merchant: 'Oleh-Oleh Clorot Mbak Sari',
    driver: 'Belum ada (Fallback)',
    payment: 'QRIS',
    totalRp: 47000,
    status: 'NEEDS_ADMIN_DISPATCH',
    time: '09:14',
    area: 'Bayan',
  },
  {
    id: 'ord-8',
    code: 'PURO-0040',
    service: 'PuroFood',
    fulfillment: 'Delivery',
    customer: 'Dewi Lestari',
    merchant: 'Warung Bu Siti',
    driver: 'Slamet Riyadi',
    payment: 'QRIS',
    totalRp: 36000,
    status: 'COMPLETED',
    time: '08:40',
    area: 'Purworejo Kota',
  },
];

export const INITIAL_LEDGER: LedgerRow[] = [
  {
    id: 'TX-9012',
    time: '09:19 WIB',
    account: 'Warung Bu Siti (UMKM)',
    role: 'UMKM',
    type: 'CREDIT_PENDING',
    amountRp: 26600,
    ref: 'PURO-0048 · 95% subtotal',
  },
  {
    id: 'TX-9011',
    time: '09:19 WIB',
    account: 'Budi Santoso (Driver)',
    role: 'Driver',
    type: 'CREDIT_PENDING',
    amountRp: 7200,
    ref: 'PURO-0048 · 90% ongkir',
  },
  {
    id: 'TX-9010',
    time: '09:19 WIB',
    account: 'Kas Operasional Puro',
    role: 'Platform',
    type: 'CREDIT_PENDING',
    amountRp: 4200,
    ref: 'PURO-0048 · Fee + 5% + 10%',
  },
  {
    id: 'TX-9004',
    time: 'Kemarin 14:05',
    account: 'Batch Midtrans #SB-20261229',
    role: 'Platform',
    type: 'SETTLEMENT_RELEASE',
    amountRp: 1420000,
    ref: 'Pending → Available (18 mitra)',
  },
  {
    id: 'TX-9001',
    time: 'Kemarin 16:20',
    account: 'Sate Winong Pak Slamet',
    role: 'UMKM',
    type: 'WITHDRAW_PAID',
    amountRp: -420000,
    ref: 'BRI Ref #TR-889120',
  },
];

export const INITIAL_PROMOS: PromoCodeRow[] = [
  {
    code: 'PUROHEMAT',
    title: 'Diskon Ongkir Wave 1',
    discountRp: 4000,
    minOrderRp: 20000,
    usedCount: 142,
    quota: 300,
    active: true,
  },
  {
    code: 'UMKMPWR',
    title: 'Dukung UMKM Lokal',
    discountRp: 5000,
    minOrderRp: 35000,
    usedCount: 86,
    quota: 200,
    active: true,
  },
  {
    code: 'AMBILSENDIRI',
    title: 'Cashback Self-Pickup',
    discountRp: 2000,
    minOrderRp: 15000,
    usedCount: 54,
    quota: 250,
    active: true,
  },
];
