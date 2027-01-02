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
  routeTarget?: { x: number; y: number; lat?: number; lng?: number; label: string };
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
  { label: 'Sen', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Sel', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Rab', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Kam', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Jum', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Sab', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Min', gmvK: 0, orders: 0, netK: 0 },
];

export const REVENUE_30D: RevenuePoint[] = [
  { label: 'Mgg 1', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Mgg 2', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Mgg 3', gmvK: 0, orders: 0, netK: 0 },
  { label: 'Mgg 4', gmvK: 0, orders: 0, netK: 0 },
];

export const PEAK_HOURS = [
  { hour: '08', orders: 0 },
  { hour: '10', orders: 0 },
  { hour: '12', orders: 0 },
  { hour: '14', orders: 0 },
  { hour: '16', orders: 0 },
  { hour: '18', orders: 0 },
  { hour: '20', orders: 0 },
  { hour: '21', orders: 0 },
];

export const INITIAL_DRIVERS: LiveDriverPin[] = [];

export const INITIAL_ORDERS_MONITOR: LiveOrderRow[] = [];

export const INITIAL_LEDGER: LedgerRow[] = [];

export const INITIAL_PROMOS: PromoCodeRow[] = [
  {
    code: 'PUROHEMAT',
    title: 'Diskon Ongkir Wave 1',
    discountRp: 4000,
    minOrderRp: 20000,
    usedCount: 0,
    quota: 300,
    active: true,
  },
  {
    code: 'AMBILSENDIRI',
    title: 'Cashback Self-Pickup',
    discountRp: 2000,
    minOrderRp: 15000,
    usedCount: 0,
    quota: 250,
    active: true,
  },
  {
    code: 'KIRIMCEPAT',
    title: 'Diskon PuroKirim Instan',
    discountRp: 3000,
    minOrderRp: 10000,
    usedCount: 0,
    quota: 200,
    active: true,
  },
];
