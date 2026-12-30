import { randomUUID } from 'node:crypto';

export type WalletBucket = 'PENDING' | 'AVAILABLE' | 'DEPOSIT';
export type LedgerDirection = 'CREDIT' | 'DEBIT';
export type LedgerEntryType =
  | 'ORDER_EARNING_PENDING'
  | 'SETTLEMENT_RELEASE'
  | 'PLATFORM_FEE_REVENUE'
  | 'COD_COMMISSION_DEDUCTION'
  | 'DRIVER_DEPOSIT_TOPUP'
  | 'WITHDRAW_HOLD'
  | 'WITHDRAW_COMPLETED'
  | 'WITHDRAW_REJECTED_REVERSAL'
  | 'ORDER_REFUND'
  | 'ADMIN_ADJUSTMENT';

export interface WalletRecord {
  id: string;
  ownerType: 'MERCHANT' | 'DRIVER' | 'PLATFORM';
  pendingBalanceRp: number;
  availableBalanceRp: number;
  depositBalanceRp: number;
}

export interface WalletLedgerEntry {
  id: string;
  idempotencyKey: string;
  walletId: string;
  orderId?: string;
  settlementBatchId?: string;
  withdrawRequestId?: string;
  bucket: WalletBucket;
  direction: LedgerDirection;
  entryType: LedgerEntryType;
  amountRp: number;
  balanceAfterRp: number;
  description: string;
  createdAt: Date;
}

export interface PayoutResult {
  adapter: 'MANUAL_ADMIN' | 'MIDTRANS_IRIS';
  status: 'QUEUED_FOR_ADMIN' | 'PROCESSING' | 'COMPLETED';
  externalRef?: string;
}

/** Strategy / Adapter interface sesuai AGENTS.md (MVP Manual -> Fase 2 Midtrans IRIS) */
export interface PayoutProvider {
  readonly adapterName: 'MANUAL_ADMIN' | 'MIDTRANS_IRIS';
  dispatchPayout(params: {
    withdrawCode: string;
    amountRp: number;
    bankCode: string;
    bankAccountNumber: string;
    bankAccountName: string;
  }): Promise<PayoutResult>;
}

export class ManualAdminPayoutAdapter implements PayoutProvider {
  readonly adapterName = 'MANUAL_ADMIN' as const;

  async dispatchPayout(): Promise<PayoutResult> {
    return {
      adapter: 'MANUAL_ADMIN',
      status: 'QUEUED_FOR_ADMIN',
    };
  }
}

export class MidtransIrisPayoutAdapter implements PayoutProvider {
  readonly adapterName = 'MIDTRANS_IRIS' as const;

  async dispatchPayout(): Promise<PayoutResult> {
    throw new Error(
      'MidtransIrisPayoutAdapter disiapkan untuk Fase 2 setelah aktivasi akun IRIS badan usaha.',
    );
  }
}

/**
 * Immutable Double-Entry Wallet Ledger Service.
 * Menegakkan seluruh aturan keras finansial di AGENTS.md:
 * - Integer Rupiah ONLY
 * - Append-only wallet_transactions (tidak pernah UPDATE/DELETE entri lama)
 * - Idempotency key unik mencegah double-credit & double-withdraw
 * - Pemisahan ketat pendingBalanceRp (H+1-H+2 kliring Midtrans) vs availableBalanceRp
 */
export class WalletLedgerService {
  private readonly wallets = new Map<string, WalletRecord>();
  private readonly entries: WalletLedgerEntry[] = [];
  private readonly idempotencyKeys = new Set<string>();

  constructor(private readonly payoutProvider: PayoutProvider = new ManualAdminPayoutAdapter()) {}

  ensureWallet(wallet: WalletRecord): WalletRecord {
    const existing = this.wallets.get(wallet.id);
    if (existing) return existing;
    const copy: WalletRecord = { ...wallet };
    this.wallets.set(copy.id, copy);
    return copy;
  }

  getWallet(walletId: string): WalletRecord {
    const w = this.wallets.get(walletId);
    if (!w) throw new Error(`Wallet ${walletId} tidak ditemukan`);
    return { ...w };
  }

  getLedgerEntries(walletId?: string): readonly WalletLedgerEntry[] {
    return walletId ? this.entries.filter((e) => e.walletId === walletId) : [...this.entries];
  }

  private appendEntry(params: {
    idempotencyKey: string;
    walletId: string;
    bucket: WalletBucket;
    direction: LedgerDirection;
    entryType: LedgerEntryType;
    amountRp: number;
    description: string;
    orderId?: string;
    settlementBatchId?: string;
    withdrawRequestId?: string;
  }): WalletLedgerEntry | null {
    if (!Number.isInteger(params.amountRp) || params.amountRp <= 0) {
      throw new Error('amountRp wajib integer Rupiah > 0');
    }
    if (this.idempotencyKeys.has(params.idempotencyKey)) {
      return null; // Idempotent no-op
    }

    const wallet = this.wallets.get(params.walletId);
    if (!wallet) throw new Error(`Wallet ${params.walletId} tidak ditemukan`);

    const delta = params.direction === 'CREDIT' ? params.amountRp : -params.amountRp;

    let nextBalance = 0;
    if (params.bucket === 'PENDING') {
      nextBalance = wallet.pendingBalanceRp + delta;
      if (nextBalance < 0) throw new Error('Saldo Pending tidak mencukupi');
      wallet.pendingBalanceRp = nextBalance;
    } else if (params.bucket === 'AVAILABLE') {
      nextBalance = wallet.availableBalanceRp + delta;
      if (nextBalance < 0) throw new Error('Saldo Siap Tarik (Available) tidak mencukupi');
      wallet.availableBalanceRp = nextBalance;
    } else {
      nextBalance = wallet.depositBalanceRp + delta;
      if (nextBalance < 0) throw new Error('Saldo Deposit Driver tidak mencukupi');
      wallet.depositBalanceRp = nextBalance;
    }

    const entry: WalletLedgerEntry = {
      id: randomUUID(),
      idempotencyKey: params.idempotencyKey,
      walletId: params.walletId,
      orderId: params.orderId,
      settlementBatchId: params.settlementBatchId,
      withdrawRequestId: params.withdrawRequestId,
      bucket: params.bucket,
      direction: params.direction,
      entryType: params.entryType,
      amountRp: params.amountRp,
      balanceAfterRp: nextBalance,
      description: params.description,
      createdAt: new Date(),
    };

    this.idempotencyKeys.add(params.idempotencyKey);
    this.entries.push(entry);
    return entry;
  }

  /** Saat order Non-Tunai COMPLETED -> masuk PENDING dulu (tanpa dana talangan) */
  creditPendingOnOrderCompleted(params: {
    orderId: string;
    merchantWalletId?: string;
    merchantNetEarningRp: number;
    driverWalletId?: string;
    driverNetEarningRp: number;
  }): void {
    if (params.merchantWalletId && params.merchantNetEarningRp > 0) {
      this.appendEntry({
        idempotencyKey: `order:${params.orderId}:merchant:pending`,
        walletId: params.merchantWalletId,
        orderId: params.orderId,
        bucket: 'PENDING',
        direction: 'CREDIT',
        entryType: 'ORDER_EARNING_PENDING',
        amountRp: params.merchantNetEarningRp,
        description: `Pendapatan order ${params.orderId} (menunggu kliring Midtrans H+1–H+2 hari kerja)`,
      });
    }

    if (params.driverWalletId && params.driverNetEarningRp > 0) {
      this.appendEntry({
        idempotencyKey: `order:${params.orderId}:driver:pending`,
        walletId: params.driverWalletId,
        orderId: params.orderId,
        bucket: 'PENDING',
        direction: 'CREDIT',
        entryType: 'ORDER_EARNING_PENDING',
        amountRp: params.driverNetEarningRp,
        description: `Ongkir bersih order ${params.orderId} (menunggu kliring Midtrans H+1–H+2 hari kerja)`,
      });
    }
  }

  /** Saat Admin konfirmasi SettlementBatch Midtrans -> pindah atomik PENDING -> AVAILABLE */
  releaseSettlementBatch(params: {
    settlementBatchId: string;
    releases: ReadonlyArray<{ walletId: string; amountRp: number }>;
  }): void {
    for (const item of params.releases) {
      if (item.amountRp <= 0) continue;
      const debitKey = `settlement:${params.settlementBatchId}:wallet:${item.walletId}:debit`;
      const creditKey = `settlement:${params.settlementBatchId}:wallet:${item.walletId}:credit`;

      const debited = this.appendEntry({
        idempotencyKey: debitKey,
        walletId: item.walletId,
        settlementBatchId: params.settlementBatchId,
        bucket: 'PENDING',
        direction: 'DEBIT',
        entryType: 'SETTLEMENT_RELEASE',
        amountRp: item.amountRp,
        description: `Pelepasan kliring Midtrans batch ${params.settlementBatchId}`,
      });

      if (debited) {
        this.appendEntry({
          idempotencyKey: creditKey,
          walletId: item.walletId,
          settlementBatchId: params.settlementBatchId,
          bucket: 'AVAILABLE',
          direction: 'CREDIT',
          entryType: 'SETTLEMENT_RELEASE',
          amountRp: item.amountRp,
          description: `Dana siap tarik dari batch settlement ${params.settlementBatchId}`,
        });
      }
    }
  }

  /** Penarikan saldo HANYA boleh memotong AVAILABLE (tidak pernah PENDING!) */
  async requestWithdraw(params: {
    withdrawRequestId: string;
    withdrawCode: string;
    walletId: string;
    amountRp: number;
    minWithdrawRp: number;
    bankCode: string;
    bankAccountNumber: string;
    bankAccountName: string;
  }): Promise<PayoutResult> {
    if (params.amountRp < params.minWithdrawRp) {
      throw new Error(`Minimal penarikan saldo adalah Rp${params.minWithdrawRp.toLocaleString('id-ID')}`);
    }

    const held = this.appendEntry({
      idempotencyKey: `withdraw:${params.withdrawRequestId}:hold`,
      walletId: params.walletId,
      withdrawRequestId: params.withdrawRequestId,
      bucket: 'AVAILABLE',
      direction: 'DEBIT',
      entryType: 'WITHDRAW_HOLD',
      amountRp: params.amountRp,
      description: `Pengajuan tarik saldo ${params.withdrawCode} ke ${params.bankCode}`,
    });

    if (!held) {
      return { adapter: this.payoutProvider.adapterName, status: 'QUEUED_FOR_ADMIN' };
    }

    return this.payoutProvider.dispatchPayout({
      withdrawCode: params.withdrawCode,
      amountRp: params.amountRp,
      bankCode: params.bankCode,
      bankAccountNumber: params.bankAccountNumber,
      bankAccountName: params.bankAccountName,
    });
  }

  /** Reversal jika transfer withdraw ditolak / nomor rekening salah */
  rejectWithdrawReversal(params: {
    withdrawRequestId: string;
    walletId: string;
    amountRp: number;
    reason: string;
  }): void {
    this.appendEntry({
      idempotencyKey: `withdraw:${params.withdrawRequestId}:reversal`,
      walletId: params.walletId,
      withdrawRequestId: params.withdrawRequestId,
      bucket: 'AVAILABLE',
      direction: 'CREDIT',
      entryType: 'WITHDRAW_REJECTED_REVERSAL',
      amountRp: params.amountRp,
      description: `Pengembalian saldo tarik dana ditolak: ${params.reason}`,
    });
  }

  /** Potongan biaya platform untuk order COD diambil dari Deposit Driver */
  deductCodCommissionFromDeposit(params: {
    orderId: string;
    driverWalletId: string;
    platformDeductionRp: number;
  }): void {
    this.appendEntry({
      idempotencyKey: `order:${params.orderId}:driver:cod_deduct`,
      walletId: params.driverWalletId,
      orderId: params.orderId,
      bucket: 'DEPOSIT',
      direction: 'DEBIT',
      entryType: 'COD_COMMISSION_DEDUCTION',
      amountRp: params.platformDeductionRp,
      description: `Potongan komisi & biaya layanan COD order ${params.orderId}`,
    });
  }

  /** Top-Up Deposit COD Driver (via Midtrans atau transfer atomik dari Available) */
  topUpDriverDeposit(params: {
    topUpId: string;
    driverWalletId: string;
    amountRp: number;
    source: 'QRIS' | 'VA' | 'AVAILABLE';
  }): void {
    if (params.source === 'AVAILABLE') {
      const debited = this.appendEntry({
        idempotencyKey: `topup:${params.topUpId}:from_available`,
        walletId: params.driverWalletId,
        bucket: 'AVAILABLE',
        direction: 'DEBIT',
        entryType: 'DRIVER_DEPOSIT_TOPUP',
        amountRp: params.amountRp,
        description: `Transfer saldo siap tarik ke Deposit COD (${params.topUpId})`,
      });
      if (!debited) return;
    }

    this.appendEntry({
      idempotencyKey: `topup:${params.topUpId}:credit_deposit`,
      walletId: params.driverWalletId,
      bucket: 'DEPOSIT',
      direction: 'CREDIT',
      entryType: 'DRIVER_DEPOSIT_TOPUP',
      amountRp: params.amountRp,
      description: `Top-Up Deposit COD via ${params.source}`,
    });
  }
}
