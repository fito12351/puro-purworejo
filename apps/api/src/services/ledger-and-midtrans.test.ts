import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ManualAdminPayoutAdapter, WalletLedgerService } from './ledger.service';
import {
  matchesMidtransOrderAmount,
  verifyMidtransSignature,
  verifyMidtransSignatureAny,
} from './midtrans.service';
import { assertOrderTransition } from './order-state-machine.service';
import { extractVerificationCodeFromWaText } from './reverse-wa.service';

describe('WalletLedgerService (Zero-Tolerance Financial Rules)', () => {
  it('mencatat hak UMKM & Driver ke PENDING terlebih dahulu, lalu melepas ke AVAILABLE lewat SettlementBatch', async () => {
    const ledger = new WalletLedgerService(new ManualAdminPayoutAdapter());
    ledger.ensureWallet({
      id: 'w-merchant-siti',
      ownerType: 'MERCHANT',
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 0,
    });
    ledger.ensureWallet({
      id: 'w-driver-budi',
      ownerType: 'DRIVER',
      pendingBalanceRp: 0,
      availableBalanceRp: 0,
      depositBalanceRp: 25_000,
    });

    // 1. Order COMPLETED -> masuk PENDING (BUKAN AVAILABLE!)
    ledger.creditPendingOnOrderCompleted({
      orderId: 'ord-001',
      merchantWalletId: 'w-merchant-siti',
      merchantNetEarningRp: 28_500,
      driverWalletId: 'w-driver-budi',
      driverNetEarningRp: 7_200,
    });

    // Idempotency check: panggil 2x tidak boleh mengkredit dobel!
    ledger.creditPendingOnOrderCompleted({
      orderId: 'ord-001',
      merchantWalletId: 'w-merchant-siti',
      merchantNetEarningRp: 28_500,
      driverWalletId: 'w-driver-budi',
      driverNetEarningRp: 7_200,
    });

    expect(ledger.getWallet('w-merchant-siti').pendingBalanceRp).toBe(28_500);
    expect(ledger.getWallet('w-merchant-siti').availableBalanceRp).toBe(0);

    // 2. Coba withdraw sebelum dana Midtrans cair -> WAJIB DITOLAK!
    await expect(
      ledger.requestWithdraw({
        withdrawRequestId: 'wd-fail',
        withdrawCode: 'WD-FAIL',
        walletId: 'w-merchant-siti',
        amountRp: 28_500,
        minWithdrawRp: 20_000,
        bankCode: 'BRI',
        bankAccountNumber: '31200188912',
        bankAccountName: 'Siti Aminah',
      }),
    ).rejects.toThrow();

    // 3. Admin konfirmasi SettlementBatch Midtrans (H+1-H+2 hari kerja) -> PENDING -> AVAILABLE
    ledger.releaseSettlementBatch({
      settlementBatchId: 'STL-001',
      releases: [
        { walletId: 'w-merchant-siti', amountRp: 28_500 },
        { walletId: 'w-driver-budi', amountRp: 7_200 },
      ],
    });

    expect(ledger.getWallet('w-merchant-siti').pendingBalanceRp).toBe(0);
    expect(ledger.getWallet('w-merchant-siti').availableBalanceRp).toBe(28_500);
    expect(ledger.getWallet('w-driver-budi').availableBalanceRp).toBe(7_200);

    // 4. Withdraw dari AVAILABLE berhasil & mengunci saldo
    const payout = await ledger.requestWithdraw({
      withdrawRequestId: 'wd-001',
      withdrawCode: 'WD-001',
      walletId: 'w-merchant-siti',
      amountRp: 28_500,
      minWithdrawRp: 20_000,
      bankCode: 'BRI',
      bankAccountNumber: '31200188912',
      bankAccountName: 'Siti Aminah',
    });

    expect(payout.status).toBe('QUEUED_FOR_ADMIN');
    expect(ledger.getWallet('w-merchant-siti').availableBalanceRp).toBe(0);
    // Double-entry ledger tercatat append-only (1 credit pending + 1 debit pending + 1 credit avail + 1 withdraw hold)
    expect(ledger.getLedgerEntries('w-merchant-siti')).toHaveLength(4);
  });
});

describe('Midtrans SHA-512, Reverse WA Rp0 & Order State Machine', () => {
  it('memverifikasi signature SHA-512 Midtrans dengan ketat', () => {
    const serverKey = 'SB-Mid-server-secret-123';
    const sig = createHash('sha512')
      .update(`PURO-00120040000.00${serverKey}`)
      .digest('hex');

    expect(
      verifyMidtransSignature(
        {
          order_id: 'PURO-001',
          status_code: '200',
          gross_amount: '40000.00',
          signature_key: sig,
          transaction_status: 'settlement',
        },
        serverKey,
      ),
    ).toBe(true);

    expect(
      verifyMidtransSignature(
        {
          order_id: 'PURO-001',
          status_code: '200',
          gross_amount: '40000.00',
          signature_key: 'palsu',
          transaction_status: 'settlement',
        },
        serverKey,
      ),
    ).toBe(false);

    // Midtrans Multiple Server Keys: webhook ditandatangani dengan dedicated Signature Secret Key
    const webhookSecret = 'test-webhook-secret-key-01';
    const webhookSig = createHash('sha512')
      .update(`PURO-00220025000.00${webhookSecret}`)
      .digest('hex');
    expect(
      verifyMidtransSignatureAny(
        {
          order_id: 'PURO-002',
          status_code: '200',
          gross_amount: '25000.00',
          signature_key: webhookSig,
          transaction_status: 'settlement',
        },
        [webhookSecret, serverKey],
      ),
    ).toBe(true);

    // Midtrans Customer Imposed Fee: original_amount cocok & gross_amount >= original_amount
    expect(
      matchesMidtransOrderAmount(
        {
          gross_amount: '20919.00',
          metadata: {
            extra_info: {
              gross_amount_info: {
                original_amount: '20500',
                gross_amount: '20919',
                customer_imposed_payment_fee: '419',
              },
            },
          },
        },
        20500,
      ),
    ).toBe(true);
    // Tolak underpayment meski ada metadata palsu
    expect(
      matchesMidtransOrderAmount(
        {
          gross_amount: '15000.00',
          metadata: { extra_info: { gross_amount_info: { original_amount: '20500' } } },
        },
        20500,
      ),
    ).toBe(false);
  });

  it('mengekstrak kode Reverse WA Verification Rp0 dan mengunci pembatalan pembeli', () => {
    expect(extractVerificationCodeFromWaText('VERIFIKASI PURO-48291')).toBe('PURO-48291');
    expect(() => assertOrderTransition('MERCHANT_PREPARING', 'CANCELLED', 'BUYER')).toThrow();
    expect(() => assertOrderTransition('MERCHANT_PREPARING', 'CANCELLED', 'ADMIN')).not.toThrow();
  });
});
