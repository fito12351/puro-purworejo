import { z } from 'zod';
import { SettlementReleaseModeEnum } from './enums';

export const SystemConfigSchema = z.object({
  merchantCommissionBps: z.number().int().min(0).max(3000),   // 500 bps = 5%
  driverCommissionBps: z.number().int().min(0).max(2000),     // 1000 bps = 10%
  buyerFeeDeliveryRp: z.number().int().min(0),                // Rp2.000
  buyerFeeSelfPickupRp: z.number().int().min(0),              // Rp1.000
  baseDeliveryFeeRp: z.number().int().min(0),                 // Rp6.000 (2 km pertama)
  baseDeliveryDistanceM: z.number().int().min(500),           // 2.000 m
  perKmDeliveryFeeRp: z.number().int().min(0),                // Rp2.500 / km
  maxDeliveryDistanceM: z.number().int().min(1000),           // 12.000 m
  maxCodAmountRp: z.number().int().min(0),                    // Rp50.000
  minDriverDepositCodRp: z.number().int().min(0),             // Rp10.000
  minWithdrawAmountRp: z.number().int().min(10000),           // Rp20.000
  offerTimeoutSeconds: z.number().int().min(15).max(60),      // 30 detik
  maxOfferAttempts: z.number().int().min(1).max(15),          // 5 kandidat
  settlementReleaseMode: SettlementReleaseModeEnum,
});

export type SystemConfig = z.infer<typeof SystemConfigSchema>;

/** Nilai default Puro (dapat diubah sewaktu-waktu lewat Web Admin) */
export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  merchantCommissionBps: 500,
  driverCommissionBps: 1000,
  buyerFeeDeliveryRp: 2000,
  buyerFeeSelfPickupRp: 1000,
  baseDeliveryFeeRp: 6000,
  baseDeliveryDistanceM: 2000,
  perKmDeliveryFeeRp: 2500,
  maxDeliveryDistanceM: 12000,
  maxCodAmountRp: 50000,
  minDriverDepositCodRp: 10000,
  minWithdrawAmountRp: 20000,
  offerTimeoutSeconds: 30,
  maxOfferAttempts: 5,
  settlementReleaseMode: 'MANUAL_SETTLEMENT_BATCH',
};

/** 4 Kecamatan Wave 1 Launch Day (Koridor Inti Purworejo - Kutoarjo) */
export const WAVE_1_PURWOREJO_ZONES = [
  { code: 'PWR_KOTA', name: 'Kecamatan Purworejo', wave: 1, isActive: true },
  { code: 'BANYUURIP', name: 'Kecamatan Banyuurip', wave: 1, isActive: true },
  { code: 'BAYAN', name: 'Kecamatan Bayan', wave: 1, isActive: true },
  { code: 'KUTOARJO', name: 'Kecamatan Kutoarjo', wave: 1, isActive: true },
] as const;
