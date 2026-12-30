import { z } from 'zod';
import {
  FulfillmentTypeEnum,
  PaymentMethodEnum,
  ServiceTypeEnum,
  TicketCategoryEnum,
  TicketPriorityEnum,
} from './enums';

export const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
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
  amountRp: z.number().int().min(20000),
});

export const CreateSupportTicketSchema = z.object({
  orderId: z.string().min(1).optional(),
  category: TicketCategoryEnum,
  priority: TicketPriorityEnum.default('NORMAL'),
  subject: z.string().min(4).max(120),
  description: z.string().min(10).max(2000),
  evidencePhotoUrls: z.array(z.string().url()).max(5).default([]),
});
