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

  const existing = await context.env.DB.prepare("SELECT order_number FROM orders WHERE idempotency_key = ?").bind(key).first<{ order_number: string }>();
  if (existing) return context.json({ reference: existing.order_number, status: "received", replayed: true });

  const catalog = await getCatalog(context.env.DB);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  let subtotalPaise = 0;
  const unitPrices: number[] = [];
  for (const item of parsed.data.items) {
    const product = byId.get(item.productId);
    if (!product || !product.active) return context.json(apiError(`Product ${item.productId} is unavailable.`, "PRODUCT_UNAVAILABLE", requestId), 409);
    if (product.pricingMode !== "fixed" || product.pricePaise === null) {
      return context.json(apiError(`${product.name} requires an owner quote.`, "QUOTE_REQUIRED", requestId), 409);
    }
    unitPrices.push(product.pricePaise);
    subtotalPaise += product.pricePaise * item.quantity;
  }

  const orderId = crypto.randomUUID();
  const orderNumber = reference("KRA");
  const customer = parsed.data.customer;
  const statements: D1PreparedStatement[] = [context.env.DB.prepare(
    `INSERT INTO orders (id, order_number, idempotency_key, customer_name, email, phone, fulfillment_method, payment_method, status, subtotal_paise, total_paise, customer_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?, ?)`,
  ).bind(orderId, orderNumber, key, customer.name, customer.email, normalizePhone(customer.phone), parsed.data.fulfillmentMethod, parsed.data.paymentMethod, subtotalPaise, subtotalPaise, parsed.data.note)];

  for (const [itemIndex, item] of parsed.data.items.entries()) {
    const product = byId.get(item.productId)!;
    statements.push(context.env.DB.prepare(
      `INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_paise)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(crypto.randomUUID(), orderId, product.id, product.name, item.quantity, unitPrices[itemIndex]));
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
  const existing = await context.env.DB.prepare("SELECT request_number FROM quote_requests WHERE idempotency_key = ?").bind(key).first<{ request_number: string }>();
  if (existing) return context.json({ reference: existing.request_number, status: "owner_review", replayed: true });
  const catalog = await getCatalog(context.env.DB);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  if (parsed.data.items.some((item) => !byId.get(item.productId)?.active)) return context.json(apiError("One or more products are unavailable.", "PRODUCT_UNAVAILABLE", requestId), 409);
  if (!parsed.data.items.some((item) => byId.get(item.productId)?.pricingMode === "quote")) {
    return context.json(apiError("This selection can use standard checkout.", "QUOTE_NOT_REQUIRED", requestId), 409);
  }

  const quoteId = crypto.randomUUID();
  const quoteNumber = reference("QUOTE");
  const customer = parsed.data.customer;
  const statements: D1PreparedStatement[] = [context.env.DB.prepare(
    `INSERT INTO quote_requests (id, request_number, idempotency_key, customer_name, email, phone, customer_note, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'owner_review')`,
  ).bind(quoteId, quoteNumber, key, customer.name, customer.email, normalizePhone(customer.phone), parsed.data.note)];
  for (const item of parsed.data.items) {
    statements.push(context.env.DB.prepare(
      "INSERT INTO quote_request_items (id, quote_request_id, product_id, quantity) VALUES (?, ?, ?, ?)",
    ).bind(crypto.randomUUID(), quoteId, item.productId, item.quantity));
  }
  try {
    await context.env.DB.batch(statements);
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
    `SELECT qr.request_number AS reference, qr.customer_name AS customerName,
      GROUP_CONCAT(qri.product_id) AS productIds, qr.status, qr.created_at AS createdAt
     FROM quote_requests qr
     JOIN quote_request_items qri ON qri.quote_request_id = qr.id
     GROUP BY qr.id
     ORDER BY qr.created_at DESC
     LIMIT 100`,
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
