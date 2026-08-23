import type {
  AdminOrder,
  AdminProduct,
  AdminQuote,
  OrderStatusUpdate,
  ProductWrite,
  QuoteUpdate,
} from "./types";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  const payload = await response.json().catch(() => null) as { error?: string | { message?: string }; message?: string } | null;
  if (!response.ok) {
    const apiMessage = typeof payload?.error === "string" ? payload.error : payload?.error?.message;
    throw new AdminApiError(
      apiMessage ?? payload?.message ?? "The owner service could not complete this request.",
      response.status,
    );
  }
  return payload as T;
}

export const adminApi = {
  async listOrders(): Promise<AdminOrder[]> {
    const payload = await request<{ orders: AdminOrder[] }>("/api/admin/orders");
    return payload.orders;
  },

  async getOrder(reference: string): Promise<AdminOrder> {
    const payload = await request<{ order: AdminOrder }>(`/api/admin/orders/${encodeURIComponent(reference)}`);
    return payload.order;
  },

  async updateOrder(reference: string, update: OrderStatusUpdate): Promise<AdminOrder> {
    const payload = await request<{ order: AdminOrder }>(`/api/admin/orders/${encodeURIComponent(reference)}/status`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
    return payload.order;
  },

  async listQuotes(): Promise<AdminQuote[]> {
    const payload = await request<{ quotes: AdminQuote[] }>("/api/admin/quotes");
    return payload.quotes;
  },

  async getQuote(reference: string): Promise<AdminQuote> {
    const payload = await request<{ quote: AdminQuote }>(`/api/admin/quotes/${encodeURIComponent(reference)}`);
    return payload.quote;
  },

  async updateQuote(reference: string, update: QuoteUpdate): Promise<AdminQuote> {
    const payload = await request<{ quote: AdminQuote }>(`/api/admin/quotes/${encodeURIComponent(reference)}`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
    return payload.quote;
  },

  async listProducts(): Promise<AdminProduct[]> {
    const payload = await request<{ products: AdminProduct[] }>("/api/admin/products");
    return payload.products;
  },

  async createProduct(product: ProductWrite): Promise<AdminProduct> {
    const payload = await request<{ product: AdminProduct }>("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(product),
    });
    return payload.product;
  },

  async updateProduct(id: string, product: ProductWrite): Promise<AdminProduct> {
    const { id: _immutableId, ...update } = product;
    const payload = await request<{ product: AdminProduct }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
    return payload.product;
  },

  async uploadProductImage(id: string, file: File): Promise<AdminProduct> {
    const payload = await request<{ product: AdminProduct }>(`/api/admin/products/${encodeURIComponent(id)}/image`, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    return payload.product;
  },
};
