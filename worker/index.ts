import { Hono } from "hono";
import { fallbackCatalog, type CatalogRecord } from "./catalog";
import { createOrderSchema, createQuoteSchema, delayOrderSchema } from "./schemas";

interface Env {
  DB?: D1Database;
  ADMIN_API_TOKEN?: string;
}

interface Variables { requestId: string }

const app = new Hono<{ Bindings: Env; Variables: Variables }>();
const MAX_BODY_BYTES = 256_000;

function compactId(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
}

function reference(prefix: "KRA" | "QUOTE"): string {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  return `${prefix}-${date}-${compactId().slice(0, 6)}`;
}

function apiError(message: string, code: string, requestId: string) {
  return { error: { code, message, requestId } };
}

function normalizePhone(phone: string): string {
  return phone.replace(/^\+91[ -]?/, "").replaceAll(" ", "");
}

function canonicalProductId(productId: string): string {
  return productId.startsWith("custom-") ? productId.slice("custom-".length) : productId;
}

const customizationPricing: Record<string, {
  templates: Record<string, { basePaise: number; ownerReview: boolean }>;
  decorations: Record<string, number>;
}> = {
  "mantra-frame": {
    templates: {
      "mantra-arch": { basePaise: 189900, ownerReview: false },
      "mantra-lotus": { basePaise: 229900, ownerReview: true },
    },
    decorations: { "gold-flake": 15000, lotus: 18000, pearl: 22000 },
  },
  "couple-frame": {
    templates: {
      "couple-bloom": { basePaise: 249900, ownerReview: false },
      "couple-story": { basePaise: 299900, ownerReview: true },
    },
    decorations: { "baby-breath": 20000, "rose-petal": 25000, "gold-flake": 15000, pearl: 22000 },
  },
};

function customPrice(item: {
  productId: string;
  customization?: { templateId: string; productType: string; selections: Record<string, unknown> };
}): { pricePaise: number; ownerReview: boolean } | null {
  if (!item.customization) return null;
  const productId = canonicalProductId(item.productId);
  const rules = customizationPricing[productId];
  const template = rules?.templates[item.customization.templateId];
  const snapshot = item.customization.selections;
  if (!rules || !template || item.customization.productType !== productId || snapshot.templateId !== item.customization.templateId || !Array.isArray(snapshot.elements)) return null;
  let pricePaise = template.basePaise;
  let decorationCount = 0;
  for (const element of snapshot.elements) {
    if (typeof element !== "object" || element === null || !("kind" in element) || element.kind !== "decoration") continue;
    if (!("value" in element) || typeof element.value !== "string") return null;
    const surcharge = rules.decorations[element.value];
    if (surcharge === undefined) return null;
    pricePaise += surcharge;
    decorationCount += 1;
  }
  return { pricePaise, ownerReview: template.ownerReview || decorationCount > 3 };
}

async function getCatalog(db?: D1Database): Promise<CatalogRecord[]> {
  if (!db) return fallbackCatalog;
  try {
    const result = await db.prepare(
      "SELECT id, slug, name, category, price_paise AS pricePaise, pricing_mode AS pricingMode, active FROM product_catalog WHERE active = 1 ORDER BY sort_order, name",
    ).all<Omit<CatalogRecord, "active"> & { active: number }>();
    return result.results.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      pricePaise: row.pricePaise,
      pricingMode: row.pricingMode,
      active: row.active === 1,
    }));
  } catch {
    return fallbackCatalog;
  }
}

function idempotencyKey(request: Request): string | null {
  const key = request.headers.get("idempotency-key")?.trim();
  return key && /^[A-Za-z0-9:_-]{8,128}$/.test(key) ? key : null;
}

function adminAuthorized(request: Request, env: Env): boolean {
  if (!env.ADMIN_API_TOKEN) return false;
  return request.headers.get("authorization") === `Bearer ${env.ADMIN_API_TOKEN}`;
}

app.use("/api/*", async (context, next) => {
  const requestId = context.req.header("cf-ray") ?? crypto.randomUUID();
  context.set("requestId", requestId);
  const declaredLength = Number(context.req.header("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return context.json(apiError("Request is too large.", "PAYLOAD_TOO_LARGE", requestId), 413);
  await next();
  context.header("cache-control", "no-store");
  context.header("x-request-id", requestId);
  context.header("x-content-type-options", "nosniff");
});

app.get("/api/health", (context) => context.json({
  status: "ok",
  service: "krishil-resin-art",
  databaseConfigured: Boolean(context.env.DB),
  time: new Date().toISOString(),
}));

app.get("/api/catalog", async (context) => {
  const products = await getCatalog(context.env.DB);
  return context.json({ products });
});

app.post("/api/orders", async (context) => {
  const requestId = context.get("requestId");
  if (!context.env.DB) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const key = idempotencyKey(context.req.raw);
  if (!key) return context.json(apiError("A valid Idempotency-Key header is required.", "INVALID_IDEMPOTENCY_KEY", requestId), 400);

  let input: unknown;
  try { input = await context.req.json(); }
  catch { return context.json(apiError("Request body must be valid JSON.", "INVALID_JSON", requestId), 400); }
  const parsed = createOrderSchema.safeParse(input);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid order.", "VALIDATION_ERROR", requestId), 422);
  if (parsed.data.paymentMethod === "online_pending") return context.json(apiError("Online payment is not enabled yet. Choose cash on pickup.", "PAYMENT_METHOD_UNAVAILABLE", requestId), 409);

  const existing = await context.env.DB.prepare("SELECT order_number FROM orders WHERE idempotency_key = ?").bind(key).first<{ order_number: string }>();
  if (existing) return context.json({ reference: existing.order_number, status: "received", replayed: true });

  const catalog = await getCatalog(context.env.DB);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  let subtotalPaise = 0;
  const validatedPrices: number[] = [];
  for (const item of parsed.data.items) {
    const product = byId.get(canonicalProductId(item.productId));
    if (!product || !product.active) return context.json(apiError(`Product ${item.productId} is unavailable.`, "PRODUCT_UNAVAILABLE", requestId), 409);
    if (product.pricingMode !== "fixed" || item.pricingMode !== "fixed" || product.pricePaise === null) {
      return context.json(apiError(`${product.name} requires an owner quote.`, "QUOTE_REQUIRED", requestId), 409);
    }
    const calculatedCustom = item.customization ? customPrice(item) : null;
    if (item.customization && !calculatedCustom) return context.json(apiError(`The saved design for ${product.name} is invalid or outdated.`, "INVALID_CUSTOMIZATION", requestId), 409);
    if (calculatedCustom?.ownerReview) return context.json(apiError(`${product.name} needs owner review before payment.`, "QUOTE_REQUIRED", requestId), 409);
    const unitPricePaise = calculatedCustom?.pricePaise ?? product.pricePaise;
    validatedPrices.push(unitPricePaise);
    subtotalPaise += unitPricePaise * item.quantity;
  }

  const orderId = crypto.randomUUID();
  const orderNumber = reference("KRA");
  const customer = parsed.data.customer;
  const statements: D1PreparedStatement[] = [context.env.DB.prepare(
    `INSERT INTO orders (id, order_number, idempotency_key, customer_name, email, phone, fulfillment_method, payment_method, status, subtotal_paise, total_paise, customer_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?, ?)`,
  ).bind(orderId, orderNumber, key, customer.name, customer.email, normalizePhone(customer.phone), parsed.data.fulfillmentMethod, parsed.data.paymentMethod, subtotalPaise, subtotalPaise, parsed.data.note)];

  for (const [itemIndex, item] of parsed.data.items.entries()) {
    const product = byId.get(canonicalProductId(item.productId))!;
    statements.push(context.env.DB.prepare(
      `INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_paise, customization_json, preview_data_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), orderId, product.id, product.name, item.quantity, validatedPrices[itemIndex], item.customization ? JSON.stringify(item.customization) : null, item.customization?.previewUrl ?? null));
  }
  statements.push(context.env.DB.prepare("INSERT INTO order_status_history (id, order_id, status, note) VALUES (?, ?, 'received', 'Order created through guest checkout')").bind(crypto.randomUUID(), orderId));
  statements.push(context.env.DB.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, 'order.received', ?, ?)").bind(crypto.randomUUID(), orderId, JSON.stringify({ orderNumber })));

  try { await context.env.DB.batch(statements); }
  catch {
    const raced = await context.env.DB.prepare("SELECT order_number FROM orders WHERE idempotency_key = ?").bind(key).first<{ order_number: string }>();
    if (raced) return context.json({ reference: raced.order_number, status: "received", replayed: true });
    return context.json(apiError("The order could not be saved. Please retry safely.", "ORDER_WRITE_FAILED", requestId), 500);
  }
  return context.json({ reference: orderNumber, status: "received", totalPaise: subtotalPaise }, 201);
});

app.post("/api/quotes", async (context) => {
  const requestId = context.get("requestId");
  if (!context.env.DB) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const key = idempotencyKey(context.req.raw);
  if (!key) return context.json(apiError("A valid Idempotency-Key header is required.", "INVALID_IDEMPOTENCY_KEY", requestId), 400);
  let input: unknown;
  try { input = await context.req.json(); }
  catch { return context.json(apiError("Request body must be valid JSON.", "INVALID_JSON", requestId), 400); }
  const parsed = createQuoteSchema.safeParse(input);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid quote request.", "VALIDATION_ERROR", requestId), 422);
  if (!parsed.data.items.some((item) => item.pricingMode === "quote")) return context.json(apiError("This selection can use standard checkout.", "QUOTE_NOT_REQUIRED", requestId), 409);

  const existing = await context.env.DB.prepare("SELECT request_number FROM quote_requests WHERE idempotency_key = ?").bind(key).first<{ request_number: string }>();
  if (existing) return context.json({ reference: existing.request_number, status: "owner_review", replayed: true });
  const catalog = await getCatalog(context.env.DB);
  const known = new Set(catalog.map((product) => product.id));
  if (parsed.data.items.some((item) => !known.has(canonicalProductId(item.productId)))) return context.json(apiError("One or more products are unavailable.", "PRODUCT_UNAVAILABLE", requestId), 409);

  const quoteId = crypto.randomUUID();
  const quoteNumber = reference("QUOTE");
  const productTypes = [...new Set(parsed.data.items.map((item) => item.customization?.productType ?? item.productId))].join(",");
  const customer = parsed.data.customer;
  try {
    await context.env.DB.prepare(
      `INSERT INTO quote_requests (id, request_number, idempotency_key, product_type, customer_name, email, phone, design_json, customer_note, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'owner_review')`,
    ).bind(quoteId, quoteNumber, key, productTypes, customer.name, customer.email, normalizePhone(customer.phone), JSON.stringify(parsed.data.items), parsed.data.note).run();
  } catch {
    const raced = await context.env.DB.prepare("SELECT request_number FROM quote_requests WHERE idempotency_key = ?").bind(key).first<{ request_number: string }>();
    if (raced) return context.json({ reference: raced.request_number, status: "owner_review", replayed: true });
    return context.json(apiError("The quote request could not be saved.", "QUOTE_WRITE_FAILED", requestId), 500);
  }
  return context.json({ reference: quoteNumber, status: "owner_review" }, 201);
});

app.get("/api/orders/:reference", async (context) => {
  const requestId = context.get("requestId");
  if (!context.env.DB) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const email = context.req.query("email")?.trim().toLowerCase();
  if (!email) return context.json(apiError("Email is required to look up an order.", "EMAIL_REQUIRED", requestId), 400);
  const order = await context.env.DB.prepare(
    "SELECT order_number AS reference, status, total_paise AS totalPaise, fulfillment_method AS fulfillmentMethod, estimated_ready_at AS estimatedReadyAt, created_at AS createdAt FROM orders WHERE order_number = ? AND email = ?",
  ).bind(context.req.param("reference"), email).first();
  if (!order) return context.json(apiError("Order not found.", "NOT_FOUND", requestId), 404);
  return context.json({ order });
});

app.get("/api/admin/operations", async (context) => {
  const requestId = context.get("requestId");
  if (!context.env.ADMIN_API_TOKEN) return context.json(apiError("Owner API access is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  if (!adminAuthorized(context.req.raw, context.env)) return context.json(apiError("Owner authorization required.", "UNAUTHORIZED", requestId), 401);
  if (!context.env.DB) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const orders = await context.env.DB.prepare(
    "SELECT order_number AS reference, customer_name AS customerName, status, total_paise AS totalPaise, estimated_ready_at AS estimatedReadyAt, created_at AS createdAt FROM orders ORDER BY created_at DESC LIMIT 100",
  ).all();
  const quotes = await context.env.DB.prepare(
    "SELECT request_number AS reference, customer_name AS customerName, product_type AS productType, status, created_at AS createdAt FROM quote_requests ORDER BY created_at DESC LIMIT 100",
  ).all();
  return context.json({ orders: orders.results, quotes: quotes.results });
});

app.patch("/api/admin/orders/:reference/delay", async (context) => {
  const requestId = context.get("requestId");
  if (!context.env.ADMIN_API_TOKEN) return context.json(apiError("Owner API access is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  if (!adminAuthorized(context.req.raw, context.env)) return context.json(apiError("Owner authorization required.", "UNAUTHORIZED", requestId), 401);
  if (!context.env.DB) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  let input: unknown;
  try { input = await context.req.json(); }
  catch { return context.json(apiError("Request body must be valid JSON.", "INVALID_JSON", requestId), 400); }
  const parsed = delayOrderSchema.safeParse(input);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid delay update.", "VALIDATION_ERROR", requestId), 422);
  const order = await context.env.DB.prepare("SELECT id, order_number FROM orders WHERE order_number = ?").bind(context.req.param("reference")).first<{ id: string; order_number: string }>();
  if (!order) return context.json(apiError("Order not found.", "NOT_FOUND", requestId), 404);
  await context.env.DB.batch([
    context.env.DB.prepare("UPDATE orders SET status = 'delayed', estimated_ready_at = ?, delay_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(parsed.data.estimatedReadyAt, parsed.data.message, order.id),
    context.env.DB.prepare("INSERT INTO order_status_history (id, order_id, status, note) VALUES (?, ?, 'delayed', ?)").bind(crypto.randomUUID(), order.id, parsed.data.message),
    context.env.DB.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, 'order.delayed', ?, ?)").bind(crypto.randomUUID(), order.id, JSON.stringify({ orderNumber: order.order_number, ...parsed.data })),
  ]);
  return context.json({ reference: order.order_number, status: "delayed", messageQueued: true });
});

app.notFound((context) => context.json(apiError("API route not found.", "NOT_FOUND", context.get("requestId") ?? crypto.randomUUID()), 404));
app.onError((error, context) => {
  console.error(JSON.stringify({ level: "error", requestId: context.get("requestId"), message: error.message }));
  return context.json(apiError("Unexpected service error.", "INTERNAL_ERROR", context.get("requestId") ?? crypto.randomUUID()), 500);
});

export { app };
export default app;
