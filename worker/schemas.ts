import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().regex(/^(?:\+91[ -]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
}).strict();

const customizationSchema = z.object({
  templateId: z.string().min(1).max(100),
  templateVersion: z.string().max(40).optional(),
  productType: z.string().min(1).max(80),
  selections: z.record(z.string(), z.unknown()),
  previewUrl: z.string().max(2_000).optional(),
  customerNote: z.string().max(500).optional(),
}).strict();

export const lineItemSchema = z.object({
  productId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(20),
  pricingMode: z.enum(["fixed", "quote"]),
  customization: customizationSchema.optional(),
}).strict();

export const createOrderSchema = z.object({
  customer: customerSchema,
  items: z.array(lineItemSchema).min(1).max(30),
  fulfillmentMethod: z.literal("vadodara_pickup"),
  paymentMethod: z.enum(["cash_on_pickup", "online_pending"]),
  note: z.string().trim().max(500).optional().default(""),
}).strict();

export const createQuoteSchema = z.object({
  customer: customerSchema,
  items: z.array(lineItemSchema).min(1).max(20),
  note: z.string().trim().max(500).optional().default(""),
}).strict();

export const delayOrderSchema = z.object({
  estimatedReadyAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  message: z.string().trim().min(10).max(240),
}).strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
