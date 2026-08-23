import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { CartProvider, useCart } from "./CartContext";

const wrapper = ({ children }: PropsWithChildren) => <CartProvider>{children}</CartProvider>;

describe("CartProvider", () => {
  beforeEach(() => localStorage.clear());

  it("adds fixed and quote items and totals only known prices", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => {
      result.current.addItem({ productId: "bookmark", name: "Bookmark", unitPricePaise: 29900, pricingMode: "fixed", quantity: 2 });
      result.current.addItem({ productId: "varmala", name: "Varmala Frame", unitPricePaise: 0, pricingMode: "quote" });
    });
    expect(result.current.itemCount).toBe(3);
    expect(result.current.subtotalPaise).toBe(59800);
    expect(result.current.hasQuoteItems).toBe(true);
  });

  it("updates quantity and removes an item at zero", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => result.current.addItem({ id: "line", productId: "bookmark", name: "Bookmark", unitPricePaise: 29900, pricingMode: "fixed" }));
    act(() => result.current.setQuantity("line", 4));
    expect(result.current.items[0]?.quantity).toBe(4);
    act(() => result.current.setQuantity("line", 0));
    expect(result.current.items).toHaveLength(0);
  });

  it("combines repeated additions of the same catalogue product", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => {
      result.current.addItem({ productId: "bookmark", name: "Bookmark", unitPricePaise: 29900, pricingMode: "fixed" });
      result.current.addItem({ productId: "bookmark", name: "Bookmark", unitPricePaise: 29900, pricingMode: "fixed", quantity: 2 });
    });
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0]?.quantity).toBe(3);
  });
});
