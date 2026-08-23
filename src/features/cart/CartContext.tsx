import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { CART_STORAGE_KEY, normalizeQuantity, readCart, writeCart } from "./cartStorage";
import type { CartItem, CartItemInput, CartState } from "./types";

interface CartContextValue extends CartState {
  addItem: (item: CartItemInput) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function CartProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<CartItem[]>(() =>
    readCart(typeof window === "undefined" ? undefined : window.localStorage),
  );

  useEffect(() => {
    writeCart(window.localStorage, items);
  }, [items]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) setItems(readCart(window.localStorage));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const addItem = useCallback((input: CartItemInput) => {
    const quantity = normalizeQuantity(input.quantity ?? 1);
    setItems((current) => {
      const existing = current.find((item) =>
        input.id
          ? item.id === input.id
          : item.productId === input.productId && item.pricingMode === input.pricingMode,
      );
      if (existing) {
        return current.map((item) =>
          item.id === existing.id
            ? { ...item, quantity: normalizeQuantity(item.quantity + quantity) }
            : item,
        );
      }
      return [...current, { ...input, id: input.id ?? makeId(), quantity }];
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((current) => current.filter((item) => item.id !== id));
      return;
    }
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, quantity: normalizeQuantity(quantity) } : item,
      ),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const fixedItems = items.filter((item) => item.pricingMode === "fixed");
    return {
      items,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotalPaise: fixedItems.reduce(
        (sum, item) => sum + item.unitPricePaise * item.quantity,
        0,
      ),
      hasQuoteItems: items.some((item) => item.pricingMode === "quote"),
      addItem,
      removeItem,
      setQuantity,
      clearCart,
    };
  }, [addItem, clearCart, items, removeItem, setQuantity]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
