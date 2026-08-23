import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminPage } from "./AdminPage";

const order = {
  reference: "KRA-260823-A1B2",
  customerName: "Aarohi Shah",
  email: "aarohi@example.com",
  phone: "+91 98765 43210",
  status: "received",
  totalPaise: 149900,
  subtotalPaise: 149900,
  paymentMethod: "cash_on_pickup",
  fulfillmentMethod: "vadodara_pickup",
  estimatedReadyAt: null,
  delayMessage: null,
  customerNote: "Please call before pickup.",
  createdAt: "2026-08-23T10:00:00.000Z",
  updatedAt: "2026-08-23T10:00:00.000Z",
  items: [{ productId: "mantra-frame", productName: "Shree Krishna Mantra Frame", quantity: 1, unitPricePaise: 149900, lineTotalPaise: 149900 }],
  history: [{ status: "received", note: "Order created", actorEmail: null, createdAt: "2026-08-23T10:00:00.000Z" }],
};

const quote = {
  reference: "QUOTE-260823-C3D4",
  customerName: "Meera Joshi",
  email: "meera@example.com",
  phone: "+91 99887 76655",
  status: "owner_review",
  quotedPricePaise: null,
  estimatedReadyAt: null,
  customerNote: "Wedding flowers are dried.",
  createdAt: "2026-08-23T09:00:00.000Z",
  updatedAt: "2026-08-23T09:00:00.000Z",
  items: [{ productId: "varmala", productName: "Varmala Preservation Frame", quantity: 1, unitPricePaise: null }],
  history: [{ status: "owner_review", note: "Quote requested", actorEmail: null, createdAt: "2026-08-23T09:00:00.000Z" }],
};

const product = {
  id: "mantra-frame",
  slug: "shree-krishna-mantra-frame",
  name: "Shree Krishna Mantra Frame",
  category: "Devotional",
  shortDescription: "A serene devotional frame.",
  description: "A carefully composed devotional keepsake.",
  pricePaise: 149900,
  pricingMode: "fixed",
  active: true,
  featured: true,
  stockStatus: "made_to_order",
  leadTimeDays: 7,
  careInstructions: "Wipe with a soft dry cloth.",
  sortOrder: 10,
  imageUrl: null,
};

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

function installApi(overrides?: (url: string, init?: RequestInit) => Promise<Response> | undefined) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const overridden = overrides?.(url, init);
    if (overridden) return overridden;
    if (url === "/api/admin/orders") return json({ orders: [order], nextCursor: null });
    if (url === `/api/admin/orders/${order.reference}`) return json({ order });
    if (url === "/api/admin/quotes") return json({ quotes: [quote], nextCursor: null });
    if (url === `/api/admin/quotes/${quote.reference}`) return json({ quote });
    if (url === "/api/admin/products") return json({ products: [product] });
    throw new Error(`Unexpected fetch: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("AdminPage", () => {
  beforeEach(() => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: true });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("loads live order data with same-origin credentials and no demo fixtures", async () => {
    const fetchMock = installApi();
    render(<AdminPage />);

    expect(await screen.findByText("Aarohi Shah")).toBeInTheDocument();
    expect(screen.getByText("KRA-260823-A1B2")).toBeInTheDocument();
    expect(screen.queryByText(/demo workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/preview data/i)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/orders", expect.objectContaining({ credentials: "same-origin" }));
  });

  it("opens full order details and persists a delayed status with date and note", async () => {
    const productionOrder = { ...order, status: "in_production" };
    const delayed = { ...productionOrder, status: "delayed", estimatedReadyAt: "2026-08-30", delayMessage: "Needs two more days", history: [...order.history, { status: "delayed", note: "Needs two more days", actorEmail: "owner@example.com", createdAt: "2026-08-23T12:00:00.000Z" }] };
    const fetchMock = installApi((url, init) => {
      if (url.endsWith("/status") && init?.method === "PATCH") return json({ order: delayed, messageQueued: true });
      if (url === "/api/admin/orders") return json({ orders: [productionOrder], nextCursor: null });
      if (url === `/api/admin/orders/${order.reference}`) return json({ order: productionOrder });
      return undefined;
    });
    render(<AdminPage />);

    fireEvent.click(await screen.findByRole("button", { name: "View order" }));
    const detail = await screen.findByRole("heading", { name: "Aarohi Shah", level: 2 });
    expect(detail).toBeInTheDocument();
    expect(screen.getByText("Shree Krishna Mantra Frame")).toBeInTheDocument();
    expect(screen.getByText("Please call before pickup.", { exact: false })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "delayed" } });
    fireEvent.change(screen.getByLabelText("New expected date (required)"), { target: { value: "2026-08-30" } });
    fireEvent.change(screen.getByLabelText(/Owner note/), { target: { value: "Needs two more days" } });
    fireEvent.click(screen.getByRole("button", { name: /Save update/ }));

    await screen.findByText("KRA-260823-A1B2 updated.");
    const patchCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/status"));
    expect(patchCall?.[1]).toEqual(expect.objectContaining({ method: "PATCH", credentials: "same-origin" }));
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({ status: "delayed", note: "Needs two more days", estimatedReadyAt: "2026-08-30" });
  });

  it("reviews a quote and saves its price, expected date and status", async () => {
    const contacted = { ...quote, status: "contacted", quotedPricePaise: 500000, estimatedReadyAt: "2026-09-20" };
    const fetchMock = installApi((url, init) => {
      if (url === `/api/admin/quotes/${quote.reference}` && init?.method === "PATCH") return json({ quote: contacted, messageQueued: true });
      return undefined;
    });
    render(<AdminPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Quotes/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Review quote" }));
    await screen.findByRole("heading", { name: "Meera Joshi" });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "contacted" } });
    fireEvent.change(screen.getByLabelText("Quoted price (₹)"), { target: { value: "5000" } });
    fireEvent.change(screen.getByLabelText("Expected date"), { target: { value: "2026-09-20" } });
    fireEvent.click(screen.getByRole("button", { name: /Save quote/ }));

    await screen.findByText("QUOTE-260823-C3D4 updated.");
    const patchCall = fetchMock.mock.calls.find(([url], index) => String(url).includes("/quotes/") && fetchMock.mock.calls[index][1]?.method === "PATCH");
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({ status: "contacted", quotedPricePaise: 500000, estimatedReadyAt: "2026-09-20" });
  });

  it("keeps resources independent, offers retry, and disables writes while offline", async () => {
    let orderAttempts = 0;
    installApi((url) => {
      if (url === "/api/admin/orders") {
        orderAttempts += 1;
        return orderAttempts === 1 ? json({ error: "Database temporarily unavailable" }, 503) : json({ orders: [order] });
      }
      return undefined;
    });
    render(<AdminPage />);

    expect(await screen.findByText("Database temporarily unavailable")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Aarohi Shah")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Catalogue/ }));
    const card = await screen.findByText("Shree Krishna Mantra Frame");
    fireEvent.click(within(card.closest("article")!).getByRole("button", { name: /Edit/ }));
    await screen.findByRole("heading", { name: "Shree Krishna Mantra Frame" });
    fireEvent(window, new Event("offline"));
    expect(await screen.findByText(/You are offline/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save product/ })).toBeDisabled();
  });

  it("edits catalogue metadata without sending the immutable product ID", async () => {
    const updated = { ...product, name: "Krishna Mantra Keepsake" };
    const fetchMock = installApi((url, init) => {
      if (url === `/api/admin/products/${product.id}` && init?.method === "PATCH") return json({ product: updated });
      return undefined;
    });
    render(<AdminPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Catalogue/ }));
    fireEvent.click(await screen.findByRole("button", { name: `Edit ${product.name}` }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: updated.name } });
    fireEvent.click(screen.getByRole("button", { name: /Save product/ }));

    await screen.findByText(`${updated.name} saved.`);
    const patchCall = fetchMock.mock.calls.find(([url], index) => String(url).endsWith(`/products/${product.id}`) && fetchMock.mock.calls[index][1]?.method === "PATCH");
    const body = JSON.parse(String(patchCall?.[1]?.body));
    expect(body.name).toBe(updated.name);
    expect(body).not.toHaveProperty("id");
  });
});
