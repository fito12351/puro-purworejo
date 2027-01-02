import type { OrderStatus } from '@puro/shared';

export interface MerchantOrder {
  id: string;
  code: string;
  customer: string;
  customerInitials: string;
  itemsSummary: string;
  note?: string;
  fulfillment: 'DELIVERY' | 'SELF_PICKUP';
  payment: 'QRIS' | 'COD';
  grossRp: number;
  commissionRp: number;
  netRp: number;
  status: OrderStatus;
  pickupPin?: string;
  time: string;
  driverName?: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  category: 'Makanan Berat' | 'Minuman Khas' | 'Bundling' | 'Camilan';
  description: string;
  priceRp: number;
  soldToday: number;
  available: boolean;
  selfPickupEnabled: boolean;
  imageUrl: string;
}

export interface MerchantLedgerRow {
  id: string;
  title: string;
  subtitle: string;
  amountRp: number;
  bucket: 'PENDING' | 'AVAILABLE' | 'WITHDRAW';
  badge: string;
}

export interface MerchantNotification {
  id: string;
  group: 'HARI_INI' | 'KEMARIN';
  category: 'Pesanan' | 'Keuangan';
  title: string;
  body: string;
  time: string;
  unread: boolean;
  icon: 'order' | 'pickup' | 'wallet' | 'promo';
}

export interface DaySchedule {
  day: string;
  open: boolean;
  hours: string;
}

export interface MerchantChatMessage {
  id: string;
  sender: 'MERCHANT' | 'OTHER';
  text: string;
  time: string;
  read?: boolean;
  imageUrl?: string;
}

export const DEFAULT_PRODUCT_IMAGE_URL =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80';

export const INITIAL_MERCHANT_ORDERS: MerchantOrder[] = [];

export const INITIAL_CATALOG: CatalogProduct[] = [];

export const INITIAL_LEDGER: MerchantLedgerRow[] = [];

export const WEEKLY_REVENUE: Array<{ day: string; rp: number }> = [
  { day: 'Sen', rp: 0 },
  { day: 'Sel', rp: 0 },
  { day: 'Rab', rp: 0 },
  { day: 'Kam', rp: 0 },
  { day: 'Jum', rp: 0 },
  { day: 'Sab', rp: 0 },
  { day: 'Min', rp: 0 },
];

export const TOP_MENUS: Array<{ rank: number; name: string; sold: string; revRp: number }> = [];

export const INITIAL_NOTIFICATIONS: MerchantNotification[] = [
  {
    id: 'mn-promo-1',
    group: 'HARI_INI',
    category: 'Pesanan',
    title: 'Promo Wave 1 Purworejo · Komisi UMKM 5%',
    body: 'Aktifkan katalog menu dan buka toko Anda agar langsung tampil ke pembeli Puro di koridor Purworejo Kota, Kutoarjo, Bayan & Banyuurip.',
    time: 'Info Promo',
    unread: true,
    icon: 'promo',
  },
];

export const INITIAL_BUYER_CHAT: MerchantChatMessage[] = [];

export const INITIAL_OPERATIONAL_HOURS: DaySchedule[] = [
  { day: 'Senin', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Selasa', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Rabu', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Kamis', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Jumat', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Sabtu', open: true, hours: '08.00 – 22.00 WIB' },
  { day: 'Minggu', open: true, hours: '08.00 – 21.30 WIB' },
];
