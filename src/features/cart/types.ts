export type PricingMode = "fixed" | "quote";

export interface CustomizationSnapshot {
  templateId: string;
  templateVersion?: string;
  productType: string;
  selections: Record<string, unknown>;
  previewUrl?: string;
  customerNote?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  slug?: string;
  name: string;
  imageUrl?: string;
  quantity: number;
  unitPricePaise: number;
  pricingMode: PricingMode;
  customization?: CustomizationSnapshot;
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
