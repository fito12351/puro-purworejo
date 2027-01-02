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

export const INITIAL_DIR_MERCHANTS: DirectoryMerchant[] = [];

export const INITIAL_DIR_DRIVERS: DirectoryDriver[] = [];

export const INITIAL_ADMIN_TEAM: AdminOperator[] = [
  {
    id: 'op-super',
    name: 'Super Admin Puro',
    initials: 'SA',
    email: 'admin@puro.id',
    role: 'SUPER_ADMIN',
    roleLabel: 'Super Admin · Owner',
    twoFaEnabled: true,
    lastActive: 'Online sekarang',
    status: 'ACTIVE',
  },
];

export const INITIAL_16_DISTRICTS: PurworejoDistrict[] = [
  { code: 'PWR_KOTA', name: 'Purworejo Kota', wave: 1, active: true, merchants: 0, drivers: 0 },
  { code: 'BANYUURIP', name: 'Banyuurip', wave: 1, active: true, merchants: 0, drivers: 0 },
  { code: 'BAYAN', name: 'Bayan', wave: 1, active: true, merchants: 0, drivers: 0 },
  { code: 'KUTOARJO', name: 'Kutoarjo', wave: 1, active: true, merchants: 0, drivers: 0 },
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

export const INITIAL_SETTLEMENT_BATCHES: SettlementBatchRow[] = [];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];
