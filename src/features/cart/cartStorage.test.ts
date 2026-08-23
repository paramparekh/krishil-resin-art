import { describe, expect, it, vi } from "vitest";
import { CART_STORAGE_KEY, normalizeQuantity, readCart, writeCart } from "./cartStorage";
import type { CartItem } from "./types";

const validItem: CartItem = {
  id: "item-1",
  productId: "bookmark",
  name: "Pressed Flower Bookmark",
  imagePosition: "20% center",
  quantity: 2,
  unitPricePaise: 29900,
  pricingMode: "fixed",
};

describe("cart storage", () => {
  it("restores only valid cart items", () => {
    const storage = { getItem: vi.fn(() => JSON.stringify([validItem, { id: "broken" }, { ...validItem, imagePosition: 42 }])) };
    expect(readCart(storage)).toEqual([validItem]);
  });

  it("fails closed for corrupt persisted data", () => {
    expect(readCart({ getItem: () => "not-json" })).toEqual([]);
    expect(readCart({ getItem: () => JSON.stringify({ items: [] }) })).toEqual([]);
  });

  it("persists the versioned cart payload", () => {
    const setItem = vi.fn();
    writeCart({ setItem }, [validItem]);
    expect(setItem).toHaveBeenCalledWith(CART_STORAGE_KEY, JSON.stringify([validItem]));
  });

  it("keeps quantities within the production-safe range", () => {
    expect(normalizeQuantity(-5)).toBe(1);
    expect(normalizeQuantity(2.8)).toBe(2);
    expect(normalizeQuantity(200)).toBe(20);
  });
});
