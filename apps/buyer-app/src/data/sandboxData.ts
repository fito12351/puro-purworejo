import type { ServiceType } from '@puro/shared';

export interface MenuItem {
  id: string;
  merchantId: string;
  name: string;
  description: string;
  priceRp: number;
  originalPriceRp?: number;
  unitLabel: string;
  etaMins: number;
  imageUrl: string;
  tintBg: string;
  category: string;
  popular?: boolean;
  halal: boolean;
}

export interface MerchantStore {
  id: string;
  name: string;
  tagline: string;
  service: ServiceType;
  category: 'Kuliner' | 'Minuman' | 'Oleh-Oleh' | 'Sembako' | 'Bakery';
  address: string;
  district: string;
  lat?: number;
  lng?: number;
  distanceKm: number;
  etaMins: number;
  etaRange: string;
  deliveryFeePreviewRp: number;
  rating: number;
  reviewCount: number;
  ratingBreakdown: { star5: number; star4: number; star3: number };
  selfPickup: boolean;
  openHours: string;
  coverUrl: string;
  avatarUrl: string;
  tintBg: string;
  promoLabel?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  icon: 'home' | 'park' | 'work' | 'pin';
  recipient: string;
  phone: string;
  address: string;
  district: string;
  detail: string;
  distanceKm: number;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface PromoSlide {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  code: string;
  gradient: readonly [string, string];
  imageUrl: string;
  action: 'VOUCHER' | 'SELF_PICKUP' | 'PURO_KIRIM';
}

export interface PromoVoucher {
  code: string;
  title: string;
  subtitle: string;
  category: 'Ongkir' | 'Makanan' | 'PuroKirim';
  badgeText: string;
  discountRp: number;
  minOrderRp: number;
  icon: 'restaurant' | 'bicycle' | 'storefront' | 'cube';
}

export interface ChatMessage {
  id: string;
  sender: 'USER' | 'AGENT';
  text: string;
  time: string;
  read?: boolean;
  imageUrl?: string;
  imageCaption?: string;
  refundCard?: {
    title: string;
    subtitle: string;
  };
}

export interface OrderHistoryEntry {
  id: string;
  code: string;
  dateLabel: string;
  merchantId: string;
  merchantName: string;
  driverName: string;
  itemsSummary: string;
  totalRp: number;
  status: 'ACTIVE' | 'COMPLETED';
  rated?: boolean;
  imageUrl: string;
}

export interface BuyerNotification {
  id: string;
  group: 'BARU' | 'HARI_INI' | 'KEMARIN';
  category: 'Pesanan' | 'Promo' | 'Info Akun';
  title: string;
  body: string;
  time: string;
  unread: boolean;
  icon: 'check' | 'driver' | 'promo' | 'parcel' | 'shield';
  ctaLabel?: string;
  targetRoute?: 'TRACKING' | 'VOUCHER' | 'ORDERS';
}

export const PROMO_SLIDES: PromoSlide[] = [
  {
    id: 'slide-1',
    title: 'Promo Hemat Ongkir Wave 1!',
    subtitle: 'Diskon ongkir Rp5.000 khusus koridor Purworejo Kota, Kutoarjo, Bayan & Banyuurip.',
    ctaLabel: 'Pakai Voucher',
    code: 'ONGKIR5K',
    gradient: ['#146340', '#1F8A5B'],
    imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80',
    action: 'VOUCHER',
  },
  {
    id: 'slide-2',
    title: 'Ambil Sendiri Rp0 Ongkir!',
    subtitle: 'Pesan duluan pakai mode Self-Pickup, bebas ongkir & tanpa antre di lokasi UMKM.',
    ctaLabel: 'Cari Toko',
    code: 'AMBILSENDIRI',
    gradient: ['#522A8A', '#6D3BB3'],
    imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=80',
    action: 'SELF_PICKUP',
  },
  {
    id: 'slide-3',
    title: 'PuroKirim Kurir Instan!',
    subtitle: 'Kirim paket, makanan & dokumen cepat se-Purworejo maks 12 km. Diskon Rp3rb.',
    ctaLabel: 'Kirim Sekarang',
    code: 'KIRIMCEPAT',
    gradient: ['#146340', '#1F8A5B'],
    imageUrl: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=400&q=80',
    action: 'PURO_KIRIM',
  },
];

export const DEFAULT_MERCHANT_COVER_URL =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80';
export const DEFAULT_MERCHANT_AVATAR_URL =
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=240&q=80';
export const DEFAULT_MENU_IMAGE_URL =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80';

export const SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-default-pwr',
    label: 'Purworejo Kota',
    icon: 'pin',
    recipient: 'Penerima',
    phone: '',
    address: 'Alun-Alun Purworejo, Kec. Purworejo, Kab. Purworejo',
    district: 'Kec. Purworejo',
    detail: 'Ketuk Ubah untuk atur alamat & pin GPS rumah kamu',
    distanceKm: 1.0,
    lat: -7.7139,
    lng: 110.0085,
    isDefault: true,
  },
];

export const PROMO_VOUCHERS: PromoVoucher[] = [
  {
    code: 'PUROHEMAT',
    title: 'Diskon Rp4.000 Pesanan Lokal',
    subtitle: 'Min. belanja Rp20.000 untuk kuliner & UMKM Purworejo. Berlaku hingga 31 Des 2026.',
    category: 'Makanan',
    badgeText: 'Bisa dipakai sekarang',
    discountRp: 4000,
    minOrderRp: 20000,
    icon: 'restaurant',
  },
  {
    code: 'PUROHEMAT20',
    title: 'Diskon 20% s.d. Rp10.000',
    subtitle: 'Min. belanja Rp25.000 untuk kuliner UMKM Purworejo. Berlaku hingga 31 Des 2026.',
    category: 'Makanan',
    badgeText: 'Bisa dipakai sekarang',
    discountRp: 6000,
    minOrderRp: 25000,
    icon: 'restaurant',
  },
  {
    code: 'ONGKIR5K',
    title: 'Potongan Ongkir Rp5.000',
    subtitle: 'Berlaku untuk pengantaran area Purworejo Kota & Kutoarjo. Min. transaksi Rp20.000.',
    category: 'Ongkir',
    badgeText: 'Sisa kuota: 2x',
    discountRp: 5000,
    minOrderRp: 20000,
    icon: 'bicycle',
  },
  {
    code: 'PICKUP0',
    title: 'Bonus Self-Pickup Rp3.000',
    subtitle: 'Khusus metode Ambil Sendiri di UMKM Purworejo dengan total belanja min. Rp25.000.',
    category: 'Makanan',
    badgeText: 'Rp0 Ongkir + Bonus',
    discountRp: 3000,
    minOrderRp: 25000,
    icon: 'storefront',
  },
  {
    code: 'KIRIMCEPAT',
    title: 'Diskon PuroKirim Rp3.000',
    subtitle: 'Kirim paket atau titip jajan instan se-Purworejo maks 12 km.',
    category: 'PuroKirim',
    badgeText: 'Khusus Kurir Instan',
    discountRp: 3000,
    minOrderRp: 10000,
    icon: 'cube',
  },
];

export const MERCHANTS: MerchantStore[] = [];

export const MENU_ITEMS: MenuItem[] = [];

export const INITIAL_ORDER_HISTORY: OrderHistoryEntry[] = [];

export const INITIAL_DRIVER_CHAT: ChatMessage[] = [];

export const INITIAL_CS_MESSAGES: ChatMessage[] = [];

export const INITIAL_NOTIFICATIONS: BuyerNotification[] = [
  {
    id: 'n-promo-wave1',
    group: 'BARU',
    category: 'Promo',
    title: 'Promo Hemat Ongkir Wave 1 Purworejo',
    body: 'Gunakan kode ONGKIR5K atau PUROHEMAT saat checkout di UMKM lokal Purworejo.',
    time: 'Promo Aktif',
    unread: true,
    icon: 'promo',
    ctaLabel: 'Lihat Voucher',
    targetRoute: 'VOUCHER',
  },
];
