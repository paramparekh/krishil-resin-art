import type { CartItem } from "./types";

// The v2 namespace prevents obsolete cart records from entering the current schema.
export const CART_STORAGE_KEY = "krishil-resin-art:cart:v2";
const MAX_QUANTITY = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(value)));
}

export function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.productId === "string" &&
    typeof value.name === "string" &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    value.quantity <= MAX_QUANTITY &&
    typeof value.unitPricePaise === "number" &&
    Number.isInteger(value.unitPricePaise) &&
    value.unitPricePaise >= 0 &&
    (value.slug === undefined || typeof value.slug === "string") &&
    (value.imageUrl === undefined || typeof value.imageUrl === "string") &&
    (value.imagePosition === undefined || typeof value.imagePosition === "string") &&
    (value.pricingMode === "fixed" || value.pricingMode === "quote")
  );
}

export function readCart(storage: Pick<Storage, "getItem"> | undefined): CartItem[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

export function writeCart(
  storage: Pick<Storage, "setItem"> | undefined,
  items: CartItem[],
): void {
  if (!storage) return;
  try {
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Shopping remains usable when storage is blocked or full.
  }
}
