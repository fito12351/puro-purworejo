import { DEFAULT_SYSTEM_CONFIG, type SystemConfig } from './config';
import type { FulfillmentType, ServiceType } from './enums';

export interface OrderPricingInput {
  serviceType: ServiceType;
  fulfillmentType: FulfillmentType;
  itemsSubtotalRp: number;
  distanceMeters: number;
  discountRp?: number;
  /** Opsional: override ongkir jika sudah dihitung terpisah */
  deliveryFeeOverrideRp?: number;
  config?: SystemConfig;
}

export interface OrderPricingBreakdown {
  itemsSubtotalRp: number;
  deliveryFeeRp: number;
  buyerPlatformFeeRp: number;
  discountRp: number;
  grandTotalRp: number;
  merchantCommissionRp: number;
  driverCommissionRp: number;
  merchantNetEarningRp: number;
  driverNetEarningRp: number;
  platformNetRevenueRp: number;
}

/**
 * Hitung ongkir Integer Rupiah bulat berdasarkan jarak rute (meter).
 * 0 -> baseDeliveryDistanceM: baseDeliveryFeeRp.
 * Kelebihan jarak dibulatkan per 500m ke atas agar adil bagi pembeli & driver.
 */
export function calculateDeliveryFeeRp(
  distanceMeters: number,
  config: SystemConfig = DEFAULT_SYSTEM_CONFIG,
): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new Error('distanceMeters harus bernilai >= 0');
  }
  if (distanceMeters > config.maxDeliveryDistanceM) {
    throw new Error(
      `Jarak antar melebihi batas maksimal ${config.maxDeliveryDistanceM / 1000} km`,
    );
  }
  if (distanceMeters <= config.baseDeliveryDistanceM) {
    return config.baseDeliveryFeeRp;
  }

  const extraMeters = distanceMeters - config.baseDeliveryDistanceM;
  const extraHalfKmSteps = Math.ceil(extraMeters / 500);
  const extraFee = Math.round((extraHalfKmSteps * config.perKmDeliveryFeeRp) / 2);
  // Bulatkan ke kelipatan Rp500 terdekat agar rapi di transaksi tunai/COD
  return Math.ceil((config.baseDeliveryFeeRp + extraFee) / 500) * 500;
}

/**
 * Hitung pembagian rupiah (Integer ONLY — ZERO float error).
 * Seluruh potongan menggunakan basis points (bps): 500 bps = 5%, 1000 bps = 10%.
 */
export function calculateOrderBreakdown(input: OrderPricingInput): OrderPricingBreakdown {
  const cfg = input.config ?? DEFAULT_SYSTEM_CONFIG;

  if (!Number.isInteger(input.itemsSubtotalRp) || input.itemsSubtotalRp < 0) {
    throw new Error('itemsSubtotalRp wajib integer Rupiah >= 0');
  }

  const discountRp = input.discountRp ?? 0;
  if (!Number.isInteger(discountRp) || discountRp < 0) {
    throw new Error('discountRp wajib integer Rupiah >= 0');
  }

  const isSelfPickup = input.fulfillmentType === 'SELF_PICKUP';
  if (input.serviceType === 'PURO_KIRIM' && isSelfPickup) {
    throw new Error('PuroKirim wajib menggunakan fulfillment DELIVERY');
  }

  if (
    input.deliveryFeeOverrideRp !== undefined &&
    (!Number.isInteger(input.deliveryFeeOverrideRp) || input.deliveryFeeOverrideRp < 0)
  ) {
    throw new Error('deliveryFeeOverrideRp wajib integer Rupiah >= 0');
  }

  const deliveryFeeRp = isSelfPickup
    ? 0
    : (input.deliveryFeeOverrideRp ?? calculateDeliveryFeeRp(input.distanceMeters, cfg));

  const buyerPlatformFeeRp = isSelfPickup
    ? cfg.buyerFeeSelfPickupRp
    : cfg.buyerFeeDeliveryRp;

  const grossBeforeDiscountRp = input.itemsSubtotalRp + deliveryFeeRp + buyerPlatformFeeRp;
  const effectiveDiscountRp = Math.min(discountRp, grossBeforeDiscountRp);
  const grandTotalRp = grossBeforeDiscountRp - effectiveDiscountRp;

  // Komisi UMKM hanya berlaku untuk PuroFood / PuroMart (bukan PuroKirim)
  const merchantCommissionRp =
    input.serviceType === 'PURO_KIRIM'
      ? 0
      : Math.round((input.itemsSubtotalRp * cfg.merchantCommissionBps) / 10_000);

  const driverCommissionRp = isSelfPickup
    ? 0
    : Math.round((deliveryFeeRp * cfg.driverCommissionBps) / 10_000);

  const merchantNetEarningRp =
    input.serviceType === 'PURO_KIRIM' ? 0 : input.itemsSubtotalRp - merchantCommissionRp;
  const driverNetEarningRp = isSelfPickup ? 0 : deliveryFeeRp - driverCommissionRp;
  const platformNetRevenueRp =
    merchantCommissionRp + driverCommissionRp + buyerPlatformFeeRp - effectiveDiscountRp;

  return {
    itemsSubtotalRp: input.itemsSubtotalRp,
    deliveryFeeRp,
    buyerPlatformFeeRp,
    discountRp: effectiveDiscountRp,
    grandTotalRp,
    merchantCommissionRp,
    driverCommissionRp,
    merchantNetEarningRp,
    driverNetEarningRp,
    platformNetRevenueRp,
  };
}

/** Validasi eligibilitas pembayaran Tunai (COD) */
export function canUseCod(params: {
  fulfillmentType: FulfillmentType;
  grandTotalRp: number;
  phoneVerified: boolean;
  codBlocked: boolean;
  config?: SystemConfig;
}): { allowed: boolean; reason?: string } {
  const cfg = params.config ?? DEFAULT_SYSTEM_CONFIG;

  if (params.fulfillmentType === 'SELF_PICKUP') {
    return { allowed: false, reason: 'Self-Pickup wajib menggunakan pembayaran Non-Tunai.' };
  }
  if (params.codBlocked) {
    return {
      allowed: false,
      reason: 'Fitur COD dinonaktifkan pada akun ini karena riwayat pembatalan sepihak.',
    };
  }
  if (!params.phoneVerified) {
    return {
      allowed: false,
      reason: 'Verifikasi nomor WhatsApp terlebih dahulu untuk mengaktifkan pembayaran COD.',
    };
  }
  if (params.grandTotalRp > cfg.maxCodAmountRp) {
    return {
      allowed: false,
      reason: `Pembayaran COD maksimal Rp${cfg.maxCodAmountRp.toLocaleString('id-ID')}.`,
    };
  }
  return { allowed: true };
}
