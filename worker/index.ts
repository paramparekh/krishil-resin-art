import { Hono, type Context } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { fallbackCatalog, type CatalogRecord } from "./catalog";
import {
  createOrderSchema,
  createProductSchema,
  createQuoteSchema,
  orderStatuses,
  quoteStatuses,
  updateOrderStatusSchema,
  updateProductSchema,
  updateQuoteSchema,
} from "./schemas";

export interface Env {
  DB?: D1Database;
  PRODUCT_IMAGES?: R2Bucket;
  ENVIRONMENT?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  OWNER_EMAILS?: string;
  DEV_ADMIN_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_HOSTNAMES?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}

interface Variables { requestId: string; ownerEmail: string }

type JsonRecord = Record<string, unknown>;
type AuthResult = { ok: true; email: string } | { ok: false; status: 401 | 403 | 503; code: string; message: string };

const app = new Hono<{ Bindings: Env; Variables: Variables }>();
const MAX_JSON_BYTES = 256_000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

const ORDER_TRANSITIONS: Record<string, ReadonlySet<string>> = {
  received: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["in_production", "cancelled"]),
  in_production: new Set(["delayed", "ready_for_pickup", "cancelled"]),
  delayed: new Set(["in_production", "ready_for_pickup", "cancelled"]),
  ready_for_pickup: new Set(["completed", "cancelled"]),
  completed: new Set(),
  cancelled: new Set(),
};

const QUOTE_TRANSITIONS: Record<string, ReadonlySet<string>> = {
  owner_review: new Set(["contacted", "accepted", "declined"]),
  contacted: new Set(["accepted", "declined"]),
  accepted: new Set(),
  declined: new Set(),
};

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

function normalizeTeamDomain(domain: string): string | null {
  const raw = domain.trim().replace(/\/$/, "");
  if (!raw) return null;
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}

function ownerEmails(value?: string): Set<string> {
  return new Set((value ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean));
}

function isLoopbackOwnerRequest(request: Request): boolean {
  try {
    const hostname = new URL(request.url).hostname.toLowerCase();
    if (!["localhost", "127.0.0.1", "[::1]"].includes(hostname)) return false;
    const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
    return fetchSite === undefined || fetchSite === "same-origin" || fetchSite === "none";
  } catch {
    return false;
  }
}

export async function authenticateAdmin(request: Request, env: Env): Promise<AuthResult> {
  if (env.ENVIRONMENT === "development") {
    if (isLoopbackOwnerRequest(request)) return { ok: true, email: "local-owner@krishil.local" };
    if (!env.DEV_ADMIN_TOKEN) return { ok: false, status: 503, code: "SERVICE_NOT_CONFIGURED", message: "Development owner access is not configured." };
    if (request.headers.get("authorization") !== `Bearer ${env.DEV_ADMIN_TOKEN}`) {
      return { ok: false, status: 401, code: "UNAUTHORIZED", message: "Owner authorization required." };
    }
    return { ok: true, email: "development-owner@krishil.local" };
  }

  const teamDomain = normalizeTeamDomain(env.ACCESS_TEAM_DOMAIN ?? "");
  const audience = env.ACCESS_AUD?.trim();
  const allowed = ownerEmails(env.OWNER_EMAILS);
  if (!teamDomain || !audience || allowed.size === 0) {
    return { ok: false, status: 503, code: "SERVICE_NOT_CONFIGURED", message: "Owner access is not configured." };
  }
  const token = request.headers.get("cf-access-jwt-assertion")?.trim();
  if (!token) return { ok: false, status: 401, code: "UNAUTHORIZED", message: "Cloudflare Access authorization required." };

  try {
    let jwks = jwksCache.get(teamDomain);
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
      jwksCache.set(teamDomain, jwks);
    }
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ["RS256"],
      audience,
      issuer: teamDomain,
      clockTolerance: 5,
    });
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!email || !allowed.has(email)) return { ok: false, status: 403, code: "FORBIDDEN", message: "This account is not approved for owner access." };
    return { ok: true, email };
  } catch {
    return { ok: false, status: 401, code: "UNAUTHORIZED", message: "Cloudflare Access session is invalid or expired." };
  }
}

async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; code: string; message: string; status: 400 | 413 }> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(length) && length > MAX_JSON_BYTES) return { ok: false, code: "PAYLOAD_TOO_LARGE", message: "Request is too large.", status: 413 };
  let text: string;
  try { text = await request.text(); } catch { return { ok: false, code: "INVALID_BODY", message: "Request body could not be read.", status: 400 }; }
  if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) return { ok: false, code: "PAYLOAD_TOO_LARGE", message: "Request is too large.", status: 413 };
  try { return { ok: true, value: JSON.parse(text) }; }
  catch { return { ok: false, code: "INVALID_JSON", message: "Request body must be valid JSON.", status: 400 }; }
}

function jsonFailure(context: Context<{ Bindings: Env; Variables: Variables }>, result: { code: string; message: string; status: 400 | 413 }) {
  return context.json(apiError(result.message, result.code, context.get("requestId")), result.status);
}

async function verifyTurnstile(request: Request, env: Env, token: string | undefined, action: "checkout" | "quote" | "track"): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  const remoteIp = request.headers.get("cf-connecting-ip");
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    if (!response.ok) return false;
    const result = await response.json<{ success?: boolean; action?: string; hostname?: string }>();
    if (!result.success || result.action !== action) return false;
    const allowedHosts = new Set((env.TURNSTILE_HOSTNAMES ?? "").split(",").map((host) => host.trim().toLowerCase()).filter(Boolean));
    return allowedHosts.size > 0 && typeof result.hostname === "string" && allowedHosts.has(result.hostname.toLowerCase());
  } catch { return false; }
}

function catalogRow(row: Record<string, unknown>): CatalogRecord {
  return {
    id: String(row.id), slug: String(row.slug), name: String(row.name), category: String(row.category),
    shortDescription: String(row.shortDescription ?? ""), description: String(row.description ?? ""),
    pricePaise: row.pricePaise === null ? null : Number(row.pricePaise), pricingMode: row.pricingMode as "fixed" | "quote",
    active: Number(row.active) === 1, featured: Number(row.featured) === 1,
    stockStatus: row.stockStatus as CatalogRecord["stockStatus"], leadTimeDays: Number(row.leadTimeDays ?? 7),
    careInstructions: String(row.careInstructions ?? ""), imageUrl: row.imageUrl === null || row.imageUrl === undefined ? null : String(row.imageUrl),
    sortOrder: Number(row.sortOrder ?? 0),
  };
}

const CATALOG_SELECT = `SELECT id, slug, name, category, short_description AS shortDescription, description,
  price_paise AS pricePaise, pricing_mode AS pricingMode, active, featured, stock_status AS stockStatus,
  lead_time_days AS leadTimeDays, care_instructions AS careInstructions, image_url AS imageUrl, sort_order AS sortOrder
  FROM product_catalog`;

async function getCatalog(db?: D1Database, includeInactive = false): Promise<CatalogRecord[]> {
  if (!db) return includeInactive ? fallbackCatalog : fallbackCatalog.filter((product) => product.active);
  const result = await db.prepare(`${CATALOG_SELECT} ${includeInactive ? "" : "WHERE active = 1"} ORDER BY sort_order, name`).all();
  return result.results.map((row) => catalogRow(row));
}

function idempotencyKey(request: Request): string | null {
  const key = request.headers.get("idempotency-key")?.trim();
  return key && /^[A-Za-z0-9:_-]{8,128}$/.test(key) ? key : null;
}

function paging(rawLimit?: string, rawCursor?: string): { limit: number; offset: number } | null {
  const limit = rawLimit === undefined ? 50 : Number(rawLimit);
  const offset = rawCursor === undefined ? 0 : Number(rawCursor);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) return null;
  return { limit, offset };
}

function nextCursor(rowCount: number, limit: number, offset: number): string | null {
  return rowCount === limit ? String(offset + limit) : null;
}

function validStatusFilter(value: string | undefined, allowed: readonly string[]): boolean {
  return value === undefined || allowed.includes(value);
}

export function canTransitionOrder(currentStatus: string, nextStatus: string): boolean {
  return currentStatus !== nextStatus && Boolean(ORDER_TRANSITIONS[currentStatus]?.has(nextStatus));
}

export function canTransitionQuote(currentStatus: string, nextStatus: string): boolean {
  return currentStatus === nextStatus || Boolean(QUOTE_TRANSITIONS[currentStatus]?.has(nextStatus));
}

app.use("/api/*", async (context, next) => {
  const requestId = context.req.header("cf-ray") ?? crypto.randomUUID();
  context.set("requestId", requestId);
  await next();
  if (!context.req.path.startsWith("/api/product-images/")) context.header("cache-control", "no-store");
  context.header("x-request-id", requestId);
  context.header("x-content-type-options", "nosniff");
});

app.use("/api/admin/*", async (context, next) => {
  const auth = await authenticateAdmin(context.req.raw, context.env);
  if (!auth.ok) return context.json(apiError(auth.message, auth.code, context.get("requestId")), auth.status);
  context.set("ownerEmail", auth.email);
  await next();
});

app.get("/api/health", (context) => context.json({
  status: "ok", service: "krishil-resin-art", databaseConfigured: Boolean(context.env.DB), time: new Date().toISOString(),
}));

app.get("/api/catalog", async (context) => context.json({ products: await getCatalog(context.env.DB) }));

app.get("/api/product-images/*", async (context) => {
  if (!context.env.PRODUCT_IMAGES) return context.json(apiError("Product image storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const key = decodeURIComponent(context.req.path.slice("/api/product-images/".length));
  if (!/^products\/[a-z0-9-]{2,100}\/[A-Za-z0-9._-]+$/.test(key)) return context.json(apiError("Image not found.", "NOT_FOUND", context.get("requestId")), 404);
  const object = await context.env.PRODUCT_IMAGES.get(key);
  if (!object) return context.json(apiError("Image not found.", "NOT_FOUND", context.get("requestId")), 404);
  const headers = new Headers({ "cache-control": "public, max-age=31536000, immutable", etag: object.httpEtag, "x-content-type-options": "nosniff" });
  object.writeHttpMetadata(headers);
  return new Response(object.body, { headers });
});

app.post("/api/orders", async (context) => {
  const requestId = context.get("requestId");
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const key = idempotencyKey(context.req.raw);
  if (!key) return context.json(apiError("A valid Idempotency-Key header is required.", "INVALID_IDEMPOTENCY_KEY", requestId), 400);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = createOrderSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid order.", "VALIDATION_ERROR", requestId), 422);
  if (!await verifyTurnstile(context.req.raw, context.env, parsed.data.turnstileToken, "checkout")) return context.json(apiError("Human verification failed.", "TURNSTILE_FAILED", requestId), 403);

  const existing = await db.prepare("SELECT order_number, status, total_paise FROM orders WHERE idempotency_key = ?").bind(key).first<{ order_number: string; status: string; total_paise: number }>();
  if (existing) return context.json({ reference: existing.order_number, status: existing.status, totalPaise: existing.total_paise, replayed: true });

  const catalog = await getCatalog(db);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  let subtotalPaise = 0;
  const prices: number[] = [];
  for (const item of parsed.data.items) {
    const product = byId.get(item.productId);
    if (!product || !product.active || product.stockStatus === "out_of_stock") return context.json(apiError(`Product ${item.productId} is unavailable.`, "PRODUCT_UNAVAILABLE", requestId), 409);
    if (product.pricingMode !== "fixed" || product.pricePaise === null) return context.json(apiError(`${product.name} requires an owner quote.`, "QUOTE_REQUIRED", requestId), 409);
    prices.push(product.pricePaise);
    subtotalPaise += product.pricePaise * item.quantity;
  }

  const orderId = crypto.randomUUID();
  const orderNumber = reference("KRA");
  const customer = parsed.data.customer;
  const statements: D1PreparedStatement[] = [db.prepare(
    `INSERT INTO orders (id, order_number, idempotency_key, customer_name, email, phone, fulfillment_method, payment_method, status, subtotal_paise, total_paise, customer_note)
     VALUES (?, ?, ?, ?, ?, ?, 'vadodara_pickup', 'cash_on_pickup', 'received', ?, ?, ?)`,
  ).bind(orderId, orderNumber, key, customer.name, customer.email, normalizePhone(customer.phone), subtotalPaise, subtotalPaise, parsed.data.note)];
  parsed.data.items.forEach((item, index) => {
    const product = byId.get(item.productId)!;
    statements.push(db.prepare("INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_paise) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), orderId, product.id, product.name, item.quantity, prices[index]));
  });
  statements.push(db.prepare("INSERT INTO order_status_history (id, order_id, status, note, actor_email) VALUES (?, ?, 'received', 'Order created through guest checkout', NULL)").bind(crypto.randomUUID(), orderId));
  statements.push(db.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, 'order.received', ?, ?)").bind(crypto.randomUUID(), orderId, JSON.stringify({ orderNumber })));
  try { await db.batch(statements); }
  catch {
    const raced = await db.prepare("SELECT order_number, status, total_paise FROM orders WHERE idempotency_key = ?").bind(key).first<{ order_number: string; status: string; total_paise: number }>();
    if (raced) return context.json({ reference: raced.order_number, status: raced.status, totalPaise: raced.total_paise, replayed: true });
    return context.json(apiError("The order could not be saved. Please retry safely.", "ORDER_WRITE_FAILED", requestId), 500);
  }
  return context.json({ reference: orderNumber, status: "received", totalPaise: subtotalPaise }, 201);
});

app.post("/api/quotes", async (context) => {
  const requestId = context.get("requestId");
  const db = context.env.DB;
  if (!db) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", requestId), 503);
  const key = idempotencyKey(context.req.raw);
  if (!key) return context.json(apiError("A valid Idempotency-Key header is required.", "INVALID_IDEMPOTENCY_KEY", requestId), 400);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = createQuoteSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid quote request.", "VALIDATION_ERROR", requestId), 422);
  if (!await verifyTurnstile(context.req.raw, context.env, parsed.data.turnstileToken, "quote")) return context.json(apiError("Human verification failed.", "TURNSTILE_FAILED", requestId), 403);
  const existing = await db.prepare("SELECT request_number, status FROM quote_requests WHERE idempotency_key = ?").bind(key).first<{ request_number: string; status: string }>();
  if (existing) return context.json({ reference: existing.request_number, status: existing.status, replayed: true });
  const catalog = await getCatalog(db);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  if (parsed.data.items.some((item) => !byId.get(item.productId)?.active || byId.get(item.productId)?.stockStatus === "out_of_stock")) return context.json(apiError("One or more products are unavailable.", "PRODUCT_UNAVAILABLE", requestId), 409);
  if (!parsed.data.items.some((item) => byId.get(item.productId)?.pricingMode === "quote")) return context.json(apiError("This selection can use standard checkout.", "QUOTE_NOT_REQUIRED", requestId), 409);

  const quoteId = crypto.randomUUID();
  const quoteNumber = reference("QUOTE");
  const customer = parsed.data.customer;
  const statements: D1PreparedStatement[] = [db.prepare(
    `INSERT INTO quote_requests (id, request_number, idempotency_key, customer_name, email, phone, customer_note, status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'owner_review', CURRENT_TIMESTAMP)`,
  ).bind(quoteId, quoteNumber, key, customer.name, customer.email, normalizePhone(customer.phone), parsed.data.note)];
  for (const item of parsed.data.items) statements.push(db.prepare("INSERT INTO quote_request_items (id, quote_request_id, product_id, quantity) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), quoteId, item.productId, item.quantity));
  statements.push(db.prepare("INSERT INTO quote_status_history (id, quote_request_id, status, note, actor_email) VALUES (?, ?, 'owner_review', 'Quote request received', NULL)").bind(crypto.randomUUID(), quoteId));
  statements.push(db.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, 'quote.received', ?, ?)").bind(crypto.randomUUID(), quoteId, JSON.stringify({ quoteNumber })));
  try { await db.batch(statements); }
  catch {
    const raced = await db.prepare("SELECT request_number, status FROM quote_requests WHERE idempotency_key = ?").bind(key).first<{ request_number: string; status: string }>();
    if (raced) return context.json({ reference: raced.request_number, status: raced.status, replayed: true });
    return context.json(apiError("The quote request could not be saved.", "QUOTE_WRITE_FAILED", requestId), 500);
  }
  return context.json({ reference: quoteNumber, status: "owner_review" }, 201);
});

async function orderDetail(db: D1Database, referenceValue: string, email?: string): Promise<(JsonRecord & { items: JsonRecord[]; history: JsonRecord[] }) | null> {
  const emailCondition = email === undefined ? "" : " AND email = ?";
  const bindings = email === undefined ? [referenceValue] : [referenceValue, email];
  const order = await db.prepare(`SELECT id, order_number AS reference, customer_name AS customerName, email, phone,
    fulfillment_method AS fulfillmentMethod, payment_method AS paymentMethod, status, subtotal_paise AS subtotalPaise,
    total_paise AS totalPaise, customer_note AS customerNote, estimated_ready_at AS estimatedReadyAt,
    delay_message AS delayMessage, created_at AS createdAt, updated_at AS updatedAt FROM orders WHERE order_number = ?${emailCondition}`)
    .bind(...bindings).first<Record<string, unknown>>();
  if (!order) return null;
  const [items, history] = await Promise.all([
    db.prepare(`SELECT product_id AS productId, product_name AS productName, quantity, unit_price_paise AS unitPricePaise,
      quantity * unit_price_paise AS lineTotalPaise FROM order_items WHERE order_id = ? ORDER BY rowid`).bind(order.id).all(),
    db.prepare("SELECT status, note, actor_email AS actorEmail, created_at AS createdAt FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC, rowid ASC").bind(order.id).all(),
  ]);
  const { id: _id, ...publicOrder } = order;
  return { ...publicOrder, items: items.results, history: history.results } as JsonRecord & { items: JsonRecord[]; history: JsonRecord[] };
}

async function quoteDetail(db: D1Database, referenceValue: string, email?: string): Promise<(JsonRecord & { items: JsonRecord[]; history: JsonRecord[] }) | null> {
  const emailCondition = email === undefined ? "" : " AND qr.email = ?";
  const bindings = email === undefined ? [referenceValue] : [referenceValue, email];
  const quote = await db.prepare(`SELECT qr.id, qr.request_number AS reference, qr.customer_name AS customerName, qr.email, qr.phone,
    qr.customer_note AS customerNote, qr.status, qr.quoted_price_paise AS quotedPricePaise,
    qr.estimated_ready_at AS estimatedReadyAt, qr.created_at AS createdAt, COALESCE(qr.updated_at, qr.created_at) AS updatedAt
    FROM quote_requests qr WHERE qr.request_number = ?${emailCondition}`).bind(...bindings).first<Record<string, unknown>>();
  if (!quote) return null;
  const [items, history] = await Promise.all([
    db.prepare(`SELECT qri.product_id AS productId, pc.name AS productName, qri.quantity
      FROM quote_request_items qri LEFT JOIN product_catalog pc ON pc.id = qri.product_id WHERE qri.quote_request_id = ? ORDER BY qri.rowid`).bind(quote.id).all(),
    db.prepare(`SELECT status, note, actor_email AS actorEmail, quoted_price_paise AS quotedPricePaise,
      estimated_ready_at AS estimatedReadyAt, created_at AS createdAt FROM quote_status_history
      WHERE quote_request_id = ? ORDER BY created_at ASC, rowid ASC`).bind(quote.id).all(),
  ]);
  const { id: _id, ...publicQuote } = quote;
  return { ...publicQuote, items: items.results, history: history.results } as JsonRecord & { items: JsonRecord[]; history: JsonRecord[] };
}

app.get("/api/orders/:reference", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const email = context.req.query("email")?.trim().toLowerCase();
  if (!email) return context.json(apiError("Email is required to look up an order.", "EMAIL_REQUIRED", context.get("requestId")), 400);
  if (!await verifyTurnstile(context.req.raw, context.env, context.req.header("x-turnstile-token"), "track")) return context.json(apiError("Human verification failed.", "TURNSTILE_FAILED", context.get("requestId")), 403);
  const order = await orderDetail(db, context.req.param("reference"), email);
  if (!order) return context.json(apiError("Order not found.", "NOT_FOUND", context.get("requestId")), 404);
  const safeHistory = (order.history as JsonRecord[]).map(({ actorEmail: _actor, ...entry }) => entry);
  const { email: _email, phone: _phone, customerName: _name, customerNote: _note, ...safeOrder } = order;
  return context.json({ order: { ...safeOrder, history: safeHistory } });
});

app.get("/api/quotes/:reference", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const email = context.req.query("email")?.trim().toLowerCase();
  if (!email) return context.json(apiError("Email is required to look up a quote.", "EMAIL_REQUIRED", context.get("requestId")), 400);
  if (!await verifyTurnstile(context.req.raw, context.env, context.req.header("x-turnstile-token"), "track")) return context.json(apiError("Human verification failed.", "TURNSTILE_FAILED", context.get("requestId")), 403);
  const quote = await quoteDetail(db, context.req.param("reference"), email);
  if (!quote) return context.json(apiError("Quote not found.", "NOT_FOUND", context.get("requestId")), 404);
  const safeHistory = (quote.history as JsonRecord[]).map(({ actorEmail: _actor, ...entry }) => entry);
  const { email: _email, phone: _phone, customerName: _name, customerNote: _note, ...safeQuote } = quote;
  return context.json({ quote: { ...safeQuote, history: safeHistory } });
});

app.get("/api/admin/orders", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const page = paging(context.req.query("limit"), context.req.query("cursor"));
  const status = context.req.query("status");
  if (!page || !validStatusFilter(status, orderStatuses)) return context.json(apiError("Invalid paging or status filter.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const where = status ? "WHERE status = ?" : "";
  const bindings = status ? [status, page.limit, page.offset] : [page.limit, page.offset];
  const rows = await db.prepare(`SELECT order_number AS reference, customer_name AS customerName, email, phone, status,
    total_paise AS totalPaise, payment_method AS paymentMethod, fulfillment_method AS fulfillmentMethod,
    estimated_ready_at AS estimatedReadyAt, created_at AS createdAt, updated_at AS updatedAt
    FROM orders ${where} ORDER BY created_at DESC, order_number DESC LIMIT ? OFFSET ?`).bind(...bindings).all();
  return context.json({ orders: rows.results, nextCursor: nextCursor(rows.results.length, page.limit, page.offset) });
});

app.get("/api/admin/orders/:reference", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const order = await orderDetail(db, context.req.param("reference"));
  return order ? context.json({ order }) : context.json(apiError("Order not found.", "NOT_FOUND", context.get("requestId")), 404);
});

app.patch("/api/admin/orders/:reference/status", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = updateOrderStatusSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid order update.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const row = await db.prepare("SELECT id, order_number, status, estimated_ready_at FROM orders WHERE order_number = ?").bind(context.req.param("reference")).first<{ id: string; order_number: string; status: string; estimated_ready_at: string | null }>();
  if (!row) return context.json(apiError("Order not found.", "NOT_FOUND", context.get("requestId")), 404);
  if (!canTransitionOrder(row.status, parsed.data.status)) return context.json(apiError(`Order cannot move from ${row.status} to ${parsed.data.status}.`, "INVALID_STATUS_TRANSITION", context.get("requestId")), 409);
  const readyAt = parsed.data.estimatedReadyAt === undefined ? row.estimated_ready_at : parsed.data.estimatedReadyAt;
  const delayMessage = parsed.data.status === "delayed" ? parsed.data.note : null;
  const actor = context.get("ownerEmail");
  await db.batch([
    db.prepare("UPDATE orders SET status = ?, estimated_ready_at = ?, delay_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(parsed.data.status, readyAt, delayMessage, row.id),
    db.prepare("INSERT INTO order_status_history (id, order_id, status, note, actor_email) VALUES (?, ?, ?, ?, ?)").bind(crypto.randomUUID(), row.id, parsed.data.status, parsed.data.note, actor),
    db.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), `order.${parsed.data.status}`, row.id, JSON.stringify({ orderNumber: row.order_number, status: parsed.data.status, estimatedReadyAt: readyAt })),
  ]);
  return context.json({ order: await orderDetail(db, row.order_number), messageQueued: true });
});

app.get("/api/admin/quotes", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const page = paging(context.req.query("limit"), context.req.query("cursor"));
  const status = context.req.query("status");
  if (!page || !validStatusFilter(status, quoteStatuses)) return context.json(apiError("Invalid paging or status filter.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const where = status ? "WHERE qr.status = ?" : "";
  const bindings = status ? [status, page.limit, page.offset] : [page.limit, page.offset];
  const rows = await db.prepare(`SELECT qr.request_number AS reference, qr.customer_name AS customerName, qr.email, qr.phone,
    qr.status, qr.quoted_price_paise AS quotedPricePaise, qr.estimated_ready_at AS estimatedReadyAt,
    qr.created_at AS createdAt, COALESCE(qr.updated_at, qr.created_at) AS updatedAt
    FROM quote_requests qr ${where} ORDER BY qr.created_at DESC, qr.request_number DESC LIMIT ? OFFSET ?`).bind(...bindings).all<Record<string, unknown>>();
  const quotes = await Promise.all(rows.results.map(async (row) => {
    const items = await db.prepare(`SELECT qri.product_id AS productId, pc.name AS productName, qri.quantity FROM quote_request_items qri
      LEFT JOIN product_catalog pc ON pc.id = qri.product_id JOIN quote_requests qr ON qr.id = qri.quote_request_id
      WHERE qr.request_number = ? ORDER BY qri.rowid`).bind(row.reference).all();
    return { ...row, items: items.results };
  }));
  return context.json({ quotes, nextCursor: nextCursor(rows.results.length, page.limit, page.offset) });
});

app.get("/api/admin/quotes/:reference", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const quote = await quoteDetail(db, context.req.param("reference"));
  return quote ? context.json({ quote }) : context.json(apiError("Quote not found.", "NOT_FOUND", context.get("requestId")), 404);
});

app.patch("/api/admin/quotes/:reference", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Quote storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = updateQuoteSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid quote update.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const row = await db.prepare("SELECT id, request_number, status, quoted_price_paise, estimated_ready_at FROM quote_requests WHERE request_number = ?").bind(context.req.param("reference")).first<{ id: string; request_number: string; status: string; quoted_price_paise: number | null; estimated_ready_at: string | null }>();
  if (!row) return context.json(apiError("Quote not found.", "NOT_FOUND", context.get("requestId")), 404);
  const nextStatus = parsed.data.status ?? row.status;
  if (!canTransitionQuote(row.status, nextStatus)) return context.json(apiError(`Quote cannot move from ${row.status} to ${nextStatus}.`, "INVALID_STATUS_TRANSITION", context.get("requestId")), 409);
  const price = parsed.data.quotedPricePaise === undefined ? row.quoted_price_paise : parsed.data.quotedPricePaise;
  const readyAt = parsed.data.estimatedReadyAt === undefined ? row.estimated_ready_at : parsed.data.estimatedReadyAt;
  if (nextStatus === "accepted" && price === null) return context.json(apiError("Accepted quotes require a quoted price.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const actor = context.get("ownerEmail");
  await db.batch([
    db.prepare("UPDATE quote_requests SET status = ?, quoted_price_paise = ?, estimated_ready_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(nextStatus, price, readyAt, row.id),
    db.prepare(`INSERT INTO quote_status_history (id, quote_request_id, status, note, actor_email, quoted_price_paise, estimated_ready_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(crypto.randomUUID(), row.id, nextStatus, parsed.data.note, actor, price, readyAt),
    db.prepare("INSERT INTO outbox_events (id, event_type, aggregate_id, payload_json) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), `quote.${nextStatus}`, row.id, JSON.stringify({ quoteNumber: row.request_number, status: nextStatus, quotedPricePaise: price, estimatedReadyAt: readyAt })),
  ]);
  return context.json({ quote: await quoteDetail(db, row.request_number), messageQueued: true });
});

app.get("/api/admin/products", async (context) => {
  if (!context.env.DB) return context.json(apiError("Catalogue storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  return context.json({ products: await getCatalog(context.env.DB, true) });
});

app.post("/api/admin/products", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Catalogue storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = createProductSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid product.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const p = parsed.data;
  try {
    await db.prepare(`INSERT INTO product_catalog (id, slug, name, category, short_description, description, price_paise, pricing_mode,
      active, featured, stock_status, lead_time_days, care_instructions, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(p.id, p.slug, p.name, p.category, p.shortDescription, p.description, p.pricePaise, p.pricingMode, Number(p.active), Number(p.featured), p.stockStatus, p.leadTimeDays, p.careInstructions, p.sortOrder).run();
  } catch { return context.json(apiError("A product with this ID or slug already exists.", "PRODUCT_CONFLICT", context.get("requestId")), 409); }
  const product = (await getCatalog(db, true)).find((item) => item.id === p.id);
  return context.json({ product }, 201);
});

app.patch("/api/admin/products/:id", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Catalogue storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const body = await readJson(context.req.raw);
  if (!body.ok) return jsonFailure(context, body);
  const parsed = updateProductSchema.safeParse(body.value);
  if (!parsed.success) return context.json(apiError(parsed.error.issues[0]?.message ?? "Invalid product update.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const existing = (await getCatalog(db, true)).find((product) => product.id === context.req.param("id"));
  if (!existing) return context.json(apiError("Product not found.", "NOT_FOUND", context.get("requestId")), 404);
  const merged = { ...existing, ...parsed.data };
  if ((merged.pricingMode === "fixed" && merged.pricePaise === null) || (merged.pricingMode === "quote" && merged.pricePaise !== null)) return context.json(apiError("Product pricing mode and price do not match.", "VALIDATION_ERROR", context.get("requestId")), 422);
  try {
    await db.prepare(`UPDATE product_catalog SET slug = ?, name = ?, category = ?, short_description = ?, description = ?, price_paise = ?, pricing_mode = ?,
      active = ?, featured = ?, stock_status = ?, lead_time_days = ?, care_instructions = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .bind(merged.slug, merged.name, merged.category, merged.shortDescription, merged.description, merged.pricePaise, merged.pricingMode, Number(merged.active), Number(merged.featured), merged.stockStatus, merged.leadTimeDays, merged.careInstructions, merged.sortOrder, existing.id).run();
  } catch { return context.json(apiError("A product with this slug already exists.", "PRODUCT_CONFLICT", context.get("requestId")), 409); }
  const product = (await getCatalog(db, true)).find((item) => item.id === existing.id);
  return context.json({ product });
});

export function detectImage(bytes: Uint8Array, declaredType: string): { contentType: string; extension: string } | null {
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  const webp = bytes.length >= 12 && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  const detected = jpeg ? { contentType: "image/jpeg", extension: "jpg" } : png ? { contentType: "image/png", extension: "png" } : webp ? { contentType: "image/webp", extension: "webp" } : null;
  return detected?.contentType === declaredType ? detected : null;
}

app.post("/api/admin/products/:id/image", async (context) => {
  const db = context.env.DB;
  const bucket = context.env.PRODUCT_IMAGES;
  if (!db || !bucket) return context.json(apiError("Product image storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const productId = context.req.param("id");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(productId)) return context.json(apiError("Invalid product ID.", "VALIDATION_ERROR", context.get("requestId")), 422);
  const exists = await db.prepare("SELECT image_key FROM product_catalog WHERE id = ?").bind(productId).first();
  if (!exists) return context.json(apiError("Product not found.", "NOT_FOUND", context.get("requestId")), 404);
  const declaredLength = Number(context.req.header("content-length") ?? 0);
  if (declaredLength > MAX_IMAGE_BYTES) return context.json(apiError("Image must be 5 MB or smaller.", "PAYLOAD_TOO_LARGE", context.get("requestId")), 413);
  const declaredType = context.req.header("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(declaredType)) return context.json(apiError("Only JPEG, PNG and WebP images are supported.", "UNSUPPORTED_MEDIA_TYPE", context.get("requestId")), 415);
  let buffer: ArrayBuffer;
  try { buffer = await context.req.arrayBuffer(); } catch { return context.json(apiError("Image could not be read.", "INVALID_BODY", context.get("requestId")), 400); }
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) return context.json(apiError("Image must be between 1 byte and 5 MB.", "PAYLOAD_TOO_LARGE", context.get("requestId")), 413);
  const detected = detectImage(new Uint8Array(buffer), declaredType);
  if (!detected) return context.json(apiError("Image contents do not match the declared JPEG, PNG or WebP type.", "INVALID_IMAGE", context.get("requestId")), 422);
  const key = `products/${productId}/${Date.now()}-${compactId().toLowerCase()}.${detected.extension}`;
  await bucket.put(key, buffer, { httpMetadata: { contentType: detected.contentType, cacheControl: "public, max-age=31536000, immutable" }, customMetadata: { productId } });
  const url = `/api/product-images/${key}`;
  try { await db.prepare("UPDATE product_catalog SET image_key = ?, image_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(key, url, productId).run(); }
  catch {
    await bucket.delete(key);
    return context.json(apiError("Image metadata could not be saved.", "IMAGE_WRITE_FAILED", context.get("requestId")), 500);
  }
  const product = (await getCatalog(db, true)).find((item) => item.id === productId);
  return context.json({ product, image: { url, key, contentType: detected.contentType, size: buffer.byteLength } }, 201);
});

// Kept temporarily for clients from the preview; all data is live.
app.get("/api/admin/operations", async (context) => {
  const db = context.env.DB;
  if (!db) return context.json(apiError("Order storage is not configured.", "SERVICE_NOT_CONFIGURED", context.get("requestId")), 503);
  const [orders, quotes] = await Promise.all([
    db.prepare("SELECT order_number AS reference, customer_name AS customerName, status, total_paise AS totalPaise, estimated_ready_at AS estimatedReadyAt, created_at AS createdAt FROM orders ORDER BY created_at DESC LIMIT 100").all(),
    db.prepare(`SELECT qr.request_number AS reference, qr.customer_name AS customerName, GROUP_CONCAT(qri.product_id) AS productIds,
      qr.status, qr.created_at AS createdAt FROM quote_requests qr JOIN quote_request_items qri ON qri.quote_request_id = qr.id
      GROUP BY qr.id ORDER BY qr.created_at DESC LIMIT 100`).all(),
  ]);
  return context.json({ orders: orders.results, quotes: quotes.results });
});

interface OutboxRow {
  id: string;
  event_type: string;
  aggregate_id: string;
  payload_json: string;
  attempts: number;
}

interface Notification {
  recipients: string[];
  subject: string;
  html: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]!);
}

function statusLabel(status: string): string {
  return status.split("_").map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
}

function ownerNotificationEmails(env: Env): string[] {
  return [...ownerEmails(env.OWNER_EMAILS)].filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
}

async function notificationForEvent(db: D1Database, event: OutboxRow, env: Env): Promise<Notification | null> {
  const [kind, status] = event.event_type.split(".");
  let payload: JsonRecord = {};
  try { payload = JSON.parse(event.payload_json) as JsonRecord; } catch { /* Legacy events may contain invalid payloads. */ }
  const owners = ownerNotificationEmails(env);
  if (kind === "order") {
    const order = await db.prepare(`SELECT order_number, customer_name, email, status, total_paise, estimated_ready_at, delay_message
      FROM orders WHERE id = ?`).bind(event.aggregate_id).first<{ order_number: string; customer_name: string; email: string; status: string; total_paise: number; estimated_ready_at: string | null; delay_message: string | null }>();
    if (!order) return null;
    const items = await db.prepare("SELECT product_name, quantity FROM order_items WHERE order_id = ? ORDER BY rowid").bind(event.aggregate_id).all<{ product_name: string; quantity: number }>();
    const itemList = items.results.map((item) => `<li>${escapeHtml(item.product_name)} × ${item.quantity}</li>`).join("");
    const isReceived = status === "received";
    const eventStatus = status || order.status;
    const recipients = isReceived ? [order.email, ...owners] : [order.email];
    const expectedDate = payload.estimatedReadyAt === null || typeof payload.estimatedReadyAt === "string" ? payload.estimatedReadyAt : order.estimated_ready_at;
    const readyText = expectedDate ? `<p>Expected pickup date: <strong>${escapeHtml(expectedDate)}</strong></p>` : "";
    const delayText = eventStatus === "delayed" && order.delay_message ? `<p>${escapeHtml(order.delay_message)}</p>` : "";
    return {
      recipients: [...new Set(recipients.map((email) => email.toLowerCase()))],
      subject: isReceived ? `Order ${order.order_number} received` : `Order ${order.order_number}: ${statusLabel(eventStatus)}`,
      html: `<h1>Krishil Resin Art</h1><p>Hello ${escapeHtml(order.customer_name)},</p><p>Your order <strong>${escapeHtml(order.order_number)}</strong> is now <strong>${escapeHtml(statusLabel(eventStatus))}</strong>.</p>${delayText}${readyText}<ul>${itemList}</ul><p>Total: ₹${(order.total_paise / 100).toFixed(2)} · Cash on pickup</p>`,
    };
  }
  if (kind === "quote") {
    const quote = await db.prepare(`SELECT request_number, customer_name, email, status, quoted_price_paise, estimated_ready_at
      FROM quote_requests WHERE id = ?`).bind(event.aggregate_id).first<{ request_number: string; customer_name: string; email: string; status: string; quoted_price_paise: number | null; estimated_ready_at: string | null }>();
    if (!quote) return null;
    const isReceived = status === "received";
    const eventStatus = status || quote.status;
    const recipients = isReceived ? [quote.email, ...owners] : [quote.email];
    const quotedPrice = payload.quotedPricePaise === null || typeof payload.quotedPricePaise === "number" ? payload.quotedPricePaise : quote.quoted_price_paise;
    const expectedDate = payload.estimatedReadyAt === null || typeof payload.estimatedReadyAt === "string" ? payload.estimatedReadyAt : quote.estimated_ready_at;
    const priceText = quotedPrice === null ? "" : `<p>Quoted price: <strong>₹${(quotedPrice / 100).toFixed(2)}</strong></p>`;
    const readyText = expectedDate ? `<p>Expected ready date: <strong>${escapeHtml(expectedDate)}</strong></p>` : "";
    return {
      recipients: [...new Set(recipients.map((email) => email.toLowerCase()))],
      subject: isReceived ? `Quote request ${quote.request_number} received` : `Quote ${quote.request_number}: ${statusLabel(eventStatus)}`,
      html: `<h1>Krishil Resin Art</h1><p>Hello ${escapeHtml(quote.customer_name)},</p><p>Your quote request <strong>${escapeHtml(quote.request_number)}</strong> is now <strong>${escapeHtml(statusLabel(eventStatus))}</strong>.</p>${priceText}${readyText}`,
    };
  }
  return null;
}

async function sendNotification(env: Env, eventId: string, notification: Notification): Promise<void> {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return;
  for (const [index, recipient] of notification.recipients.entries()) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
        "idempotency-key": `kra-${eventId}-${index}`,
      },
      body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: [recipient], subject: notification.subject, html: notification.html }),
    });
    if (!response.ok) throw new Error(`RESEND_HTTP_${response.status}`);
  }
}

async function processOutbox(env: Env): Promise<void> {
  const db = env.DB;
  if (!db || !env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return;
  const due = await db.prepare(`SELECT id, event_type, aggregate_id, payload_json, attempts FROM outbox_events
    WHERE processed_at IS NULL AND attempts < 8
      AND (next_attempt_at IS NULL OR next_attempt_at <= CURRENT_TIMESTAMP)
      AND (claimed_at IS NULL OR claimed_at <= datetime('now', '-10 minutes'))
    ORDER BY created_at ASC LIMIT 25`).all<OutboxRow>();

  for (const event of due.results) {
    const claim = await db.prepare(`UPDATE outbox_events SET claimed_at = CURRENT_TIMESTAMP, attempts = attempts + 1
      WHERE id = ? AND processed_at IS NULL AND (claimed_at IS NULL OR claimed_at <= datetime('now', '-10 minutes'))`).bind(event.id).run();
    if (!claim.meta.changes) continue;
    try {
      const notification = await notificationForEvent(db, event, env);
      if (notification) await sendNotification(env, event.id, notification);
      await db.prepare("UPDATE outbox_events SET processed_at = CURRENT_TIMESTAMP, claimed_at = NULL, next_attempt_at = NULL, last_error = NULL WHERE id = ?").bind(event.id).run();
    } catch (error) {
      const attempt = event.attempts + 1;
      const delaySeconds = Math.min(3600, 60 * (2 ** Math.min(attempt - 1, 6)));
      const reason = error instanceof Error && /^RESEND_HTTP_\d{3}$/.test(error.message) ? error.message : "NOTIFICATION_DELIVERY_FAILED";
      await db.prepare(`UPDATE outbox_events SET claimed_at = NULL, next_attempt_at = datetime('now', ?), last_error = ? WHERE id = ?`)
        .bind(`+${delaySeconds} seconds`, reason, event.id).run();
    }
  }
}

app.notFound((context) => context.json(apiError("API route not found.", "NOT_FOUND", context.get("requestId") ?? crypto.randomUUID()), 404));
app.onError((error, context) => {
  console.error(JSON.stringify({ level: "error", requestId: context.get("requestId"), message: error.message }));
  return context.json(apiError("Unexpected service error.", "INTERNAL_ERROR", context.get("requestId") ?? crypto.randomUUID()), 500);
});

export { app, processOutbox };
export default {
  fetch: app.fetch,
  scheduled(_controller: ScheduledController, env: Env, executionContext: ExecutionContext) {
    executionContext.waitUntil(processOutbox(env));
  },
} satisfies ExportedHandler<Env>;
