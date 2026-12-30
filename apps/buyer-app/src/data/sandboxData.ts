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
  action: 'MERCHANT_0' | 'MERCHANT_1' | 'PURO_KIRIM';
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
    title: 'Nasgor Bang Roni Purworejo!',
    subtitle: 'Antar cepat atau Self-Pickup bebas ongkir. Kode PUROHEMAT.',
    ctaLabel: 'Pesan Sekarang',
    code: 'PUROHEMAT',
    gradient: ['#123D29', '#168A52'],
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
    action: 'MERCHANT_0',
  },
  {
    id: 'slide-2',
    title: 'Sate Winong Pak Slamet!',
    subtitle: 'Sate ayam khas Purworejo. Hemat ongkir Rp5rb pakai kode ONGKIR5K.',
    ctaLabel: 'Lihat Menu',
    code: 'ONGKIR5K',
    gradient: ['#6D3BB3', '#123D29'],
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80',
    action: 'MERCHANT_1',
  },
  {
    id: 'slide-3',
    title: 'Dawet Ireng & Kurir Instan',
    subtitle: 'Kirim paket atau titip jajan se-Purworejo. Diskon Rp3rb kode KIRIMCEPAT.',
    ctaLabel: 'Kirim Sekarang',
    code: 'KIRIMCEPAT',
    gradient: ['#0F663C', '#1FA062'],
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=400&q=80',
    action: 'PURO_KIRIM',
  },
];

export const SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-1',
    label: 'Rumah',
    icon: 'home',
    recipient: 'Fito Pratama',
    phone: '0812-3456-7890',
    address: 'Jl. Ahmad Yani No. 14, Sindurjan',
    district: 'Purworejo Kota',
    detail: 'Rumah pagar hijau depan warung kelontong',
    distanceKm: 1.6,
    isDefault: true,
  },
  {
    id: 'addr-2',
    label: 'Alun-Alun',
    icon: 'park',
    recipient: 'Fito Pratama',
    phone: '0812-3456-7890',
    address: 'Jl. RAA Tjokronegoro, Alun-Alun',
    district: 'Purworejo Kota',
    detail: 'Dekat Pendopo Kabupaten Purworejo',
    distanceKm: 1.2,
  },
  {
    id: 'addr-3',
    label: 'Kantor Kutoarjo',
    icon: 'work',
    recipient: 'Fito Pratama',
    phone: '0812-3456-7890',
    address: 'Jl. P. Diponegoro No. 88, Kutoarjo',
    district: 'Kutoarjo',
    detail: 'Sebelah timur Stasiun Kutoarjo',
    distanceKm: 4.8,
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
    subtitle: 'Khusus metode Ambil Sendiri di Warung Bu Siti dengan total belanja min. Rp25.000.',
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

export const MERCHANTS: MerchantStore[] = [
  {
    id: 'm-1',
    name: 'Warung Bu Siti',
    tagline: 'Dawet Ireng Jembut Kecabut & Nasi Goreng Kampung',
    service: 'PURO_FOOD',
    category: 'Kuliner',
    address: 'Jl. Brigjen Katamso No. 21, Alun-Alun',
    district: 'Purworejo Kota',
    distanceKm: 1.4,
    etaMins: 14,
    etaRange: '14–18 mnt',
    deliveryFeePreviewRp: 4000,
    rating: 4.9,
    reviewCount: 248,
    ratingBreakdown: { star5: 204, star4: 34, star3: 10 },
    selfPickup: true,
    openHours: '08.00 – 21.30',
    coverUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=240&q=80',
    tintBg: '#E8F6EE',
    promoLabel: 'Harga Warung Asli',
  },
  {
    id: 'm-2',
    name: 'Sate Winong Pak Slamet',
    tagline: 'Sate Ayam Khas Winong & Tongseng Kuah Rempah',
    service: 'PURO_FOOD',
    category: 'Kuliner',
    address: 'Jl. Tentara Pelajar No. 9, Winong',
    district: 'Purworejo Kota',
    distanceKm: 1.9,
    etaMins: 18,
    etaRange: '18–22 mnt',
    deliveryFeePreviewRp: 6000,
    rating: 4.8,
    reviewCount: 192,
    ratingBreakdown: { star5: 156, star4: 28, star3: 8 },
    selfPickup: true,
    openHours: '10.00 – 22.00',
    coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=240&q=80',
    tintBg: '#FEF7E0',
    promoLabel: 'Diskon 20%',
  },
  {
    id: 'm-3',
    name: 'Toko Sembako Berkah Sindurjan',
    tagline: 'Beras Lokal Purworejo, Telur, Minyak & Kebutuhan Dapur',
    service: 'PURO_MART',
    category: 'Sembako',
    address: 'Jl. Ahmad Yani No. 55, Sindurjan',
    district: 'Purworejo Kota',
    distanceKm: 1.1,
    etaMins: 15,
    etaRange: '15–20 mnt',
    deliveryFeePreviewRp: 4000,
    rating: 4.9,
    reviewCount: 134,
    ratingBreakdown: { star5: 118, star4: 12, star3: 4 },
    selfPickup: true,
    openHours: '06.30 – 20.00',
    coverUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=240&q=80',
    tintBg: '#F3ECFC',
    promoLabel: 'Komisi 5% · UMKM Lokal',
  },
  {
    id: 'm-4',
    name: 'Oleh-Oleh Clorot & Geblek Mbak Yuni',
    tagline: 'Clorot Gula Jawa, Geblek Hangat & Lanting Khas Purworejo',
    service: 'PURO_MART',
    category: 'Oleh-Oleh',
    address: 'Jl. Raya Bayan No. 18, Bayan',
    district: 'Bayan',
    distanceKm: 2.8,
    etaMins: 22,
    etaRange: '20–25 mnt',
    deliveryFeePreviewRp: 7500,
    rating: 4.8,
    reviewCount: 118,
    ratingBreakdown: { star5: 97, star4: 16, star3: 5 },
    selfPickup: true,
    openHours: '07.00 – 19.30',
    coverUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=240&q=80',
    tintBg: '#FEF7E0',
    promoLabel: 'Asli Bayan',
  },
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'item-1',
    merchantId: 'm-1',
    name: 'Nasi Goreng Kampung Telur',
    description: 'Nasi goreng bumbu ulek tradisional dengan telur mata sapi dan acar segar.',
    priceRp: 18000,
    unitLabel: '1 porsi',
    etaMins: 12,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
    tintBg: '#E8F6EE',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-2',
    merchantId: 'm-1',
    name: 'Dawet Ireng Purworejo Asli',
    description: 'Cendol abu merang asli Purworejo dengan santan gurih dan gula jawa cair.',
    priceRp: 10000,
    unitLabel: '1 gelas',
    etaMins: 6,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=400&q=80',
    tintBg: '#FEF7E0',
    category: 'Minuman',
    popular: true,
    halal: true,
  },
  {
    id: 'item-3',
    merchantId: 'm-1',
    name: 'Paket Hemat Nasgor + Dawet',
    description: 'Kombo favorit 1 porsi Nasi Goreng Kampung Telur dan 1 gelas Dawet Ireng.',
    priceRp: 25000,
    originalPriceRp: 28000,
    unitLabel: '1 paket',
    etaMins: 14,
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80',
    tintBg: '#E8F6EE',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-4',
    merchantId: 'm-2',
    name: 'Sate Ayam Winong + Lontong',
    description: '10 tusuk sate ayam bumbu kacang kental dengan lontong hangat.',
    priceRp: 22000,
    unitLabel: '10 tusuk',
    etaMins: 16,
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80',
    tintBg: '#FEF7E0',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-5',
    merchantId: 'm-2',
    name: 'Tongseng Kambing Muda',
    description: 'Kuah rempah gurih segar, potongan daging empuk, kol & tomat.',
    priceRp: 28000,
    unitLabel: '1 mangkok',
    etaMins: 18,
    imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=400&q=80',
    tintBg: '#FEF7E0',
    category: 'Kuliner',
    halal: true,
  },
  {
    id: 'item-6',
    merchantId: 'm-3',
    name: 'Beras Sindurjan Pulen 5 kg',
    description: 'Beras panen petani lokal Purworejo, bersih & pulen tanpa pemutih.',
    priceRp: 68000,
    unitLabel: '5 kg',
    etaMins: 15,
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    tintBg: '#F3ECFC',
    category: 'Sembako',
    popular: true,
    halal: true,
  },
  {
    id: 'item-7',
    merchantId: 'm-4',
    name: 'Clorot Gula Jawa Isi 10',
    description: 'Jajanan tradisional Purworejo manis legit dibungkus janur segar.',
    priceRp: 18000,
    unitLabel: '10 pcs',
    etaMins: 12,
    imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=400&q=80',
    tintBg: '#FEF7E0',
    category: 'Oleh-Oleh',
    popular: true,
    halal: true,
  },
];

export const INITIAL_ORDER_HISTORY: OrderHistoryEntry[] = [
  {
    id: 'hist-1',
    code: 'PURO-0048',
    dateLabel: '30 Des 2026',
    merchantId: 'm-1',
    merchantName: 'Warung Bu Siti',
    driverName: 'Budi Santoso',
    itemsSummary: 'Nasi Goreng Kampung Telur, Dawet Ireng',
    totalRp: 32000,
    status: 'COMPLETED',
    rated: false,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'hist-2',
    code: 'PURO-0039',
    dateLabel: '28 Des 2026',
    merchantId: 'm-2',
    merchantName: 'Sate Winong Pak Slamet',
    driverName: 'Slamet Riyadi',
    itemsSummary: '2× Sate Ayam Winong + Lontong',
    totalRp: 44000,
    status: 'COMPLETED',
    rated: true,
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=300&q=80',
  },
];

export const INITIAL_DRIVER_CHAT: ChatMessage[] = [
  {
    id: 'd-1',
    sender: 'AGENT',
    text: 'Halo Mas Fito, pesanan Warung Bu Siti sudah saya ambil ya. Ini sedang meluncur ke Jl. Ahmad Yani.',
    time: '11.42',
  },
  {
    id: 'd-2',
    sender: 'USER',
    text: 'Siap Pak Budi, hati-hati di jalan. Ini patokan rumah pagar hijau depan warung ya.',
    time: '11.44',
    read: true,
    imageUrl: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=500&q=80',
    imageCaption: 'Patokan rumah pagar hijau depan warung',
  },
  {
    id: 'd-3',
    sender: 'AGENT',
    text: 'Siap Mas, patokannya jelas. Sekitar 5 menit lagi sampai di depan pagar.',
    time: '11.45',
  },
];

export const INITIAL_CS_MESSAGES: ChatMessage[] = [
  {
    id: 'cs-1',
    sender: 'AGENT',
    text: 'Halo Mas Fito, saya Nisa dari Tim CS Puro Purworejo. Saya bantu cek untuk pesanan #PURO-0045 ya.',
    time: '10:12 WIB',
  },
  {
    id: 'cs-2',
    sender: 'USER',
    text: 'Halo Mbak Nisa, kemarin ada 1 porsi Dawet Ireng yang kurang di pesanan #PURO-0045.',
    time: '10:13 WIB',
    read: true,
  },
  {
    id: 'cs-3',
    sender: 'AGENT',
    text: 'Mohon maaf atas ketidaknyamanannya. Kami sudah konfirmasi dengan Warung Bu Siti dan pengembalian dana Rp10.000 sedang diproses ke metode pembayaran asal.',
    time: '10:14 WIB',
    refundCard: {
      title: 'Estimasi Refund: Maks 1×24 Jam',
      subtitle: 'Pengembalian Rp10.000 · Order #PURO-0045',
    },
  },
];

export const INITIAL_NOTIFICATIONS: BuyerNotification[] = [
  {
    id: 'n-1',
    group: 'BARU',
    category: 'Pesanan',
    title: 'Pembayaran QRIS Berhasil!',
    body: 'Pembayaran Rp32.000 untuk pesanan #PURO-0048 di Warung Bu Siti telah diterima. Driver Budi sedang menuju toko.',
    time: 'Baru saja',
    unread: true,
    icon: 'check',
    ctaLabel: 'Lacak Pesanan',
    targetRoute: 'TRACKING',
  },
  {
    id: 'n-2',
    group: 'HARI_INI',
    category: 'Pesanan',
    title: 'Driver Budi Santoso OTW',
    body: 'Pesanan #PURO-0048 sedang diambil di Warung Bu Siti. Estimasi tiba 15 menit.',
    time: '12 menit lalu',
    unread: true,
    icon: 'driver',
  },
  {
    id: 'n-3',
    group: 'HARI_INI',
    category: 'Promo',
    title: 'Diskon 20% Kuliner Purworejo',
    body: 'Gunakan kode PUROHEMAT20 saat checkout untuk jajan lebih hemat di UMKM lokal.',
    time: '2 jam lalu',
    unread: false,
    icon: 'promo',
    ctaLabel: 'Lihat Voucher',
    targetRoute: 'VOUCHER',
  },
  {
    id: 'n-4',
    group: 'KEMARIN',
    category: 'Pesanan',
    title: 'Paket PuroKirim Telah Diterima',
    body: 'Kiriman ke Stasiun Kutoarjo diterima oleh penerima dengan foto bukti serah terima.',
    time: 'Kemarin · 16:40',
    unread: false,
    icon: 'parcel',
  },
];
