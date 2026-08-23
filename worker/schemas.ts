import { z } from "zod";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format");
const optionalNoteSchema = z.string().trim().max(500).optional().default("");

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().regex(/^(?:\+91[ -]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
}).strict();

export const lineItemSchema = z.object({
  productId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(20),
}).strict();

export const createOrderSchema = z.object({
  customer: customerSchema,
  items: z.array(lineItemSchema).min(1).max(30),
  fulfillmentMethod: z.literal("vadodara_pickup"),
  paymentMethod: z.literal("cash_on_pickup"),
  note: optionalNoteSchema,
  turnstileToken: z.string().min(1).max(4096).optional(),
}).strict();

export const createQuoteSchema = z.object({
  customer: customerSchema,
  items: z.array(lineItemSchema).min(1).max(20),
  note: optionalNoteSchema,
  turnstileToken: z.string().min(1).max(4096).optional(),
}).strict();

export const orderStatuses = ["received", "confirmed", "in_production", "delayed", "ready_for_pickup", "completed", "cancelled"] as const;
export const orderStatusSchema = z.enum(orderStatuses);

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
  note: z.string().trim().max(500).optional().default(""),
  estimatedReadyAt: dateSchema.nullable().optional(),
}).strict().superRefine((value, context) => {
  if (value.status === "delayed" && (!value.estimatedReadyAt || value.note.length < 10)) {
    context.addIssue({ code: "custom", message: "Delayed orders require a new ready date and a note of at least 10 characters." });
  }
});

export const quoteStatuses = ["owner_review", "contacted", "accepted", "declined"] as const;
export const quoteStatusSchema = z.enum(quoteStatuses);

export const updateQuoteSchema = z.object({
  status: quoteStatusSchema.optional(),
  quotedPricePaise: z.number().int().min(0).max(100_000_000).nullable().optional(),
  estimatedReadyAt: dateSchema.nullable().optional(),
  note: z.string().trim().max(500).optional().default(""),
}).strict().superRefine((value, context) => {
  if (value.status === undefined && value.quotedPricePaise === undefined && value.estimatedReadyAt === undefined && !value.note) {
    context.addIssue({ code: "custom", message: "Provide at least one quote update." });
  }
});

export const stockStatusSchema = z.enum(["ready", "made_to_order", "out_of_stock"]);
const editableProductFields = {
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  shortDescription: z.string().trim().max(240),
  description: z.string().trim().max(4000),
  pricePaise: z.number().int().min(0).max(100_000_000).nullable(),
  pricingMode: z.enum(["fixed", "quote"]),
  active: z.boolean(),
  featured: z.boolean(),
  stockStatus: stockStatusSchema,
  leadTimeDays: z.number().int().min(0).max(365),
  careInstructions: z.string().trim().max(2000),
  sortOrder: z.number().int().min(0).max(1_000_000),
};

export const createProductSchema = z.object({
  id: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  ...editableProductFields,
  shortDescription: editableProductFields.shortDescription.default(""),
  description: editableProductFields.description.default(""),
  active: editableProductFields.active.default(true),
  featured: editableProductFields.featured.default(false),
  stockStatus: editableProductFields.stockStatus.default("made_to_order"),
  leadTimeDays: editableProductFields.leadTimeDays.default(7),
  careInstructions: editableProductFields.careInstructions.default(""),
  sortOrder: editableProductFields.sortOrder.default(0),
}).strict().superRefine(validateProductPricing);

export const updateProductSchema = z.object(editableProductFields).partial().strict().superRefine((value, context) => {
  if (Object.keys(value).length === 0) context.addIssue({ code: "custom", message: "Provide at least one product update." });
  if (value.pricingMode !== undefined && value.pricePaise !== undefined) validateProductPricing(value as { pricingMode: "fixed" | "quote"; pricePaise: number | null }, context);
});

function validateProductPricing(value: { pricingMode: "fixed" | "quote"; pricePaise: number | null }, context: z.RefinementCtx) {
  if (value.pricingMode === "fixed" && value.pricePaise === null) context.addIssue({ code: "custom", message: "Fixed-price products require a price." });
  if (value.pricingMode === "quote" && value.pricePaise !== null) context.addIssue({ code: "custom", message: "Quote-only products cannot have a fixed price." });
}

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
