export interface DirectoryMerchant {
  id: string;
  name: string;
  owner: string;
  service: 'PuroFood' | 'PuroMart';
  district: string;
  rating: number;
  ordersMonth: number;
  selfPickup: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface DirectoryDriver {
  id: string;
  name: string;
  plate: string;
  vehicle: string;
  district: string;
  rating: number;
  tripsMonth: number;
  depositCodRp: number;
  status: 'ONLINE' | 'OFFLINE' | 'SUSPENDED';
}

export interface AdminOperator {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: 'SUPER_ADMIN' | 'OPS_DISPATCH' | 'FINANCE_ADMIN' | 'CS_AGENT';
  roleLabel: string;
  twoFaEnabled: boolean;
  lastActive: string;
  status: 'ACTIVE' | 'INVITED';
}

export interface PurworejoDistrict {
  code: string;
  name: string;
  wave: 1 | 2;
  active: boolean;
  merchants: number;
  drivers: number;
}

export interface AuditLogEntry {
  id: string;
  time: string;
  actor: string;
  action: string;
  target: string;
  category: 'FINANCE' | 'DISPATCH' | 'KYC' | 'CONFIG' | 'CS';
}

export interface SettlementBatchRow {
  id: string;
  batchCode: string;
  dateLabel: string;
  txCount: number;
  grossBankRp: number;
  merchantShareRp: number;
  driverShareRp: number;
  platformFeeRp: number;
  status: 'PENDING_BANK' | 'RELEASED';
}

export const INITIAL_DIR_MERCHANTS: DirectoryMerchant[] = [
  {
    id: 'dm1',
    name: 'Warung Bu Siti',
    owner: 'Siti Aminah',
    service: 'PuroFood',
    district: 'Purworejo Kota',
    rating: 4.9,
    ordersMonth: 342,
    selfPickup: true,
    status: 'ACTIVE',
  },
  {
    id: 'dm2',
    name: 'Sate Winong Pak Slamet',
    owner: 'Slamet Raharjo',
    service: 'PuroFood',
    district: 'Purworejo Kota',
    rating: 4.8,
    ordersMonth: 268,
    selfPickup: true,
    status: 'ACTIVE',
  },
  {
    id: 'dm3',
    name: 'Toko Sembako Berkah Sindurjan',
    owner: 'H. Ahmad Fauzi',
    service: 'PuroMart',
    district: 'Purworejo Kota',
    rating: 4.9,
    ordersMonth: 194,
    selfPickup: true,
    status: 'ACTIVE',
  },
  {
    id: 'dm4',
    name: 'Oleh-Oleh Clorot & Geblek Mbak Yuni',
    owner: 'Yuni Astuti',
    service: 'PuroMart',
    district: 'Bayan',
    rating: 4.8,
    ordersMonth: 145,
    selfPickup: true,
    status: 'ACTIVE',
  },
  {
    id: 'dm5',
    name: 'Bakmi Jawa Anglo Kutoarjo',
    owner: 'Wawan Kurniawan',
    service: 'PuroFood',
    district: 'Kutoarjo',
    rating: 4.7,
    ordersMonth: 118,
    selfPickup: false,
    status: 'ACTIVE',
  },
];

export const INITIAL_DIR_DRIVERS: DirectoryDriver[] = [
  {
    id: 'dd1',
    name: 'Budi Santoso',
    plate: 'AA 4512 CL',
    vehicle: 'Honda Beat 2022',
    district: 'Purworejo Kota',
    rating: 4.95,
    tripsMonth: 214,
    depositCodRp: 42000,
    status: 'ONLINE',
  },
  {
    id: 'dd2',
    name: 'Dimas Setiawan',
    plate: 'AA 3319 KL',
    vehicle: 'Yamaha Mio M3',
    district: 'Bayan',
    rating: 4.91,
    tripsMonth: 186,
    depositCodRp: 55000,
    status: 'ONLINE',
  },
  {
    id: 'dd3',
    name: 'Hendra Saputra',
    plate: 'AA 6102 CL',
    vehicle: 'Honda Vario 125',
    district: 'Bayan',
    rating: 4.87,
    tripsMonth: 162,
    depositCodRp: 31000,
    status: 'ONLINE',
  },
  {
    id: 'dd4',
    name: 'Slamet Riyadi',
    plate: 'AA 5109 KL',
    vehicle: 'Honda Supra X',
    district: 'Kutoarjo',
    rating: 4.92,
    tripsMonth: 179,
    depositCodRp: 48000,
    status: 'OFFLINE',
  },
];

export const INITIAL_ADMIN_TEAM: AdminOperator[] = [
  {
    id: 'op1',
    name: 'Fito Pratama',
    initials: 'FP',
    email: 'fito@puro.id',
    role: 'SUPER_ADMIN',
    roleLabel: 'Super Admin · Owner',
    twoFaEnabled: true,
    lastActive: 'Online sekarang',
    status: 'ACTIVE',
  },
  {
    id: 'op2',
    name: 'Rizky Pratama',
    initials: 'RP',
    email: 'rizky.ops@puro.id',
    role: 'OPS_DISPATCH',
    roleLabel: 'Ops Lead · Wave 1',
    twoFaEnabled: true,
    lastActive: 'Online sekarang',
    status: 'ACTIVE',
  },
  {
    id: 'op3',
    name: 'Bambang Suryadi',
    initials: 'BS',
    email: 'finance@puro.id',
    role: 'FINANCE_ADMIN',
    roleLabel: 'Finance & Settlement',
    twoFaEnabled: true,
    lastActive: '12 menit lalu',
    status: 'ACTIVE',
  },
  {
    id: 'op4',
    name: 'Nisa Rahmawati',
    initials: 'NR',
    email: 'cs.nisa@puro.id',
    role: 'CS_AGENT',
    roleLabel: 'Customer Service & KYC',
    twoFaEnabled: true,
    lastActive: '2 menit lalu',
    status: 'ACTIVE',
  },
];

export const INITIAL_16_DISTRICTS: PurworejoDistrict[] = [
  { code: 'PWR_KOTA', name: 'Purworejo Kota', wave: 1, active: true, merchants: 22, drivers: 11 },
  { code: 'BANYUURIP', name: 'Banyuurip', wave: 1, active: true, merchants: 7, drivers: 3 },
  { code: 'BAYAN', name: 'Bayan', wave: 1, active: true, merchants: 8, drivers: 4 },
  { code: 'KUTOARJO', name: 'Kutoarjo', wave: 1, active: true, merchants: 9, drivers: 4 },
  { code: 'LOANO', name: 'Loano', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'GEBANG', name: 'Gebang', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'PURWODADI', name: 'Purwodadi', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'KEMIRI', name: 'Kemiri', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'BAGELEN', name: 'Bagelen', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'BUTUH', name: 'Butuh', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'GRABAG', name: 'Grabag', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'NGOMBOL', name: 'Ngombol', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'KALIGESING', name: 'Kaligesing', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'PITURUH', name: 'Pituruh', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'BRUNO', name: 'Bruno', wave: 2, active: false, merchants: 0, drivers: 0 },
  { code: 'BENER', name: 'Bener', wave: 2, active: false, merchants: 0, drivers: 0 },
];

export const INITIAL_SETTLEMENT_BATCHES: SettlementBatchRow[] = [
  {
    id: 'sb1',
    batchCode: 'STL-20261230-A',
    dateLabel: '30 Des 2026 · 42 Transaksi Midtrans PAID',
    txCount: 42,
    grossBankRp: 1640000,
    merchantShareRp: 1216000,
    driverShareRp: 278400,
    platformFeeRp: 145600,
    status: 'PENDING_BANK',
  },
  {
    id: 'sb2',
    batchCode: 'STL-20261229-B',
    dateLabel: '29 Des 2026 · 58 Transaksi Midtrans PAID',
    txCount: 58,
    grossBankRp: 2180000,
    merchantShareRp: 1624500,
    driverShareRp: 368500,
    platformFeeRp: 187000,
    status: 'RELEASED',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'al1',
    time: '09:12 WIB',
    actor: 'Rizky Pratama',
    action: 'Assign driver manual Dimas Setiawan',
    target: 'PURO-0045',
    category: 'DISPATCH',
  },
  {
    id: 'al2',
    time: '08:55 WIB',
    actor: 'Bambang Suryadi',
    action: 'Konfirmasi Transfer Withdraw BI-FAST TR-889120',
    target: 'Sate Winong Pak Slamet (Rp420.000)',
    category: 'FINANCE',
  },
  {
    id: 'al3',
    time: '08:30 WIB',
    actor: 'Nisa Rahmawati',
    action: 'Approve KYC UMKM Wave 1',
    target: 'Toko Sembako Berkah Sindurjan',
    category: 'KYC',
  },
  {
    id: 'al4',
    time: 'Kemarin 17:40',
    actor: 'Fito Pratama',
    action: 'Update batas maksimal COD = Rp50.000',
    target: 'SystemConfig',
    category: 'CONFIG',
  },
];
