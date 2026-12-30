import type {
  FulfillmentType,
  OrderPricingBreakdown,
  OrderStatus,
  PaymentMethod,
  ServiceType,
  SystemConfig,
} from './index';

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message?: string };
}

export interface ApiOrderDto {
  id: string;
  code: string;
  buyerName: string;
  merchantId?: string;
  merchantName: string;
  driverId?: string;
  driverName?: string;
  serviceType: ServiceType;
  fulfillmentType: FulfillmentType;
  paymentMethod: PaymentMethod;
  paymentStatus: 'PENDING' | 'PAID' | 'COD_DUE' | 'REFUNDED';
  status: OrderStatus;
  itemsSummary: string;
  pickupAddress: string;
  dropoffAddress: string;
  distanceMeters: number;
  breakdown: OrderPricingBreakdown;
  pickupPin?: string;
  createdAt: string;
}

export interface ApiWalletDto {
  id: string;
  ownerType: 'MERCHANT' | 'DRIVER' | 'PLATFORM';
  pendingBalanceRp: number;
  availableBalanceRp: number;
  depositBalanceRp: number;
}

export interface ApiWalletLedgerDto {
  id: string;
  bucket: 'PENDING' | 'AVAILABLE' | 'DEPOSIT';
  direction: 'CREDIT' | 'DEBIT';
  entryType: string;
  amountRp: number;
  balanceAfterRp: number;
  description: string;
  createdAt: string;
}

export interface ApiAdminDashboardDto {
  ordersToday: number;
  gmvTodayRp: number;
  platformRevenueRp: number;
  onlineDrivers: number;
  openMerchants: number;
  needsDispatchCount: number;
  pendingKycCount: number;
  pendingWithdrawCount: number;
  openTicketsCount: number;
  totalPendingRp: number;
  totalAvailableRp: number;
}

export interface PuroApiClientOptions {
  baseUrl: string;
  getToken?: () => string | null;
  timeoutMs?: number;
}

/**
 * Single Source of Truth API Client untuk Buyer App, PuroMitra, PuroDriver, & Web Admin.
 * Menggunakan fetch standar (kompatibel Next.js & React Native Expo) dengan timeout aman.
 */
export function createPuroApiClient(options: PuroApiClientOptions) {
  const base = options.baseUrl.replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? 4500;

  async function request<T>(
    path: string,
    init: {
      method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
      body?: unknown;
      idempotencyKey?: string;
    } = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = options.getToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey;

    try {
      const res = await fetch(`${base}${path}`, {
        method: init.method ?? 'GET',
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        signal: controller.signal,
      });

      const json = (await res.json()) as ApiEnvelope<T>;
      if (!res.ok || !json.success || json.data === undefined) {
        throw new Error(json.error?.message ?? json.error?.code ?? `HTTP ${res.status}`);
      }
      return json.data;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    health: () =>
      request<{ service: string; region: string; activeZones: string[] }>('/health'),

    // Buyer
    getOrders: () => request<ApiOrderDto[]>('/v1/orders'),
    createOrder: (
      body: {
        serviceType: ServiceType;
        fulfillmentType: FulfillmentType;
        paymentMethod: PaymentMethod;
        merchantId?: string;
        items?: Array<{ productId: string; quantity: number; variantIds?: string[]; notes?: string }>;
        pickupAddress?: string;
        dropoffAddress?: string;
        packageDescription?: string;
      },
      idempotencyKey?: string,
    ) =>
      request<ApiOrderDto & { midtransSnapToken: string | null }>('/v1/orders', {
        method: 'POST',
        body,
        idempotencyKey,
      }),
    requestWaVerify: (userId?: string) =>
      request<{ code: string; waDeepLink: string; prefilledMessage: string }>(
        '/v1/auth/wa-verify/request',
        { method: 'POST', body: { userId } },
      ),
    deleteMyAccount: (userId?: string) =>
      request<{ deleted: boolean; message: string }>('/v1/users/me', {
        method: 'DELETE',
        body: { userId },
      }),

    // Merchant (PuroMitra)
    getMerchantOrders: (merchantId = 'm-1') =>
      request<ApiOrderDto[]>(`/v1/merchant/orders?merchantId=${encodeURIComponent(merchantId)}`),
    toggleMerchantOpen: (isOpen: boolean, merchantId = 'm-1') =>
      request<{ id: string; isOpen: boolean }>('/v1/merchant/profile', {
        method: 'PATCH',
        body: { merchantId, isOpen },
      }),
    acceptMerchantOrder: (orderId: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/accept`, {
        method: 'POST',
      }),
    rejectMerchantOrder: (orderId: string, reason: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/reject`, {
        method: 'POST',
        body: { reason },
      }),
    markMerchantOrderReady: (orderId: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/ready`, {
        method: 'POST',
      }),
    verifyMerchantPickupPin: (orderId: string, pin: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/verify-pickup`, {
        method: 'POST',
        body: { pin },
      }),
    getMerchantWallet: (merchantId = 'm-1') =>
      request<{ wallet: ApiWalletDto; entries: ApiWalletLedgerDto[] }>(
        `/v1/merchant/wallet?merchantId=${encodeURIComponent(merchantId)}`,
      ),
    requestMerchantWithdraw: (amountRp: number, idempotencyKey?: string, merchantId = 'm-1') =>
      request<{ wallet: ApiWalletDto }>('/v1/merchant/wallet/withdraw', {
        method: 'POST',
        body: { merchantId, amountRp },
        idempotencyKey,
      }),

    // Driver (PuroDriver)
    setDriverAvailability: (isOnline: boolean, driverId = 'd-1') =>
      request<{ id: string; isOnline: boolean }>('/v1/driver/availability', {
        method: 'PATCH',
        body: { driverId, isOnline },
      }),
    getDriverWallet: (driverId = 'd-1') =>
      request<{ wallet: ApiWalletDto; entries: ApiWalletLedgerDto[] }>(
        `/v1/driver/wallet?driverId=${encodeURIComponent(driverId)}`,
      ),
    requestDriverWithdraw: (amountRp: number, idempotencyKey?: string, driverId = 'd-1') =>
      request<{ wallet: ApiWalletDto }>('/v1/driver/wallet/withdraw', {
        method: 'POST',
        body: { driverId, amountRp },
        idempotencyKey,
      }),
    topUpDriverDeposit: (
      amountRp: number,
      source: 'QRIS' | 'VA' | 'AVAILABLE',
      idempotencyKey?: string,
      driverId = 'd-1',
    ) =>
      request<{ wallet: ApiWalletDto }>('/v1/driver/wallet/topup-deposit', {
        method: 'POST',
        body: { driverId, amountRp, source },
        idempotencyKey,
      }),

    // Web Admin (Puro Command)
    getAdminDashboard: () => request<ApiAdminDashboardDto>('/v1/admin/dashboard'),
    assignDriverManual: (orderId: string, driverId = 'd-2') =>
      request<ApiOrderDto>(`/v1/admin/orders/${encodeURIComponent(orderId)}/assign-driver`, {
        method: 'POST',
        body: { driverId },
      }),
    forceCancelOrder: (orderId: string, reason: string) =>
      request<ApiOrderDto>(`/v1/admin/orders/${encodeURIComponent(orderId)}/force-cancel`, {
        method: 'POST',
        body: { reason },
      }),
    verifyKyc: (kycId: string, decision: 'APPROVED' | 'REJECTED', reason?: string) =>
      request<{ id: string; status: string }>(`/v1/admin/kyc/${encodeURIComponent(kycId)}/verify`, {
        method: 'POST',
        body: { decision, reason },
      }),
    toggleGeofenceZone: (code: string, active: boolean) =>
      request<{ code: string; active: boolean }>(
        `/v1/admin/geofence-zones/${encodeURIComponent(code)}`,
        { method: 'PATCH', body: { active } },
      ),
    updateSystemConfig: (patch: Partial<SystemConfig>) =>
      request<SystemConfig>('/v1/admin/config', { method: 'PATCH', body: patch }),
    confirmSettlementBatch: (batchId: string) =>
      request<{ batch: { id: string; status: string }; releasedWallets: number }>(
        `/v1/admin/settlements/batches/${encodeURIComponent(batchId)}/confirm`,
        { method: 'POST' },
      ),
    completeWithdraw: (withdrawId: string, transferRef?: string) =>
      request<{ id: string; status: string; transferRef: string }>(
        `/v1/admin/withdraws/${encodeURIComponent(withdrawId)}/complete`,
        { method: 'POST', body: { transferRef } },
      ),
  };
}
