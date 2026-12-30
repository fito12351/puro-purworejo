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
}

export const INITIAL_MERCHANT_ORDERS: MerchantOrder[] = [
  {
    id: 'o1',
    code: 'PURO-0049',
    customer: 'Rina Wijaya',
    customerInitials: 'RW',
    itemsSummary: '2× Nasi Goreng Kampung, 2× Dawet Ireng',
    note: 'Pedas sedang, kerupuk dipisah',
    fulfillment: 'DELIVERY',
    payment: 'QRIS',
    grossRp: 56000,
    commissionRp: 2800,
    netRp: 53200,
    status: 'WAITING_MERCHANT',
    time: 'Baru saja',
    driverName: 'Mencari driver terdekat...',
  },
  {
    id: 'o2',
    code: 'PURO-0048',
    customer: 'Fito Pratama',
    customerInitials: 'FP',
    itemsSummary: '1× Paket Hemat Nasgor + Dawet',
    note: 'Catatan: es batu sedikit, sambal pisah',
    fulfillment: 'SELF_PICKUP',
    payment: 'QRIS',
    grossRp: 26000,
    commissionRp: 1300,
    netRp: 24700,
    status: 'READY_FOR_PICKUP',
    pickupPin: '4829',
    time: '12 mnt lalu',
  },
  {
    id: 'o3',
    code: 'PURO-0046',
    customer: 'Bagus Santoso',
    customerInitials: 'BS',
    itemsSummary: '3× Dawet Ireng Purworejo Asli',
    fulfillment: 'DELIVERY',
    payment: 'COD',
    grossRp: 30000,
    commissionRp: 1500,
    netRp: 28500,
    status: 'MERCHANT_PREPARING',
    time: '18 mnt lalu',
    driverName: 'Budi Santoso (AA 4512 CL)',
  },
  {
    id: 'o4',
    code: 'PURO-0041',
    customer: 'Dewi Lestari',
    customerInitials: 'DL',
    itemsSummary: '2× Nasi Goreng Kampung Telur',
    fulfillment: 'DELIVERY',
    payment: 'QRIS',
    grossRp: 36000,
    commissionRp: 1800,
    netRp: 34200,
    status: 'COMPLETED',
    time: '08:40',
    driverName: 'Slamet Riyadi',
  },
];

export const INITIAL_CATALOG: CatalogProduct[] = [
  {
    id: 'c1',
    name: 'Nasi Goreng Kampung Telur',
    category: 'Makanan Berat',
    description: 'Nasi goreng bumbu ulek tradisional dengan telur mata sapi & acar segar.',
    priceRp: 18000,
    soldToday: 23,
    available: true,
    selfPickupEnabled: true,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c2',
    name: 'Dawet Ireng Purworejo Asli',
    category: 'Minuman Khas',
    description: 'Cendol abu merang asli Purworejo, santan gurih & gula jawa cair.',
    priceRp: 10000,
    soldToday: 31,
    available: true,
    selfPickupEnabled: true,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c3',
    name: 'Bakmi Jawa Godhog',
    category: 'Makanan Berat',
    description: 'Bakmi kuah kaldu ayam kampung hangat dimasak di atas anglo.',
    priceRp: 19000,
    soldToday: 9,
    available: false,
    selfPickupEnabled: true,
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'c4',
    name: 'Paket Hemat Nasgor + Dawet',
    category: 'Bundling',
    description: 'Kombo favorit 1 porsi Nasi Goreng Kampung + 1 gelas Dawet Ireng.',
    priceRp: 26000,
    soldToday: 14,
    available: true,
    selfPickupEnabled: true,
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=300&q=80',
  },
];

export const INITIAL_LEDGER: MerchantLedgerRow[] = [
  {
    id: 'l1',
    title: 'Order PURO-0041',
    subtitle: 'Kotor Rp36.000 − 5% komisi',
    amountRp: 34200,
    bucket: 'AVAILABLE',
    badge: 'Siap Tarik',
  },
  {
    id: 'l2',
    title: 'Order PURO-0048',
    subtitle: 'Kotor Rp26.000 − 5% komisi',
    amountRp: 24700,
    bucket: 'PENDING',
    badge: 'Pending · Est. Besok',
  },
  {
    id: 'l3',
    title: 'Penarikan ke BRI •••• 53-4',
    subtitle: 'Transfer selesai (BI-FAST)',
    amountRp: -420000,
    bucket: 'WITHDRAW',
    badge: 'Berhasil',
  },
];

export const WEEKLY_REVENUE = [
  { day: 'Sen', rp: 340000 },
  { day: 'Sel', rp: 410000 },
  { day: 'Rab', rp: 385000 },
  { day: 'Kam', rp: 445000 },
  { day: 'Jum', rp: 520000 },
  { day: 'Sab', rp: 590000 },
  { day: 'Min', rp: 430000 },
];

export const TOP_MENUS = [
  { rank: 1, name: 'Nasi Goreng Kampung Telur', sold: '64 porsi terjual', revRp: 1152000 },
  { rank: 2, name: 'Dawet Ireng Purworejo Asli', sold: '58 gelas terjual', revRp: 580000 },
  { rank: 3, name: 'Paket Hemat Nasgor + Dawet', sold: '39 paket terjual', revRp: 1014000 },
];

export const INITIAL_NOTIFICATIONS: MerchantNotification[] = [
  {
    id: 'mn1',
    group: 'HARI_INI',
    category: 'Pesanan',
    title: 'Pesanan Baru #PURO-0049',
    body: '2× Nasi Goreng Kampung, 2× Dawet Ireng (Rp56.000) menunggu konfirmasi dapur Warung Bu Siti.',
    time: 'Baru saja',
    unread: true,
    icon: 'order',
  },
  {
    id: 'mn2',
    group: 'HARI_INI',
    category: 'Pesanan',
    title: 'Pembeli Tiba untuk Self-Pickup',
    body: 'Fito Pratama sudah di depan warung untuk pesanan #PURO-0048. Minta 4 digit PIN.',
    time: '4 menit lalu',
    unread: true,
    icon: 'pickup',
  },
  {
    id: 'mn3',
    group: 'HARI_INI',
    category: 'Keuangan',
    title: 'Dana Kliring Cair Rp315.000',
    body: 'Settlement QRIS kemarin sudah masuk ke Saldo Siap Tarik dan bisa ditarik ke BRI.',
    time: '2 jam lalu',
    unread: false,
    icon: 'wallet',
  },
  {
    id: 'mn4',
    group: 'KEMARIN',
    category: 'Pesanan',
    title: 'Siapkan Stok Akhir Pekan Purworejo',
    body: 'Order PuroFood di Purworejo Kota naik 28% tiap Jumat–Minggu. Pastikan stok menu andalan aktif.',
    time: 'Kemarin · 16.00',
    unread: false,
    icon: 'promo',
  },
];

export const INITIAL_BUYER_CHAT: MerchantChatMessage[] = [
  {
    id: 'mc1',
    sender: 'OTHER',
    text: 'Permisi Bu Siti, saya sudah sampai di depan warung ya untuk ambil pesanan #PURO-0048.',
    time: '12.14',
  },
  {
    id: 'mc2',
    sender: 'MERCHANT',
    text: 'Siap Mas Fito, paketnya sudah matang dan rapi dikemas. Boleh sebutkan 4 digit PIN-nya ya.',
    time: '12.15',
    read: true,
  },
  {
    id: 'mc3',
    sender: 'OTHER',
    text: 'Baik Bu, PIN saya 4829. Terima kasih!',
    time: '12.15',
  },
];

export const INITIAL_OPERATIONAL_HOURS: DaySchedule[] = [
  { day: 'Senin', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Selasa', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Rabu', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Kamis', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Jumat', open: true, hours: '08.00 – 21.30 WIB' },
  { day: 'Sabtu', open: true, hours: '08.00 – 22.00 WIB' },
  { day: 'Minggu', open: true, hours: '08.00 – 21.30 WIB' },
];
