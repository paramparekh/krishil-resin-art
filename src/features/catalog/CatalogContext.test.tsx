import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogProvider, useCatalog } from "./CatalogContext";

function CatalogueProbe() {
  const { products, usingFallback } = useCatalog();
  return <div><span>{usingFallback ? "fallback" : "live"}</span>{products.map((product) => <b key={product.id}>{product.name}:{product.price}</b>)}</div>;
}

describe("CatalogProvider", () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("uses active API products as the authoritative collection", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ products: [
      { id: "bookmark", slug: "pressed-flower-bookmark", name: "Live Bookmark", category: "Keepsakes", pricePaise: 34900, pricingMode: "fixed", active: true },
      { id: "hidden", slug: "hidden", name: "Hidden", category: "Gifting", pricePaise: 10000, pricingMode: "fixed", active: false },
    ] }), { status: 200, headers: { "content-type": "application/json" } }));

    render(<CatalogProvider><CatalogueProbe /></CatalogProvider>);

    await waitFor(() => expect(screen.getByText("Live Bookmark:349")).toBeInTheDocument());
    expect(screen.getByText("live")).toBeInTheDocument();
    expect(screen.queryByText(/Hidden/)).not.toBeInTheDocument();
  });

  it("keeps the preview collection available if the API fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    render(<CatalogProvider><CatalogueProbe /></CatalogProvider>);
    await waitFor(() => expect(screen.getByText("fallback")).toBeInTheDocument());
    expect(screen.getByText(/Pressed Flower Bookmark/)).toBeInTheDocument();
  });
});
