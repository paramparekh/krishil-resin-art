import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { fallbackProducts, type Product, type ProductCategory } from "../../data/catalog";

type ApiProduct = Partial<Omit<Product, "price">> & {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number | null;
  pricingMode: "fixed" | "quote";
  active: boolean;
  featured?: boolean;
  stockStatus?: "ready" | "made_to_order" | "out_of_stock";
  leadTimeDays?: number;
  careInstructions?: string;
  imageUrl?: string | null;
  sortOrder?: number;
};

type CatalogResponse = { products?: unknown };

type CatalogContextValue = {
  products: Product[];
  categories: string[];
  loading: boolean;
  usingFallback: boolean;
  error: string | null;
  retry: () => void;
  getProductBySlug: (slug: string | undefined) => Product | undefined;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

function isApiProduct(value: unknown): value is ApiProduct {
  if (!value || typeof value !== "object") return false;
  const product = value as Record<string, unknown>;
  return typeof product.id === "string"
    && typeof product.slug === "string"
    && typeof product.name === "string"
    && typeof product.category === "string"
    && ((product.pricingMode === "fixed" && typeof product.pricePaise === "number")
      || (product.pricingMode === "quote" && product.pricePaise === null))
    && typeof product.active === "boolean";
}

function mergeProduct(server: ApiProduct): Product {
  const fallback = fallbackProducts.find((product) => product.id === server.id || product.slug === server.slug);
  const usefulText = (value: unknown, fallbackValue: string) => typeof value === "string" && value.trim() ? value.trim() : fallbackValue;
  const stockStatus = server.stockStatus ?? fallback?.stockStatus ?? (fallback?.madeToOrder === false ? "ready" : "made_to_order");
  const leadTime = typeof server.leadTimeDays === "number"
    ? stockStatus === "out_of_stock"
      ? "Currently unavailable"
      : stockStatus === "ready"
        ? `Ready for pickup in ${server.leadTimeDays} working ${server.leadTimeDays === 1 ? "day" : "days"}`
        : `${server.leadTimeDays} working ${server.leadTimeDays === 1 ? "day" : "days"}`
    : fallback?.leadTime ?? "Pickup timing confirmed by the owner";
  return {
    id: server.id,
    slug: server.slug,
    name: server.name,
    category: server.category as ProductCategory,
    shortDescription: usefulText(server.shortDescription, fallback?.shortDescription ?? "A handcrafted resin piece from Krishil Resin Art."),
    description: usefulText(server.description, fallback?.description ?? "Handmade in Vadodara and prepared for local pickup."),
    price: server.pricingMode === "quote" || server.pricePaise === null ? null : server.pricePaise / 100,
    suggestedPrice: server.suggestedPrice ?? fallback?.suggestedPrice,
    madeToOrder: stockStatus === "made_to_order",
    leadTime,
    imagePosition: server.imagePosition ?? fallback?.imagePosition ?? "center",
    imageUrl: server.imageUrl ?? fallback?.imageUrl ?? "/resin-art-collection.png",
    badge: stockStatus === "out_of_stock" ? "Unavailable" : stockStatus === "ready" ? "Ready to gift" : server.badge ?? fallback?.badge ?? "Made to order",
    rating: server.rating ?? fallback?.rating ?? 0,
    reviews: server.reviews ?? fallback?.reviews ?? 0,
    details: server.details ?? fallback?.details ?? ["Handmade in Vadodara", "Local pickup", "Owner quality checked"],
    stockStatus,
    careInstructions: usefulText(server.careInstructions, fallback?.careInstructions ?? "Care guidance is confirmed with your order."),
  };
}

export function CatalogProvider({ children }: PropsWithChildren) {
  const [products, setProducts] = useState<Product[]>(fallbackProducts);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    void fetch("/api/catalog", { signal: controller.signal, headers: { accept: "application/json" } })
      .then(async (response) => {
        if (!response.ok) throw new Error("The live collection is temporarily unavailable.");
        const result = await response.json() as CatalogResponse;
        if (!Array.isArray(result.products) || !result.products.every(isApiProduct)) {
          throw new Error("The collection response was not valid.");
        }
        setProducts(result.products.filter((product) => product.active).map(mergeProduct));
        setUsingFallback(false);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setProducts(fallbackProducts);
        setUsingFallback(true);
        setError(caught instanceof Error ? caught.message : "The live collection is temporarily unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [requestVersion]);

  const retry = useCallback(() => setRequestVersion((version) => version + 1), []);
  const value = useMemo<CatalogContextValue>(() => ({
    products,
    categories: [...new Set(products.map((product) => product.category))],
    loading,
    usingFallback,
    error,
    retry,
    getProductBySlug: (slug) => products.find((product) => product.slug === slug),
  }), [error, loading, products, retry, usingFallback]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("useCatalog must be used inside CatalogProvider");
  return context;
}
