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
  address: string;
  district: string;
  detail: string;
  distanceKm: number;
}

export interface PromoVoucher {
  code: string;
  title: string;
  subtitle: string;
  discountRp: number;
  minOrderRp: number;
}

export interface ChatMessage {
  id: string;
  sender: 'USER' | 'AGENT';
  text: string;
  time: string;
}

export const SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-1',
    label: 'Rumah',
    address: 'Jl. Ahmad Yani No. 14, Sindurjan',
    district: 'Purworejo Kota',
    detail: 'Rumah pagar hijau depan warung kelontong',
    distanceKm: 1.6,
  },
  {
    id: 'addr-2',
    label: 'Alun-Alun',
    address: 'Jl. Proklamasi No. 8, Alun-Alun Utara',
    district: 'Purworejo Kota',
    detail: 'Dekat Pendopo Kabupaten Purworejo',
    distanceKm: 1.2,
  },
  {
    id: 'addr-3',
    label: 'Kantor Kutoarjo',
    address: 'Jl. Pangeran Diponegoro No. 42',
    district: 'Kutoarjo',
    detail: 'Sebelah timur Stasiun Kutoarjo',
    distanceKm: 4.8,
  },
];

export const PROMO_VOUCHERS: PromoVoucher[] = [
  {
    code: 'PUROHEMAT',
    title: 'Diskon Ongkir Rp4.000',
    subtitle: 'Khusus pengantaran Wave 1 Purworejo Kota – Kutoarjo',
    discountRp: 4000,
    minOrderRp: 20000,
  },
  {
    code: 'UMKMPWR',
    title: 'Potongan Belanja Rp5.000',
    subtitle: 'Dukung UMKM lokal, minimal belanja Rp35.000',
    discountRp: 5000,
    minOrderRp: 35000,
  },
  {
    code: 'AMBILSENDIRI',
    title: 'Cashback Self-Pickup Rp2.000',
    subtitle: 'Tanpa antre & bebas ongkir di seluruh toko mitra',
    discountRp: 2000,
    minOrderRp: 15000,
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
    rating: 4.9,
    reviewCount: 248,
    ratingBreakdown: { star5: 204, star4: 34, star3: 10 },
    selfPickup: true,
    openHours: '08.00 – 21.30 WIB',
    coverUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=240&q=80',
    tintBg: '#E8F6EE',
    promoLabel: 'Harga Warung Asli',
  },
  {
    id: 'm-2',
    name: 'Sate Winong Pak Slamet',
    tagline: 'Sate Kambing Muda & Tongseng Kuah Rempah',
    service: 'PURO_FOOD',
    category: 'Kuliner',
    address: 'Jl. Tentara Pelajar No. 9, Winong',
    district: 'Purworejo Kota',
    distanceKm: 2.3,
    etaMins: 19,
    rating: 4.8,
    reviewCount: 186,
    ratingBreakdown: { star5: 148, star4: 29, star3: 9 },
    selfPickup: true,
    openHours: '10.00 – 22.00 WIB',
    coverUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=240&q=80',
    tintBg: '#FEF3C7',
    promoLabel: 'Favorit Warga',
  },
  {
    id: 'm-3',
    name: 'Oleh-Oleh Clorot Mbak Sari',
    tagline: 'Clorot Gula Aren, Geblek Hangat & Lanting Kebumen-Purworejo',
    service: 'PURO_MART',
    category: 'Oleh-Oleh',
    address: 'Jl. Raya Bayan No. 114',
    district: 'Bayan',
    distanceKm: 3.1,
    etaMins: 22,
    rating: 4.9,
    reviewCount: 132,
    ratingBreakdown: { star5: 112, star4: 15, star3: 5 },
    selfPickup: true,
    openHours: '07.00 – 20.00 WIB',
    coverUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=240&q=80',
    tintBg: '#F3ECFC',
    promoLabel: 'Fresh Setiap Pagi',
  },
  {
    id: 'm-4',
    name: 'Pasar Baledono Fresh Mart',
    tagline: 'Sayur Segar, Buah Lokal, Telur & Sembako Harian',
    service: 'PURO_MART',
    category: 'Sembako',
    address: 'Komplek Pasar Baledono Blok B-12',
    district: 'Purworejo Kota',
    distanceKm: 1.9,
    etaMins: 16,
    rating: 4.7,
    reviewCount: 94,
    ratingBreakdown: { star5: 72, star4: 17, star3: 5 },
    selfPickup: true,
    openHours: '05.30 – 19.00 WIB',
    coverUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&w=240&q=80',
    tintBg: '#DCFCE7',
    promoLabel: 'Kirim 15 Menit',
  },
  {
    id: 'm-5',
    name: 'Kopi Kaligesing Roastery',
    tagline: 'Kopi Susu Gula Aren & Matcha Dingin Premium',
    service: 'PURO_FOOD',
    category: 'Minuman',
    address: 'Jl. KHA Dahlan No. 55',
    district: 'Banyuurip',
    distanceKm: 2.6,
    etaMins: 15,
    rating: 4.9,
    reviewCount: 164,
    ratingBreakdown: { star5: 141, star4: 19, star3: 4 },
    selfPickup: true,
    openHours: '09.00 – 23.00 WIB',
    coverUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=240&q=80',
    tintBg: '#EDE9FE',
    promoLabel: 'Diskon 20%',
  },
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'item-1',
    merchantId: 'm-1',
    name: 'Nasi Goreng Kampung Telur',
    description: 'Nasi goreng bumbu ulek tradisional dengan ayam suwir, telur dadar, acar, dan kerupuk.',
    priceRp: 18000,
    originalPriceRp: 22000,
    unitLabel: '1 Porsi',
    etaMins: 14,
    imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80',
    tintBg: '#FEF3C7',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-2',
    merchantId: 'm-1',
    name: 'Dawet Ireng Purworejo Asli',
    description: 'Cendol merang hitam segar dengan santan gurih perasan asli & gula kelapa murni.',
    priceRp: 10000,
    originalPriceRp: 12000,
    unitLabel: 'Cup 450ml',
    etaMins: 12,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
    tintBg: '#E8F6EE',
    category: 'Minuman',
    popular: true,
    halal: true,
  },
  {
    id: 'item-3',
    merchantId: 'm-1',
    name: 'Paket Hemat Nasgor + Dawet',
    description: 'Bundling hemat makan siang khas Alun-Alun Purworejo, siap santap hangat.',
    priceRp: 26000,
    originalPriceRp: 32000,
    unitLabel: 'Paket Komplit',
    etaMins: 15,
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80',
    tintBg: '#DCFCE7',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-4',
    merchantId: 'm-2',
    name: 'Sate Kambing Muda (10 Tusuk)',
    description: 'Potongan daging kambing muda empuk dibakar arang, disajikan dengan sambal kecap & kubis.',
    priceRp: 38000,
    originalPriceRp: 44000,
    unitLabel: '10 Tusuk + Nasi',
    etaMins: 19,
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
    tintBg: '#FFEDD5',
    category: 'Kuliner',
    popular: true,
    halal: true,
  },
  {
    id: 'item-5',
    merchantId: 'm-2',
    name: 'Tongseng Kambing Kuah Gurih',
    description: 'Kuah santan rempah hangat dengan tomat segar, kol manis, dan cabai rawit utuh.',
    priceRp: 32000,
    unitLabel: '1 Mangkok',
    etaMins: 20,
    imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
    tintBg: '#FEF3C7',
    category: 'Kuliner',
    halal: true,
  },
  {
    id: 'item-6',
    merchantId: 'm-3',
    name: 'Clorot Gula Aren Isi 10',
    description: 'Jajanan legendaris Purworejo berbalut janur kelapa muda, legit & wangi alami.',
    priceRp: 22000,
    originalPriceRp: 25000,
    unitLabel: 'Box isi 10',
    etaMins: 18,
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
    tintBg: '#F3ECFC',
    category: 'Oleh-Oleh',
    popular: true,
    halal: true,
  },
  {
    id: 'item-7',
    merchantId: 'm-3',
    name: 'Geblek Purworejo Hangat + Tempe',
    description: 'Geblek singkong kenyal gurih digoreng dadakan plus tempe benguk bacem.',
    priceRp: 15000,
    unitLabel: '1 Paket Hangat',
    etaMins: 16,
    imageUrl: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=600&q=80',
    tintBg: '#FEF7E0',
    category: 'Oleh-Oleh',
    halal: true,
  },
  {
    id: 'item-8',
    merchantId: 'm-4',
    name: 'Paket Sayur Sop & Lauk Segar',
    description: 'Wortel, kentang, buncis, kol, seledri segar pilihan langsung dari Pasar Baledono.',
    priceRp: 16000,
    originalPriceRp: 20000,
    unitLabel: '1 Pack 600g',
    etaMins: 15,
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
    tintBg: '#DCFCE7',
    category: 'Sembako',
    popular: true,
    halal: true,
  },
  {
    id: 'item-9',
    merchantId: 'm-4',
    name: 'Telur Ayam Negeri Fresh 1 kg',
    description: 'Telur ayam peternak lokal Purworejo, cangkang bersih dan dipilih setiap pagi.',
    priceRp: 28000,
    unitLabel: '1 kg (±16 butir)',
    etaMins: 15,
    imageUrl: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80',
    tintBg: '#FEF3C7',
    category: 'Sembako',
    halal: true,
  },
  {
    id: 'item-10',
    merchantId: 'm-5',
    name: 'Es Kopi Susu Kaligesing',
    description: 'Espresso robusta lokal Kaligesing berpadu susu segar dan gula aren organik.',
    priceRp: 16000,
    originalPriceRp: 20000,
    unitLabel: 'Cup 350ml',
    etaMins: 14,
    imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
    tintBg: '#EDE9FE',
    category: 'Minuman',
    popular: true,
    halal: true,
  },
];

export const INITIAL_CS_MESSAGES: ChatMessage[] = [
  {
    id: 'cs-1',
    sender: 'AGENT',
    text: 'Halo Fit! Selamat datang di Pusat Bantuan Puro Purworejo. Ada kendala pesanan, pembayaran QRIS, atau pengiriman yang bisa kami bantu hari ini?',
    time: '09:12',
  },
];
