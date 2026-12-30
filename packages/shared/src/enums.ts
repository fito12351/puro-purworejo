import { z } from 'zod';

export const UserRoleEnum = z.enum(['BUYER', 'MERCHANT', 'DRIVER', 'ADMIN', 'SUPER_ADMIN']);
export type UserRole = z.infer<typeof UserRoleEnum>;

export const ServiceTypeEnum = z.enum(['PURO_FOOD', 'PURO_MART', 'PURO_KIRIM']);
export type ServiceType = z.infer<typeof ServiceTypeEnum>;

export const FulfillmentTypeEnum = z.enum(['DELIVERY', 'SELF_PICKUP']);
export type FulfillmentType = z.infer<typeof FulfillmentTypeEnum>;

export const PaymentMethodEnum = z.enum([
  'MIDTRANS_QRIS',
  'MIDTRANS_EWALLET',
  'MIDTRANS_VA',
  'COD',
]);
export type PaymentMethod = z.infer<typeof PaymentMethodEnum>;

export const OrderStatusEnum = z.enum([
  'PENDING_PAYMENT',
  'WAITING_MERCHANT',
  'MERCHANT_PREPARING',
  'READY_FOR_PICKUP',
  'SEARCHING_DRIVER',
  'NEEDS_ADMIN_DISPATCH',
  'DRIVER_ASSIGNED',
  'DRIVER_AT_PICKUP',
  'ON_DELIVERY',
  'COMPLETED',
  'CANCELLED',
]);
export type OrderStatus = z.infer<typeof OrderStatusEnum>;

export const SettlementReleaseModeEnum = z.enum([
  'MANUAL_SETTLEMENT_BATCH',
  'INSTANT_RELEASE',
]);
export type SettlementReleaseMode = z.infer<typeof SettlementReleaseModeEnum>;

export const TicketCategoryEnum = z.enum([
  'ORDER_ISSUE',
  'PAYMENT_REFUND',
  'COD_DISPUTE',
  'MERCHANT_ISSUE',
  'DRIVER_ISSUE',
  'ACCOUNT_KYC',
  'OTHER',
]);
export type TicketCategory = z.infer<typeof TicketCategoryEnum>;

export const TicketPriorityEnum = z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']);
export type TicketPriority = z.infer<typeof TicketPriorityEnum>;

export const TicketStatusEnum = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);
export type TicketStatus = z.infer<typeof TicketStatusEnum>;
