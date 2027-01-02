import { randomUUID } from 'node:crypto';
import {
  DEFAULT_SYSTEM_CONFIG,
  type FulfillmentType,
  type OrderPricingBreakdown,
  type OrderStatus,
  type PaymentMethod,
  type ServiceType,
  type SystemConfig,
  type TicketCategory,
  type TicketPriority,
} from '@puro/shared';
import { WalletLedgerService } from '../services/ledger.service';

export interface StoreMerchant {
  id: string;
  walletId: string;
  name: string;
  owner: string;
  service: ServiceType;
  category: 'Kuliner' | 'Minuman' | 'Oleh-Oleh' | 'Sembako' | 'Bakery';
  tagline: string;
  address: string;
  district: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  isOpen: boolean;
  selfPickup: boolean;
  openHours: string;
  bankCode: string;
  bankAccountNumber: string;
  bankAccountName: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface StoreProduct {
  id: string;
  merchantId: string;
  name: string;
  category: string;
  description: string;
  priceRp: number;
  available: boolean;
  soldToday: number;
}

export interface StoreDriver {
  id: string;
  walletId: string;
  name: string;
  plate: string;
  vehicle: string;
  phone: string;
  district: string;
  lat: number;
  lng: number;
  isOnline: boolean;
  isBusy: boolean;
  rating: number;
  tripsToday: number;
  bankCode: string;
  bankAccountNumber: string;
  bankAccountName: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface StoreOrder {
  id: string;
  code: string;
  buyerId: string;
  buyerName: string;
  merchantId?: string;
  merchantName: string;
  driverId?: string;
  driverName?: string;
  serviceType: ServiceType;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  paymentStatus: 'PENDING' | 'PAID' | 'COD_DUE' | 'REFUNDED';
  status: OrderStatus;
  itemsSummary: string;
  note?: string;
  pickupAddress: string;
  dropoffAddress: string;
  distanceMeters: number;
  breakdown: OrderPricingBreakdown;
  pickupPin?: string;
  pickupProofPhotoUrl?: string;
  deliveryProofPhotoUrl?: string;
  cancelReason?: string;
  settledInBatchId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreKycApplicant {
  id: string;
  role: 'UMKM' | 'Driver';
  name: string;
  district: string;
  nik: string;
  docsSummary: string;
  plateOrStore: string;
  bank: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason?: string;
}

export interface StoreSettlementBatch {
  id: string;
  batchCode: string;
  dateLabel: string;
  orderIds: string[];
  txCount: number;
  grossBankRp: number;
  merchantShareRp: number;
  driverShareRp: number;
  platformFeeRp: number;
  status: 'PENDING_BANK' | 'RELEASED';
  releasedAt?: string;
}

export interface StoreWithdrawRequest {
  id: string;
  code: string;
  walletId: string;
  ownerName: string;
  role: 'UMKM' | 'Driver';
  bank: string;
  amountRp: number;
  status: 'REQUESTED' | 'PAID' | 'REJECTED';
  transferRef?: string;
  rejectReason?: string;
  createdAt: string;
}

export interface StoreDistrictZone {
  code: string;
  name: string;
  wave: 1 | 2;
  active: boolean;
  /** Bounding box sederhana untuk pengecekan cepat dev lokal (diganti PostGIS ST_Contains di prod) */
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

export interface StoreSupportTicket {
  id: string;
  code: string;
  role: 'Pembeli' | 'UMKM' | 'Driver';
  orderId?: string;
  orderCode?: string;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  status: 'OPEN' | 'RESOLVED';
  messages: Array<{
    id: string;
    from: 'USER' | 'CS';
    text: string;
    imageUrl?: string | null;
    time: string;
  }>;
  createdAt: string;
}

export interface StorePromo {
  code: string;
  title: string;
  discountRp: number;
  minOrderRp: number;
  usedCount: number;
  quota: number;
  active: boolean;
}

export interface StoreAuditLog {
  id: string;
  time: string;
  actor: string;
  category: 'FINANCE' | 'DISPATCH' | 'KYC' | 'CONFIG' | 'CS';
  action: string;
  target: string;
}

export interface StoreChatMsg {
  id: string;
  orderId: string;
  senderRole: 'BUYER' | 'MERCHANT' | 'DRIVER';
  senderName: string;
  body: string;
  imageUrl?: string;
  createdAt: string;
}

/**
 * In-memory domain store yang menegakkan 100% aturan AGENTS.md:
 * - Seluruh mutasi saldo WAJIB lewat WalletLedgerService (immutable double-entry)
 * - Seluruh perubahan status order WAJIB lewat assertOrderTransition
 * - Siap disambung ke Prisma PostgreSQL + PostGIS saat DATABASE_URL aktif
 */
export class PuroStore {
  readonly ledger: WalletLedgerService;
  config: SystemConfig = { ...DEFAULT_SYSTEM_CONFIG };

  readonly users = new Map<
    string,
    {
      id: string;
      email: string;
      fullName: string;
      phone: string;
      phoneVerified: boolean;
      codBlocked: boolean;
      deletedAt?: string;
    }
  >();

  readonly waChallenges = new Map<string, { userId: string; code: string; expiresAt: number }>();
  readonly orderIdempotency = new Map<string, StoreOrder>();

  merchants: StoreMerchant[] = [];
  products: StoreProduct[] = [];
  drivers: StoreDriver[] = [];
  orders: StoreOrder[] = [];
  kycApplicants: StoreKycApplicant[] = [];
  settlementBatches: StoreSettlementBatch[] = [];
  withdraws: StoreWithdrawRequest[] = [];
  zones: StoreDistrictZone[] = [];
  tickets: StoreSupportTicket[] = [];
  promos: StorePromo[] = [];
  auditLogs: StoreAuditLog[] = [];
  chats: StoreChatMsg[] = [];
  readonly chatMedia = new Map<
    string,
    { id: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: Buffer; byteSize: number }
  >();

  constructor(ledger = new WalletLedgerService()) {
    this.ledger = ledger;
    this.seed();
  }

  appendAudit(
    actor: string,
    category: StoreAuditLog['category'],
    action: string,
    target: string,
  ): void {
    this.auditLogs.unshift({
      id: randomUUID(),
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
      actor,
      category,
      action,
      target,
    });
  }

  private seed(): void {
    // 1. Seed Users (termasuk reviewer demo Play Store)
    this.users.set('buyer-demo-1', {
      id: 'buyer-demo-1',
      email: 'fito@puro.id',
      fullName: 'Fito Pratama',
      phone: '6281234567890',
      phoneVerified: true,
      codBlocked: false,
    });

    // 2. Seed Wallets via WalletLedgerService (Immutable Ledger)
    this.ledger.ensureWallet({
      id: 'wallet-m-1',
      ownerType: 'MERCHANT',
      pendingBalanceRp: 158000,
      availableBalanceRp: 285000,
      depositBalanceRp: 0,
    });
    this.ledger.ensureWallet({
      id: 'wallet-m-2',
      ownerType: 'MERCHANT',
      pendingBalanceRp: 92000,
      availableBalanceRp: 420000,
      depositBalanceRp: 0,
    });
    this.ledger.ensureWallet({
      id: 'wallet-d-1',
      ownerType: 'DRIVER',
      pendingBalanceRp: 57600,
      availableBalanceRp: 144000,
      depositBalanceRp: 42000,
    });
    this.ledger.ensureWallet({
      id: 'wallet-d-2',
      ownerType: 'DRIVER',
      pendingBalanceRp: 31200,
      availableBalanceRp: 96000,
      depositBalanceRp: 55000,
    });

    // 3. Seed 16 Kecamatan Purworejo (Wave 1 aktif)
    this.zones = [
      { code: 'PWR_KOTA', name: 'Purworejo Kota', wave: 1, active: true, latMin: -7.75, latMax: -7.68, lngMin: 109.98, lngMax: 110.04 },
      { code: 'BANYUURIP', name: 'Banyuurip', wave: 1, active: true, latMin: -7.79, latMax: -7.72, lngMin: 109.95, lngMax: 110.02 },
      { code: 'BAYAN', name: 'Bayan', wave: 1, active: true, latMin: -7.75, latMax: -7.69, lngMin: 109.92, lngMax: 109.98 },
      { code: 'KUTOARJO', name: 'Kutoarjo', wave: 1, active: true, latMin: -7.76, latMax: -7.69, lngMin: 109.87, lngMax: 109.93 },
      { code: 'LOANO', name: 'Loano', wave: 2, active: false, latMin: -7.70, latMax: -7.63, lngMin: 110.01, lngMax: 110.08 },
      { code: 'GEBANG', name: 'Gebang', wave: 2, active: false, latMin: -7.69, latMax: -7.62, lngMin: 109.95, lngMax: 110.01 },
      { code: 'PURWODADI', name: 'Purwodadi', wave: 2, active: false, latMin: -7.86, latMax: -7.78, lngMin: 109.96, lngMax: 110.04 },
      { code: 'KEMIRI', name: 'Kemiri', wave: 2, active: false, latMin: -7.70, latMax: -7.60, lngMin: 109.85, lngMax: 109.94 },
      { code: 'BAGELEN', name: 'Bagelen', wave: 2, active: false, latMin: -7.86, latMax: -7.75, lngMin: 110.02, lngMax: 110.10 },
      { code: 'BUTUH', name: 'Butuh', wave: 2, active: false, latMin: -7.77, latMax: -7.69, lngMin: 109.81, lngMax: 109.88 },
      { code: 'GRABAG', name: 'Grabag', wave: 2, active: false, latMin: -7.84, latMax: -7.76, lngMin: 109.83, lngMax: 109.91 },
      { code: 'NGOMBOL', name: 'Ngombol', wave: 2, active: false, latMin: -7.86, latMax: -7.77, lngMin: 109.90, lngMax: 109.97 },
      { code: 'KALIGESING', name: 'Kaligesing', wave: 2, active: false, latMin: -7.78, latMax: -7.68, lngMin: 110.04, lngMax: 110.13 },
      { code: 'PITURUH', name: 'Pituruh', wave: 2, active: false, latMin: -7.71, latMax: -7.61, lngMin: 109.78, lngMax: 109.86 },
      { code: 'BRUNO', name: 'Bruno', wave: 2, active: false, latMin: -7.62, latMax: -7.53, lngMin: 109.85, lngMax: 109.96 },
      { code: 'BENER', name: 'Bener', wave: 2, active: false, latMin: -7.64, latMax: -7.54, lngMin: 109.98, lngMax: 110.09 },
    ];

    // 4. Seed Merchants & Products
    this.merchants = [
      {
        id: 'm-1',
        walletId: 'wallet-m-1',
        name: 'Warung Bu Siti',
        owner: 'Siti Aminah',
        service: 'PURO_FOOD',
        category: 'Kuliner',
        tagline: 'Dawet Ireng Jembut Kecabut & Nasi Goreng Kampung',
        address: 'Jl. Brigjen Katamso No. 21, Alun-Alun',
        district: 'Purworejo Kota',
        lat: -7.7139,
        lng: 110.0085,
        rating: 4.9,
        reviewCount: 248,
        isOpen: true,
        selfPickup: true,
        openHours: '08.00 – 21.30 WIB',
        bankCode: 'BRI',
        bankAccountNumber: '3049-01-0218-53-4',
        bankAccountName: 'Siti Aminah',
        status: 'ACTIVE',
      },
      {
        id: 'm-2',
        walletId: 'wallet-m-2',
        name: 'Sate Winong Pak Slamet',
        owner: 'Slamet Raharjo',
        service: 'PURO_FOOD',
        category: 'Kuliner',
        tagline: 'Sate Ayam Khas Winong & Tongseng Kuah Rempah',
        address: 'Jl. Tentara Pelajar No. 9, Winong',
        district: 'Purworejo Kota',
        lat: -7.7182,
        lng: 110.0021,
        rating: 4.8,
        reviewCount: 192,
        isOpen: true,
        selfPickup: true,
        openHours: '10.00 – 22.00 WIB',
        bankCode: 'BRI',
        bankAccountNumber: '3049-01-9910-12-1',
        bankAccountName: 'Slamet Raharjo',
        status: 'ACTIVE',
      },
    ];

    this.products = [
      {
        id: 'item-1',
        merchantId: 'm-1',
        name: 'Nasi Goreng Kampung Telur',
        category: 'Makanan Berat',
        description: 'Nasi goreng bumbu ulek tradisional dengan telur mata sapi & acar segar.',
        priceRp: 18000,
        available: true,
        soldToday: 23,
      },
      {
        id: 'item-2',
        merchantId: 'm-1',
        name: 'Dawet Ireng Purworejo Asli',
        category: 'Minuman Khas',
        description: 'Cendol abu merang asli Purworejo, santan gurih & gula jawa cair.',
        priceRp: 10000,
        available: true,
        soldToday: 31,
      },
      {
        id: 'item-3',
        merchantId: 'm-1',
        name: 'Paket Hemat Nasgor + Dawet',
        category: 'Bundling',
        description: 'Kombo favorit 1 porsi Nasi Goreng Kampung + 1 gelas Dawet Ireng.',
        priceRp: 25000,
        available: true,
        soldToday: 14,
      },
      {
        id: 'item-4',
        merchantId: 'm-2',
        name: 'Sate Ayam Winong + Lontong',
        category: 'Makanan Berat',
        description: '10 tusuk sate ayam bumbu kacang kental dengan lontong hangat.',
        priceRp: 22000,
        available: true,
        soldToday: 19,
      },
    ];

    // 5. Seed Drivers
    this.drivers = [
      {
        id: 'd-1',
        walletId: 'wallet-d-1',
        name: 'Budi Santoso',
        plate: 'AA 4512 CL',
        vehicle: 'Honda Beat 2022',
        phone: '6281329441022',
        district: 'Purworejo Kota',
        lat: -7.7142,
        lng: 110.0079,
        isOnline: true,
        isBusy: false,
        rating: 4.95,
        tripsToday: 9,
        bankCode: 'BRI',
        bankAccountNumber: '3049-01-0821-48-21',
        bankAccountName: 'Budi Santoso',
        status: 'ACTIVE',
      },
      {
        id: 'd-2',
        walletId: 'wallet-d-2',
        name: 'Dimas Setiawan',
        plate: 'AA 3319 KL',
        vehicle: 'Yamaha Mio M3',
        phone: '6285728110092',
        district: 'Bayan',
        lat: -7.7158,
        lng: 109.9612,
        isOnline: true,
        isBusy: false,
        rating: 4.91,
        tripsToday: 7,
        bankCode: 'BPD_JATENG',
        bankAccountNumber: '2-034-8821-0',
        bankAccountName: 'Dimas Setiawan',
        status: 'ACTIVE',
      },
    ];

    // 6. Seed Initial Orders
    const now = new Date().toISOString();
    this.orders = [
      {
        id: 'ord-49',
        code: 'PURO-0049',
        buyerId: 'buyer-demo-1',
        buyerName: 'Rina Wijaya',
        merchantId: 'm-1',
        merchantName: 'Warung Bu Siti',
        serviceType: 'PURO_FOOD',
        fulfillmentType: 'DELIVERY',
        paymentMethod: 'MIDTRANS_QRIS',
        paymentStatus: 'PAID',
        status: 'WAITING_MERCHANT',
        itemsSummary: '2× Nasi Goreng Kampung, 2× Dawet Ireng',
        note: 'Pedas sedang, kerupuk dipisah',
        pickupAddress: 'Jl. Brigjen Katamso No. 21, Alun-Alun',
        dropoffAddress: 'Jl. Ahmad Yani No. 14, Sindurjan',
        distanceMeters: 1600,
        breakdown: {
          itemsSubtotalRp: 56000,
          deliveryFeeRp: 6000,
          buyerPlatformFeeRp: 2000,
          discountRp: 0,
          grandTotalRp: 64000,
          merchantCommissionRp: 2800,
          driverCommissionRp: 600,
          merchantNetEarningRp: 53200,
          driverNetEarningRp: 5400,
          platformNetRevenueRp: 5400,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'ord-48',
        code: 'PURO-0048',
        buyerId: 'buyer-demo-1',
        buyerName: 'Fito Pratama',
        merchantId: 'm-1',
        merchantName: 'Warung Bu Siti',
        serviceType: 'PURO_FOOD',
        fulfillmentType: 'SELF_PICKUP',
        paymentMethod: 'MIDTRANS_QRIS',
        paymentStatus: 'PAID',
        status: 'READY_FOR_PICKUP',
        itemsSummary: '1× Paket Hemat Nasgor + Dawet',
        note: 'Es batu sedikit, sambal pisah',
        pickupAddress: 'Jl. Brigjen Katamso No. 21, Alun-Alun',
        dropoffAddress: 'Ambil Sendiri di Warung Bu Siti',
        distanceMeters: 0,
        pickupPin: '4829',
        breakdown: {
          itemsSubtotalRp: 25000,
          deliveryFeeRp: 0,
          buyerPlatformFeeRp: 1000,
          discountRp: 0,
          grandTotalRp: 26000,
          merchantCommissionRp: 1250,
          driverCommissionRp: 0,
          merchantNetEarningRp: 23750,
          driverNetEarningRp: 0,
          platformNetRevenueRp: 2250,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'ord-45',
        code: 'PURO-0045',
        buyerId: 'buyer-demo-1',
        buyerName: 'Bagus Santoso',
        merchantId: 'm-2',
        merchantName: 'Sate Winong Pak Slamet',
        serviceType: 'PURO_FOOD',
        fulfillmentType: 'DELIVERY',
        paymentMethod: 'MIDTRANS_QRIS',
        paymentStatus: 'PAID',
        status: 'NEEDS_ADMIN_DISPATCH',
        itemsSummary: '2× Sate Ayam Winong + Lontong',
        pickupAddress: 'Jl. Tentara Pelajar No. 9, Winong',
        dropoffAddress: 'Perum Kutoarjo Indah Blok B4',
        distanceMeters: 4200,
        breakdown: {
          itemsSubtotalRp: 44000,
          deliveryFeeRp: 12500,
          buyerPlatformFeeRp: 2000,
          discountRp: 0,
          grandTotalRp: 58500,
          merchantCommissionRp: 2200,
          driverCommissionRp: 1250,
          merchantNetEarningRp: 41800,
          driverNetEarningRp: 11250,
          platformNetRevenueRp: 5450,
        },
        createdAt: now,
        updatedAt: now,
      },
    ];

    // 7. Seed KYC, Settlement Batch, Withdraws, Tickets, Promos
    this.kycApplicants = [
      {
        id: 'k1',
        role: 'UMKM',
        name: 'Warung Soto Sapi Pak Parman',
        district: 'Purworejo Kota',
        nik: '3306061205880002',
        docsSummary: 'KTP + Foto Warung + Rekening BRI',
        plateOrStore: 'Jl. Brigjen Katamso No. 45',
        bank: 'BRI 3049-01-4412-90-1',
        submittedAt: 'Hari ini · 08:20',
        status: 'PENDING',
      },
      {
        id: 'k2',
        role: 'Driver',
        name: 'Wahyu Hidayat (Honda Vario)',
        district: 'Kutoarjo',
        nik: '3306092408960004',
        docsSummary: 'KTP + Selfie + SIM C + STNK AA 7741 KL',
        plateOrStore: 'AA 7741 KL',
        bank: 'BPD Jateng 2-034-5519-8',
        submittedAt: 'Hari ini · 07:55',
        status: 'PENDING',
      },
    ];

    this.settlementBatches = [
      {
        id: 'sb-1',
        batchCode: 'STL-20261230-A',
        dateLabel: '30 Des 2026 · Kliring Midtrans H+1–H+2',
        orderIds: [],
        txCount: 12,
        grossBankRp: 230000,
        merchantShareRp: 158000,
        driverShareRp: 57600,
        platformFeeRp: 14400,
        status: 'PENDING_BANK',
      },
    ];

    this.withdraws = [
      {
        id: 'w-1',
        code: 'WD-20261230-01',
        walletId: 'wallet-m-1',
        ownerName: 'Warung Bu Siti',
        role: 'UMKM',
        bank: 'BRI 3049-01-0218-53-4',
        amountRp: 100000,
        status: 'REQUESTED',
        createdAt: now,
      },
    ];

    this.tickets = [
      {
        id: 't1',
        code: 'CS-20261230-0102',
        role: 'Driver',
        orderId: 'ord-45',
        orderCode: 'PURO-0045',
        category: 'DRIVER_ISSUE',
        priority: 'URGENT',
        subject: 'Ban bocor di Jl. Bayan saat antar PURO-0045',
        status: 'OPEN',
        messages: [
          {
            id: 'tm1',
            from: 'USER',
            text: 'Min tolong bantu oper order PURO-0045, ban belakang bocor dekat Simpang Bayan.',
            time: '09:04',
          },
        ],
        createdAt: now,
      },
    ];

    this.promos = [
      { code: 'PUROHEMAT', title: 'Diskon Ongkir Rp4.000 Wave 1', discountRp: 4000, minOrderRp: 20000, usedCount: 38, quota: 100, active: true },
      { code: 'ONGKIR5K', title: 'Potongan Ongkir Rp5.000 Kutoarjo', discountRp: 5000, minOrderRp: 20000, usedCount: 19, quota: 100, active: true },
      { code: 'KIRIMCEPAT', title: 'Diskon PuroKirim Rp3.000', discountRp: 3000, minOrderRp: 10000, usedCount: 12, quota: 80, active: true },
    ];

    this.appendAudit('Rizky Pratama', 'CONFIG', 'Inisialisasi Puro Command Wave 1 Purworejo', 'SystemConfig');
  }
}
