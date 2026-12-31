import type {
  LedgerDirection,
  LedgerEntryType,
  Prisma,
  PrismaClient,
  WalletBucket,
} from '@prisma/client';
import {
  ManualAdminPayoutAdapter,
  type PayoutProvider,
  type PayoutResult,
} from './ledger.service';

interface LockedWalletRow {
  id: string;
  pendingBalanceRp: number;
  availableBalanceRp: number;
  depositBalanceRp: number;
}

/**
 * Production PostgreSQL Double-Entry Immutable Wallet Ledger Service.
 * Menegakkan seluruh aturan keras finansial AGENTS.md §2:
 * - Integer Rupiah ONLY
 * - SELECT ... FOR UPDATE pada baris Wallet di dalam Prisma $transaction
 * - Append-only immutable WalletTransaction dengan idempotencyKey unik
 * - Pemisahan ketat pendingBalanceRp vs availableBalanceRp (tanpa dana talangan)
 */
export class PrismaWalletLedgerService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly payoutProvider: PayoutProvider = new ManualAdminPayoutAdapter(),
  ) {}

  private async appendInTx(
    tx: Prisma.TransactionClient,
    params: {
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
    },
  ): Promise<boolean> {
    if (!Number.isInteger(params.amountRp) || params.amountRp <= 0) {
      throw new Error('amountRp wajib integer Rupiah > 0');
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      select: { id: true },
    });
    if (existing) return false;

    const lockedRows = await tx.$queryRaw<LockedWalletRow[]>`
      SELECT id, "pendingBalanceRp", "availableBalanceRp", "depositBalanceRp"
      FROM "Wallet"
      WHERE id = ${params.walletId}
      FOR UPDATE
    `;
    const wallet = lockedRows[0];
    if (!wallet) {
      throw new Error(`Wallet ${params.walletId} tidak ditemukan`);
    }

    const delta = params.direction === 'CREDIT' ? params.amountRp : -params.amountRp;
    let nextPending = wallet.pendingBalanceRp;
    let nextAvailable = wallet.availableBalanceRp;
    let nextDeposit = wallet.depositBalanceRp;
    let balanceAfterRp = 0;

    if (params.bucket === 'PENDING') {
      nextPending += delta;
      if (nextPending < 0) throw new Error('Saldo Pending tidak mencukupi');
      balanceAfterRp = nextPending;
    } else if (params.bucket === 'AVAILABLE') {
      nextAvailable += delta;
      if (nextAvailable < 0) throw new Error('Saldo Siap Tarik (Available) tidak mencukupi');
      balanceAfterRp = nextAvailable;
    } else {
      nextDeposit += delta;
      if (nextDeposit < 0) throw new Error('Saldo Deposit Driver tidak mencukupi');
      balanceAfterRp = nextDeposit;
    }

    await tx.wallet.update({
      where: { id: params.walletId },
      data: {
        pendingBalanceRp: nextPending,
        availableBalanceRp: nextAvailable,
        depositBalanceRp: nextDeposit,
      },
    });

    await tx.walletTransaction.create({
      data: {
        idempotencyKey: params.idempotencyKey,
        walletId: params.walletId,
        orderId: params.orderId,
        settlementBatchId: params.settlementBatchId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: params.bucket,
        direction: params.direction,
        entryType: params.entryType,
        amountRp: params.amountRp,
        balanceAfterRp,
        description: params.description,
      },
    });

    return true;
  }

  async creditPendingOnOrderCompleted(params: {
    orderId: string;
    merchantWalletId?: string;
    merchantNetEarningRp: number;
    driverWalletId?: string;
    driverNetEarningRp: number;
    instantRelease?: boolean;
  }): Promise<void> {
    const targetBucket: WalletBucket = params.instantRelease ? 'AVAILABLE' : 'PENDING';
    await this.prisma.$transaction(async (tx) => {
      if (params.merchantWalletId && params.merchantNetEarningRp > 0) {
        await this.appendInTx(tx, {
          idempotencyKey: `order:${params.orderId}:merchant:pending`,
          walletId: params.merchantWalletId,
          orderId: params.orderId,
          bucket: targetBucket,
          direction: 'CREDIT',
          entryType: 'ORDER_EARNING_PENDING',
          amountRp: params.merchantNetEarningRp,
          description: `Pendapatan order ${params.orderId} (${
            params.instantRelease ? 'rilis instan' : 'menunggu kliring Midtrans H+1–H+2 hari kerja'
          })`,
        });
      }
      if (params.driverWalletId && params.driverNetEarningRp > 0) {
        await this.appendInTx(tx, {
          idempotencyKey: `order:${params.orderId}:driver:pending`,
          walletId: params.driverWalletId,
          orderId: params.orderId,
          bucket: targetBucket,
          direction: 'CREDIT',
          entryType: 'ORDER_EARNING_PENDING',
          amountRp: params.driverNetEarningRp,
          description: `Ongkir bersih order ${params.orderId} (${
            params.instantRelease ? 'rilis instan' : 'menunggu kliring Midtrans H+1–H+2 hari kerja'
          })`,
        });
      }
    });
  }

  async releaseSettlementBatch(params: {
    settlementBatchId: string;
    releases: ReadonlyArray<{ walletId: string; amountRp: number }>;
  }): Promise<number> {
    let releasedCount = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const item of params.releases) {
        if (item.amountRp <= 0) continue;
        const debited = await this.appendInTx(tx, {
          idempotencyKey: `settlement:${params.settlementBatchId}:wallet:${item.walletId}:debit`,
          walletId: item.walletId,
          settlementBatchId: params.settlementBatchId,
          bucket: 'PENDING',
          direction: 'DEBIT',
          entryType: 'SETTLEMENT_RELEASE',
          amountRp: item.amountRp,
          description: `Pelepasan kliring Midtrans batch ${params.settlementBatchId}`,
        });
        if (debited) {
          await this.appendInTx(tx, {
            idempotencyKey: `settlement:${params.settlementBatchId}:wallet:${item.walletId}:credit`,
            walletId: item.walletId,
            settlementBatchId: params.settlementBatchId,
            bucket: 'AVAILABLE',
            direction: 'CREDIT',
            entryType: 'SETTLEMENT_RELEASE',
            amountRp: item.amountRp,
            description: `Dana siap tarik dari batch settlement ${params.settlementBatchId}`,
          });
          releasedCount += 1;
        }
      }
    });
    return releasedCount;
  }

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
      throw new Error(
        `Minimal penarikan saldo adalah Rp${params.minWithdrawRp.toLocaleString('id-ID')}`,
      );
    }

    const held = await this.prisma.$transaction(async (tx) =>
      this.appendInTx(tx, {
        idempotencyKey: `withdraw:${params.withdrawRequestId}:hold`,
        walletId: params.walletId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: 'AVAILABLE',
        direction: 'DEBIT',
        entryType: 'WITHDRAW_HOLD',
        amountRp: params.amountRp,
        description: `Pengajuan tarik saldo ${params.withdrawCode} ke ${params.bankCode}`,
      }),
    );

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

  async rejectWithdrawReversal(params: {
    withdrawRequestId: string;
    walletId: string;
    amountRp: number;
    reason: string;
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.appendInTx(tx, {
        idempotencyKey: `withdraw:${params.withdrawRequestId}:reversal`,
        walletId: params.walletId,
        withdrawRequestId: params.withdrawRequestId,
        bucket: 'AVAILABLE',
        direction: 'CREDIT',
        entryType: 'WITHDRAW_REJECTED_REVERSAL',
        amountRp: params.amountRp,
        description: `Pengembalian saldo tarik dana ditolak: ${params.reason}`,
      });
    });
  }

  async deductCodCommissionFromDeposit(params: {
    orderId: string;
    driverWalletId: string;
    platformDeductionRp: number;
  }): Promise<void> {
    if (params.platformDeductionRp <= 0) return;
    await this.prisma.$transaction(async (tx) => {
      await this.appendInTx(tx, {
        idempotencyKey: `order:${params.orderId}:driver:cod_deduct`,
        walletId: params.driverWalletId,
        orderId: params.orderId,
        bucket: 'DEPOSIT',
        direction: 'DEBIT',
        entryType: 'COD_COMMISSION_DEDUCTION',
        amountRp: params.platformDeductionRp,
        description: `Potongan komisi & biaya layanan COD order ${params.orderId}`,
      });
    });
  }

  async topUpDriverDeposit(params: {
    topUpId: string;
    driverWalletId: string;
    amountRp: number;
    source: 'QRIS' | 'VA' | 'AVAILABLE';
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (params.source === 'AVAILABLE') {
        const debited = await this.appendInTx(tx, {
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

      await this.appendInTx(tx, {
        idempotencyKey: `topup:${params.topUpId}:credit_deposit`,
        walletId: params.driverWalletId,
        bucket: 'DEPOSIT',
        direction: 'CREDIT',
        entryType: 'DRIVER_DEPOSIT_TOPUP',
        amountRp: params.amountRp,
        description: `Top-Up Deposit COD via ${params.source}`,
      });
    });
  }
}
