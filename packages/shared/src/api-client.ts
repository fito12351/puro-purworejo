import type {
  ApiVoiceTokenDto,
  FulfillmentType,
  GeofenceCheckDto,
  LatLng,
  OrderPricingBreakdown,
  OrderStatus,
  PaymentMethod,
  RouteGeometryDto,
  ServiceType,
  SystemConfig,
  TicketCategory,
  TicketPriority,
  UserRole,
} from './index';

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message?: string; details?: unknown };
}

export interface ApiAuthUserDto {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  phoneVerified: boolean;
  roles: UserRole[];
  isReviewerDemo?: boolean;
  merchantId?: string | null;
  driverId?: string | null;
}

export interface ApiAuthSessionDto {
  accessToken: string;
  user: ApiAuthUserDto;
}

export interface ApiMerchantDto {
  id: string;
  name: string;
  owner?: string;
  service: ServiceType;
  category: string;
  tagline: string;
  address: string;
  district: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  isOpen: boolean;
  selfPickup: boolean;
  openHours: string;
  verificationStatus?: string;
  bankCode?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
}

export interface ApiProductDto {
  id: string;
  merchantId: string;
  name: string;
  category: string;
  description: string;
  priceRp: number;
  available: boolean;
  soldToday: number;
  imageUrl?: string | null;
}

export interface ApiDriverDto {
  id: string;
  name: string;
  plate: string;
  vehicle: string;
  phone: string;
  district: string;
  lat: number;
  lng: number;
  isOnline: boolean;
  isBusy: boolean;
  rating: number;
  tripsToday: number;
  verificationStatus?: string;
  bankCode?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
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
  paymentStatus: 'PENDING' | 'PAID' | 'COD_DUE' | 'REFUNDED' | 'EXPIRED' | 'FAILED';
  status: OrderStatus;
  itemsSummary: string;
  pickupAddress: string;
  dropoffAddress: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropoffLat?: number | null;
  dropoffLng?: number | null;
  distanceMeters: number;
  breakdown: OrderPricingBreakdown;
  pickupPin?: string | null;
  midtransSnapToken?: string | null;
  midtransRedirectUrl?: string | null;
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

export interface ApiChatMessageDto {
  id: string;
  orderId: string;
  senderRole: 'BUYER' | 'MERCHANT' | 'DRIVER' | 'ADMIN';
  senderName: string;
  body: string;
  imageUrl?: string | null;
  createdAt: string;
}

export interface ApiUploadedChatPhotoDto {
  id: string;
  url: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  byteSize: number;
}

export interface ApiSupportTicketDto {
  id: string;
  code: string;
  role: string;
  orderId?: string | null;
  orderCode?: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  messages: Array<{
    id: string;
    from: 'USER' | 'CS';
    text: string;
    imageUrl?: string | null;
    time: string;
  }>;
  createdAt: string;
}

export interface ApiGeofenceZoneDto {
  id?: string;
  code: string;
  name: string;
  wave: number;
  active: boolean;
}

export interface ApiKycApplicantDto {
  id: string;
  role: 'UMKM' | 'Driver';
  name: string;
  district: string;
  docs: string;
  nik: string;
  plateOrStore: string;
  bank: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason?: string | null;
}

export interface ApiSettlementBatchDto {
  id: string;
  batchCode: string;
  midtransPayoutRef?: string | null;
  totalGrossRp: number;
  totalNetReceivedRp: number;
  status: 'DRAFT' | 'CONFIRMED' | 'RELEASED';
  createdAt: string;
  releasedAt?: string | null;
}

export interface ApiWithdrawRowDto {
  id: string;
  code: string;
  walletId: string;
  ownerName: string;
  role: 'UMKM' | 'Driver';
  bank: string;
  amountRp: number;
  status: 'REQUESTED' | 'PROCESSING' | 'PAID' | 'COMPLETED' | 'REJECTED';
  transferRef?: string | null;
  createdAt: string;
}

export interface ApiAuditLogDto {
  id: string;
  actor: string;
  module: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface ApiPromoDto {
  id: string;
  code: string;
  title: string;
  subtitle?: string;
  active: boolean;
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
 * Menggunakan fetch standar (kompatibel Next.js & React Native Expo) dengan timeout aman
 * yang tahan cold-start free tier (Render/Koyeb).
 */
export function createPuroApiClient(options: PuroApiClientOptions) {
  const base = options.baseUrl.replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? 20000;

  async function request<T>(
    path: string,
    init: {
      method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
      body?: unknown;
      idempotencyKey?: string;
      timeoutOverrideMs?: number;
    } = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), init.timeoutOverrideMs ?? timeoutMs);

    const headers: Record<string, string> = {};
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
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

      const rawText = await res.text();
      let json: ApiEnvelope<T> | null = null;
      try {
        json = rawText ? (JSON.parse(rawText) as ApiEnvelope<T>) : null;
      } catch {
        json = null;
      }
      if (!res.ok || !json || !json.success || json.data === undefined) {
        throw new Error(
          json?.error?.message ?? json?.error?.code ?? `HTTP ${res.status}`,
        );
      }
      return json.data;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    baseUrl: base,

    health: () =>
      request<{
        service: string;
        mode: string;
        region: string;
        activeZones: string[];
        midtransProduction: boolean;
        timestamp: string;
      }>('/health', { timeoutOverrideMs: 35000 }),

    // Maps & Geofencing (PostGIS + OSRM)
    checkGeofence: (lat: number, lng: number) =>
      request<GeofenceCheckDto>(
        `/v1/geofence/check?lat=${encodeURIComponent(lat.toFixed(6))}&lng=${encodeURIComponent(lng.toFixed(6))}`,
      ),
    getRoutePolyline: (pickup: LatLng, dropoff: LatLng) =>
      request<RouteGeometryDto>('/v1/maps/route', {
        method: 'POST',
        body: { pickup, dropoff },
      }),

    // Auth
    loginEmail: (email: string, password: string) =>
      request<ApiAuthSessionDto>('/v1/auth/login-email', {
        method: 'POST',
        body: { email, password },
      }),
    register: (body: {
      email: string;
      password: string;
      fullName: string;
      phone?: string;
      role?: UserRole;
      merchantName?: string;
      merchantAddress?: string;
      vehicleBrand?: string;
      vehiclePlate?: string;
      vehicleColor?: string;
    }) =>
      request<ApiAuthSessionDto>('/v1/auth/register', {
        method: 'POST',
        body,
      }),
    getGoogleAuthConfig: () =>
      request<{ clientId: string | null; callbackUrl: string }>('/v1/auth/google/config'),
    loginGoogle: (body: { idToken?: string; email?: string; fullName?: string; role?: UserRole }) =>
      request<ApiAuthSessionDto>('/v1/auth/google', {
        method: 'POST',
        body,
      }),
    getMe: () => request<ApiAuthUserDto>('/v1/auth/me'),
    requestWaVerify: (userId?: string) =>
      request<{ code: string; waDeepLink: string; prefilledMessage: string }>(
        '/v1/auth/wa-verify/request',
        { method: 'POST', body: { userId } },
      ),
    simulateWaVerifySandbox: (code: string, phone = '6281234567890') =>
      request<{ verified: boolean; matchedCode: string | null }>('/v1/webhooks/meta-whatsapp', {
        method: 'POST',
        body: { from: phone, text: `VERIFIKASI ${code}` },
      }),
    getWaVerifyStatus: () =>
      request<{ phoneVerified: boolean; phone: string | null }>('/v1/auth/wa-verify/status'),
    deleteMyAccount: () =>
      request<{ deleted: boolean; message: string }>('/v1/users/me', {
        method: 'DELETE',
        body: {},
      }),
    submitPublicDeleteRequest: (body: {
      identifier: string;
      role: UserRole;
      reason?: string;
    }) =>
      request<{ ticketCode: string; status: string; message: string }>(
        '/v1/users/delete-request',
        { method: 'POST', body },
      ),

    // Buyer Catalog & Orders
    getHome: () =>
      request<{
        activeZones: string[];
        promos: ApiPromoDto[];
        merchants: ApiMerchantDto[];
      }>('/v1/home'),
    getMerchants: (params?: { search?: string; category?: string; selfPickupOnly?: boolean }) => {
      const sp = new URLSearchParams();
      if (params?.search) sp.set('search', params.search);
      if (params?.category) sp.set('category', params.category);
      if (params?.selfPickupOnly) sp.set('selfPickupOnly', 'true');
      const qs = sp.toString();
      return request<ApiMerchantDto[]>(`/v1/merchants${qs ? `?${qs}` : ''}`);
    },
    getMerchantDetail: (merchantId: string) =>
      request<{ merchant: ApiMerchantDto; products: ApiProductDto[] }>(
        `/v1/merchants/${encodeURIComponent(merchantId)}`,
      ),
    getPricingQuote: (body: {
      serviceType: ServiceType;
      fulfillmentType: FulfillmentType;
      itemsSubtotalRp: number;
      pickup: { lat: number; lng: number };
      dropoff?: { lat: number; lng: number };
    }) =>
      request<{
        distanceMeters: number;
        breakdown: OrderPricingBreakdown;
        codEligible: boolean;
        codReason: string | null;
      }>('/v1/pricing/quote', { method: 'POST', body }),
    getOrders: () => request<ApiOrderDto[]>('/v1/orders'),
    getOrderDetail: (orderId: string) =>
      request<ApiOrderDto>(`/v1/orders/${encodeURIComponent(orderId)}`),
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
        pickup?: { lat: number; lng: number };
        dropoff?: { lat: number; lng: number };
      },
      idempotencyKey?: string,
    ) =>
      request<ApiOrderDto & { midtransSnapToken: string | null }>('/v1/orders', {
        method: 'POST',
        body,
        idempotencyKey,
      }),
    simulateMidtransSandboxPay: (orderId: string) =>
      request<{ orderId: string; paymentStatus: string; orderStatus: OrderStatus }>(
        `/v1/orders/${encodeURIComponent(orderId)}/sandbox-pay`,
        { method: 'POST', body: {} },
      ),
    syncOrderPaymentStatus: (orderId: string) =>
      request<{
        orderId: string;
        paymentStatus: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'COD_DUE' | 'REFUNDED';
        orderStatus: OrderStatus;
        syncedFromMidtrans?: boolean;
      }>(`/v1/orders/${encodeURIComponent(orderId)}/sync-payment`, {
        method: 'POST',
        body: {},
      }),
    cancelOrder: (orderId: string) =>
      request<ApiOrderDto>(`/v1/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        body: {},
      }),
    getOrderChat: (orderId: string) =>
      request<ApiChatMessageDto[]>(`/v1/orders/${encodeURIComponent(orderId)}/chat`),
    sendOrderChat: (
      orderId: string,
      body: {
        body: string;
        imageUrl?: string;
        senderRole?: 'BUYER' | 'MERCHANT' | 'DRIVER';
        senderName?: string;
      },
    ) =>
      request<ApiChatMessageDto>(`/v1/orders/${encodeURIComponent(orderId)}/chat`, {
        method: 'POST',
        body,
      }),
    uploadChatPhoto: (body: {
      scope: 'ORDER_CHAT' | 'SUPPORT_CHAT';
      mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
      base64Data: string;
    }) =>
      request<ApiUploadedChatPhotoDto>('/v1/uploads/chat-photo', {
        method: 'POST',
        body,
      }),
    getOrderVoiceToken: (
      orderId: string,
      body?: { notifyPeer?: boolean; targetRole?: 'BUYER' | 'DRIVER' | 'MERCHANT' },
    ) =>
      request<ApiVoiceTokenDto>(`/v1/orders/${encodeURIComponent(orderId)}/voice-token`, {
        method: 'POST',
        body: body ?? { notifyPeer: true },
      }),

    // Merchant (PuroMitra)
    getMerchantProfile: (merchantId?: string) =>
      request<ApiMerchantDto>(
        `/v1/merchant/profile${merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ''}`,
      ),
    toggleMerchantOpen: (isOpen: boolean, merchantId?: string) =>
      request<ApiMerchantDto>('/v1/merchant/profile', {
        method: 'PATCH',
        body: { merchantId, isOpen },
      }),
    getMerchantProducts: (merchantId?: string) =>
      request<ApiProductDto[]>(
        `/v1/merchant/products${merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ''}`,
      ),
    createMerchantProduct: (body: {
      merchantId?: string;
      name: string;
      category?: string;
      description?: string;
      priceRp: number;
    }) =>
      request<ApiProductDto>('/v1/merchant/products', {
        method: 'POST',
        body,
      }),
    updateMerchantProduct: (
      productId: string,
      body: { available?: boolean; priceRp?: number; name?: string },
    ) =>
      request<ApiProductDto>(`/v1/merchant/products/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        body,
      }),
    getMerchantOrders: (merchantId?: string) =>
      request<ApiOrderDto[]>(
        `/v1/merchant/orders${merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ''}`,
      ),
    acceptMerchantOrder: (orderId: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/accept`, {
        method: 'POST',
        body: {},
      }),
    rejectMerchantOrder: (orderId: string, reason: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/reject`, {
        method: 'POST',
        body: { reason },
      }),
    markMerchantOrderReady: (orderId: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/ready`, {
        method: 'POST',
        body: {},
      }),
    verifyMerchantPickupPin: (orderId: string, pin: string) =>
      request<ApiOrderDto>(`/v1/merchant/orders/${encodeURIComponent(orderId)}/verify-pickup`, {
        method: 'POST',
        body: { pin },
      }),
    getMerchantWallet: (merchantId?: string) =>
      request<{ wallet: ApiWalletDto; entries: ApiWalletLedgerDto[] }>(
        `/v1/merchant/wallet${merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : ''}`,
      ),
    requestMerchantWithdraw: (amountRp: number, idempotencyKey?: string, merchantId?: string) =>
      request<{ wallet: ApiWalletDto }>('/v1/merchant/wallet/withdraw', {
        method: 'POST',
        body: { merchantId, amountRp },
        idempotencyKey,
      }),

    // Driver (PuroDriver)
    getDriverProfile: (driverId?: string) =>
      request<ApiDriverDto>(
        `/v1/driver/profile${driverId ? `?driverId=${encodeURIComponent(driverId)}` : ''}`,
      ),
    setDriverAvailability: (isOnline: boolean, driverId?: string) =>
      request<ApiDriverDto>('/v1/driver/availability', {
        method: 'PATCH',
        body: { driverId, isOnline },
      }),
    updateDriverLocation: (body: {
      lat: number;
      lng: number;
      orderId?: string;
      driverId?: string;
    }) =>
      request<{
        driverId: string;
        lat: number;
        lng: number;
        updatedAt: string;
      }>('/v1/driver/location', {
        method: 'PATCH',
        body,
      }),
    getDriverOrders: (driverId?: string) =>
      request<{ activeOrders: ApiOrderDto[]; availableOrders: ApiOrderDto[]; completedOrders: ApiOrderDto[] }>(
        `/v1/driver/orders${driverId ? `?driverId=${encodeURIComponent(driverId)}` : ''}`,
      ),
    acceptDriverOrder: (orderId: string) =>
      request<ApiOrderDto>(`/v1/driver/orders/${encodeURIComponent(orderId)}/accept`, {
        method: 'POST',
        body: {},
      }),
    updateDriverOrderStep: (orderId: string, nextStatus: 'DRIVER_AT_PICKUP' | 'ON_DELIVERY') =>
      request<ApiOrderDto>(`/v1/driver/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: { status: nextStatus },
      }),
    completeDriverOrder: (orderId: string, deliveryProofPhotoUrl?: string) =>
      request<{ order: ApiOrderDto; driverWallet: ApiWalletDto }>(
        `/v1/driver/orders/${encodeURIComponent(orderId)}/complete`,
        { method: 'POST', body: { deliveryProofPhotoUrl } },
      ),
    getDriverWallet: (driverId?: string) =>
      request<{ wallet: ApiWalletDto; entries: ApiWalletLedgerDto[] }>(
        `/v1/driver/wallet${driverId ? `?driverId=${encodeURIComponent(driverId)}` : ''}`,
      ),
    requestDriverWithdraw: (amountRp: number, idempotencyKey?: string, driverId?: string) =>
      request<{ wallet: ApiWalletDto }>('/v1/driver/wallet/withdraw', {
        method: 'POST',
        body: { driverId, amountRp },
        idempotencyKey,
      }),
    topUpDriverDeposit: (
      amountRp: number,
      source: 'QRIS' | 'VA' | 'AVAILABLE',
      idempotencyKey?: string,
      driverId?: string,
    ) =>
      request<{ wallet: ApiWalletDto }>('/v1/driver/wallet/topup-deposit', {
        method: 'POST',
        body: { driverId, amountRp, source },
        idempotencyKey,
      }),

    // Support CS
    getSupportTickets: () => request<ApiSupportTicketDto[]>('/v1/support/tickets'),
    createSupportTicket: (body: {
      orderId?: string;
      category: TicketCategory;
      priority?: TicketPriority;
      subject: string;
      description: string;
      evidencePhotoUrls?: string[];
      imageUrl?: string;
    }) =>
      request<ApiSupportTicketDto>('/v1/support/tickets', {
        method: 'POST',
        body,
      }),
    sendSupportMessage: (
      ticketId: string,
      text: string,
      from: 'USER' | 'CS' = 'USER',
      imageUrl?: string,
    ) =>
      request<{
        id: string;
        from: 'USER' | 'CS';
        text: string;
        imageUrl?: string | null;
        time: string;
      }>(`/v1/support/tickets/${encodeURIComponent(ticketId)}/messages`, {
        method: 'POST',
        body: { text, from, imageUrl },
      }),

    // Web Admin (Puro Command)
    getAdminDashboard: () => request<ApiAdminDashboardDto>('/v1/admin/dashboard'),
    getAdminLiveOrders: () => request<ApiOrderDto[]>('/v1/admin/orders/live'),
    getAdminDrivers: () => request<ApiDriverDto[]>('/v1/admin/drivers'),
    getAdminMerchants: () => request<ApiMerchantDto[]>('/v1/admin/merchants'),
    assignDriverManual: (orderId: string, driverId?: string) =>
      request<ApiOrderDto>(`/v1/admin/orders/${encodeURIComponent(orderId)}/assign-driver`, {
        method: 'POST',
        body: { driverId },
      }),
    forceCancelOrder: (orderId: string, reason: string) =>
      request<ApiOrderDto>(`/v1/admin/orders/${encodeURIComponent(orderId)}/force-cancel`, {
        method: 'POST',
        body: { reason },
      }),
    getAdminKyc: () => request<ApiKycApplicantDto[]>('/v1/admin/kyc'),
    getKycPresignedUrl: (objectKey: string) =>
      request<{ url: string; expiresInSec: number }>(
        `/v1/admin/kyc/presign?key=${encodeURIComponent(objectKey)}`,
      ),
    verifyKyc: (kycId: string, decision: 'APPROVED' | 'REJECTED', reason?: string) =>
      request<{ id: string; status: string }>(`/v1/admin/kyc/${encodeURIComponent(kycId)}/verify`, {
        method: 'POST',
        body: { decision, reason },
      }),
    getAdminGeofenceZones: () => request<ApiGeofenceZoneDto[]>('/v1/admin/geofence-zones'),
    toggleGeofenceZone: (code: string, active: boolean) =>
      request<ApiGeofenceZoneDto>(`/v1/admin/geofence-zones/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: { active },
      }),
    getAdminConfig: () => request<SystemConfig>('/v1/admin/config'),
    updateSystemConfig: (patch: Partial<SystemConfig>) =>
      request<SystemConfig>('/v1/admin/config', { method: 'PATCH', body: patch }),
    getAdminSettlementBatches: () =>
      request<ApiSettlementBatchDto[]>('/v1/admin/settlements/batches'),
    confirmSettlementBatch: (batchId: string) =>
      request<{ batch: ApiSettlementBatchDto; releasedWallets: number }>(
        `/v1/admin/settlements/batches/${encodeURIComponent(batchId)}/confirm`,
        { method: 'POST', body: {} },
      ),
    getAdminWithdraws: () => request<ApiWithdrawRowDto[]>('/v1/admin/withdraws'),
    completeWithdraw: (withdrawId: string, transferRef?: string) =>
      request<ApiWithdrawRowDto>(`/v1/admin/withdraws/${encodeURIComponent(withdrawId)}/complete`, {
        method: 'POST',
        body: { transferRef },
      }),
    rejectWithdraw: (withdrawId: string, reason: string) =>
      request<ApiWithdrawRowDto>(`/v1/admin/withdraws/${encodeURIComponent(withdrawId)}/reject`, {
        method: 'POST',
        body: { reason },
      }),
    getAdminAuditLogs: () => request<ApiAuditLogDto[]>('/v1/admin/audit-logs'),
    getAdminPromos: () => request<ApiPromoDto[]>('/v1/admin/promos'),
    toggleAdminPromo: (code: string) =>
      request<ApiPromoDto>(`/v1/admin/promos/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: {},
      }),
  };
}
