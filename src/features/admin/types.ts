export const ORDER_STATUSES = [
  "received",
  "confirmed",
  "in_production",
  "delayed",
  "ready_for_pickup",
  "completed",
  "cancelled",
] as const;

export const QUOTE_STATUSES = ["owner_review", "contacted", "accepted", "declined"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type PricingMode = "fixed" | "quote";

export interface AdminItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPricePaise?: number | null;
  lineTotalPaise?: number | null;
}

export interface AdminHistoryEntry {
  status: string;
  note: string | null;
  actorEmail: string | null;
  createdAt: string;
}

export interface AdminOrder {
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  items?: AdminItem[];
  status: OrderStatus;
  subtotalPaise?: number;
  totalPaise: number;
  fulfillmentMethod: string;
  paymentMethod: string;
  customerNote?: string;
  estimatedReadyAt: string | null;
  delayMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  history?: AdminHistoryEntry[];
}

export interface AdminQuote {
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  items: AdminItem[];
  status: QuoteStatus;
  customerNote?: string;
  quotedPricePaise: number | null;
  estimatedReadyAt: string | null;
  createdAt: string;
  updatedAt: string;
  history?: (AdminHistoryEntry & { quotedPricePaise?: number | null; estimatedReadyAt?: string | null })[];
}

export type StockStatus = "ready" | "made_to_order" | "out_of_stock";

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  pricePaise: number | null;
  pricingMode: PricingMode;
  active: boolean;
  featured: boolean;
  stockStatus: StockStatus;
  leadTimeDays: number;
  careInstructions: string;
  sortOrder: number;
  imageUrl: string | null;
}

export interface OrderStatusUpdate {
  status: OrderStatus;
  note?: string;
  estimatedReadyAt?: string;
}

export interface QuoteUpdate {
  status: QuoteStatus;
  quotedPricePaise?: number | null;
  estimatedReadyAt?: string | null;
  note?: string;
}

export type ProductWrite = Omit<AdminProduct, "imageUrl">;
