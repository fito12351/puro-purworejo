import { z } from 'zod';
import {
  FulfillmentTypeEnum,
  PaymentMethodEnum,
  ServiceTypeEnum,
  TicketCategoryEnum,
  TicketPriorityEnum,
  UserRoleEnum,
} from './enums';

export const LoginEmailSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

export const RegisterSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(9).max(20).optional(),
  role: UserRoleEnum.default('BUYER'),
  merchantName: z.string().trim().min(2).max(120).optional(),
  merchantAddress: z.string().trim().min(5).max(300).optional(),
  vehicleBrand: z.string().trim().min(2).max(80).optional(),
  vehiclePlate: z.string().trim().min(4).max(20).optional(),
  vehicleColor: z.string().trim().min(2).max(40).optional(),
});

export const GoogleAuthSchema = z.object({
  idToken: z.string().min(10).optional(),
  email: z.string().trim().email().optional(),
  fullName: z.string().trim().min(2).max(100).optional(),
  role: UserRoleEnum.default('BUYER'),
});

export const CreateProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  categoryName: z.string().trim().min(2).max(60).default('Makanan Berat'),
  description: z.string().trim().max(500).optional(),
  priceRp: z.number().int().min(500).max(50_000_000),
  imageUrl: z.string().url().optional(),
});

export const UpdateProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  categoryName: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(500).optional(),
  priceRp: z.number().int().min(500).max(50_000_000).optional(),
  isAvailable: z.boolean().optional(),
});

export const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const DriverLocationUpdateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  orderId: z.string().min(1).optional(),
  driverId: z.string().min(1).optional(),
});

export const RouteRequestSchema = z.object({
  pickup: CoordinateSchema,
  dropoff: CoordinateSchema,
});

export const PricingQuoteSchema = z.object({
  serviceType: ServiceTypeEnum,
  fulfillmentType: FulfillmentTypeEnum,
  itemsSubtotalRp: z.number().int().min(0),
  pickup: CoordinateSchema,
  dropoff: CoordinateSchema.optional(),
});

export const CreateOrderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
  variantIds: z.array(z.string()).default([]),
  notes: z.string().max(200).optional(),
});

export const CreateOrderSchema = z.object({
  serviceType: ServiceTypeEnum,
  fulfillmentType: FulfillmentTypeEnum,
  paymentMethod: PaymentMethodEnum,
  merchantId: z.string().min(1).optional(),
  items: z.array(CreateOrderItemSchema).optional(),
  pickupAddress: z.string().min(5).max(300).optional(),
  pickupContactName: z.string().min(2).max(100).optional(),
  pickupContactPhone: z.string().min(9).max(20).optional(),
  pickup: CoordinateSchema.optional(),
  dropoffAddress: z.string().min(5).max(300).optional(),
  dropoffNotes: z.string().max(200).optional(),
  dropoffContactName: z.string().min(2).max(100).optional(),
  dropoffContactPhone: z.string().min(9).max(20).optional(),
  dropoff: CoordinateSchema.optional(),
  packageDescription: z.string().min(3).max(250).optional(),
  packageWeightKg: z.number().positive().max(20).optional(),
});

export const WithdrawRequestSchema = z.object({
  amountRp: z.number().int().positive(),
});

export const PublicDeleteAccountRequestSchema = z.object({
  identifier: z.string().trim().min(5).max(160),
  role: UserRoleEnum.default('BUYER'),
  reason: z.string().trim().max(500).optional(),
});

export const ChatPhotoScopeEnum = z.enum(['ORDER_CHAT', 'SUPPORT_CHAT']);
export const ChatPhotoMimeTypeEnum = z.enum(['image/jpeg', 'image/png', 'image/webp']);

export const UploadChatPhotoSchema = z.object({
  scope: ChatPhotoScopeEnum.default('ORDER_CHAT'),
  mimeType: ChatPhotoMimeTypeEnum,
  base64Data: z.string().min(32).max(2_400_000),
});

export const SafeMediaUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(
    (val) =>
      val.startsWith('https://') ||
      val.startsWith('http://localhost') ||
      val.startsWith('http://127.0.0.1') ||
      val.startsWith('/v1/media/chat/'),
    'URL media tidak valid',
  );

export const CreateSupportTicketSchema = z.object({
  orderId: z.string().min(1).optional(),
  category: TicketCategoryEnum,
  priority: TicketPriorityEnum.default('NORMAL'),
  subject: z.string().min(4).max(120),
  description: z.string().min(10).max(2000),
  evidencePhotoUrls: z.array(SafeMediaUrlSchema).max(5).default([]),
  imageUrl: SafeMediaUrlSchema.optional(),
});
