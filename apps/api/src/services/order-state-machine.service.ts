import {
  canBuyerCancelOrder,
  canTransitionOrderStatus,
  type OrderStatus,
  type UserRole,
} from '@puro/shared';

export class InvalidStateTransitionError extends Error {
  readonly statusCode = 409;
  readonly code = 'INVALID_STATE_TRANSITION';

  constructor(from: OrderStatus, to: OrderStatus, detail?: string) {
    super(detail ?? `Transisi order dari ${from} ke ${to} tidak diizinkan.`);
  }
}

export function assertOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: UserRole,
): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new InvalidStateTransitionError(from, to);
  }
  if (to === 'CANCELLED' && actor === 'BUYER' && !canBuyerCancelOrder(from)) {
    throw new InvalidStateTransitionError(
      from,
      to,
      'Pesanan sudah diterima UMKM sehingga tidak dapat dibatalkan sepihak oleh pembeli.',
    );
  }
}
