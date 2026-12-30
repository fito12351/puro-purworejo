import type { OrderStatus } from './enums';

/** Matriks transisi sah State Machine Order Puro */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ['WAITING_MERCHANT', 'SEARCHING_DRIVER', 'CANCELLED'],
  WAITING_MERCHANT: ['MERCHANT_PREPARING', 'CANCELLED'],
  MERCHANT_PREPARING: ['READY_FOR_PICKUP', 'SEARCHING_DRIVER', 'CANCELLED'],
  READY_FOR_PICKUP: ['SEARCHING_DRIVER', 'DRIVER_ASSIGNED', 'COMPLETED', 'CANCELLED'],
  SEARCHING_DRIVER: ['DRIVER_ASSIGNED', 'NEEDS_ADMIN_DISPATCH', 'CANCELLED'],
  NEEDS_ADMIN_DISPATCH: ['DRIVER_ASSIGNED', 'CANCELLED'],
  DRIVER_ASSIGNED: ['DRIVER_AT_PICKUP', 'CANCELLED'],
  DRIVER_AT_PICKUP: ['ON_DELIVERY', 'CANCELLED'],
  ON_DELIVERY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

/**
 * Sesuai aturan PRD & AGENTS.md:
 * Pembeli TIDAK BOLEH membatalkan sepihak setelah Merchant klik Terima (MERCHANT_PREPARING).
 */
export function canBuyerCancelOrder(status: OrderStatus): boolean {
  return status === 'PENDING_PAYMENT' || status === 'WAITING_MERCHANT';
}
