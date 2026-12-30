import { describe, expect, it } from 'vitest';
import {
  calculateDeliveryFeeRp,
  calculateOrderBreakdown,
  canBuyerCancelOrder,
  canTransitionOrderStatus,
  canUseCod,
} from './index';

describe('Puro Pricing & Ledger Split (Integer Rupiah)', () => {
  it('menghitung simulasi konkret Warung Bu Siti (Rp30.000 + ongkir Rp8.000 + fee Rp2.000)', () => {
    const result = calculateOrderBreakdown({
      serviceType: 'PURO_FOOD',
      fulfillmentType: 'DELIVERY',
      itemsSubtotalRp: 30_000,
      distanceMeters: 3000,
      deliveryFeeOverrideRp: 8_000,
    });

    expect(result.grandTotalRp).toBe(40_000);
    expect(result.merchantCommissionRp).toBe(1_500); // 5%
    expect(result.merchantNetEarningRp).toBe(28_500); // 95%
    expect(result.driverCommissionRp).toBe(800); // 10%
    expect(result.driverNetEarningRp).toBe(7_200); // 90%
    expect(result.platformNetRevenueRp).toBe(4_300); // 1500 + 800 + 2000
    // Invarian akuntansi: uang masuk == hak UMKM + hak Driver + hak Platform
    expect(
      result.merchantNetEarningRp + result.driverNetEarningRp + result.platformNetRevenueRp,
    ).toBe(result.grandTotalRp);
  });

  it('menghitung Self-Pickup dengan ongkir Rp0 dan biaya layanan Rp1.000', () => {
    const result = calculateOrderBreakdown({
      serviceType: 'PURO_FOOD',
      fulfillmentType: 'SELF_PICKUP',
      itemsSubtotalRp: 30_000,
      distanceMeters: 0,
    });

    expect(result.deliveryFeeRp).toBe(0);
    expect(result.buyerPlatformFeeRp).toBe(1_000);
    expect(result.grandTotalRp).toBe(31_000);
    expect(result.merchantNetEarningRp).toBe(28_500);
    expect(result.driverNetEarningRp).toBe(0);
    expect(result.platformNetRevenueRp).toBe(2_500);
  });

  it('menghitung PuroKirim tanpa komisi UMKM', () => {
    const result = calculateOrderBreakdown({
      serviceType: 'PURO_KIRIM',
      fulfillmentType: 'DELIVERY',
      itemsSubtotalRp: 0,
      distanceMeters: 4000,
    });

    expect(result.deliveryFeeRp).toBe(11_000); // 6000 + (2km * 2500)
    expect(result.merchantNetEarningRp).toBe(0);
    expect(result.driverNetEarningRp).toBe(9_900); // 90% of 11.000
    expect(result.platformNetRevenueRp).toBe(3_100); // 1.100 + 2.000
  });

  it('menolak jarak antar di atas batas maksimal 12 km', () => {
    expect(() => calculateDeliveryFeeRp(12_500)).toThrow();
  });
});

describe('Puro COD Eligibility & Order State Machine', () => {
  it('mengizinkan COD hanya untuk Delivery <= Rp50.000 dengan WA terverifikasi', () => {
    expect(
      canUseCod({
        fulfillmentType: 'DELIVERY',
        grandTotalRp: 50_000,
        phoneVerified: true,
        codBlocked: false,
      }).allowed,
    ).toBe(true);

    expect(
      canUseCod({
        fulfillmentType: 'DELIVERY',
        grandTotalRp: 55_000,
        phoneVerified: true,
        codBlocked: false,
      }).allowed,
    ).toBe(false);

    expect(
      canUseCod({
        fulfillmentType: 'SELF_PICKUP',
        grandTotalRp: 25_000,
        phoneVerified: true,
        codBlocked: false,
      }).allowed,
    ).toBe(false);
  });

  it('mengunci pembatalan pembeli setelah UMKM klik Terima (MERCHANT_PREPARING)', () => {
    expect(canBuyerCancelOrder('WAITING_MERCHANT')).toBe(true);
    expect(canBuyerCancelOrder('MERCHANT_PREPARING')).toBe(false);
    expect(canTransitionOrderStatus('WAITING_MERCHANT', 'MERCHANT_PREPARING')).toBe(true);
    expect(canTransitionOrderStatus('COMPLETED', 'CANCELLED')).toBe(false);
  });
});
