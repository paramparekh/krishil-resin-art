export type PricingMode = "fixed" | "quote";

export interface CartItem {
  id: string;
  productId: string;
  slug?: string;
  name: string;
  imageUrl?: string;
  imagePosition?: string;
  quantity: number;
  unitPricePaise: number;
  pricingMode: PricingMode;
}

export type CartItemInput = Omit<CartItem, "id" | "quantity"> & {
  id?: string;
  quantity?: number;
};

export interface CartState {
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  hasQuoteItems: boolean;
}
