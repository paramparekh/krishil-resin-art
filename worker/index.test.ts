import { afterEach, describe, expect, it, vi } from "vitest";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import {
  authenticateAdmin,
  canTransitionOrder,
  canTransitionQuote,
  detectImage,
  processOutbox,
  type Env,
} from "./index";
import { createOrderSchema, createQuoteSchema, updateQuoteSchema } from "./schemas";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("production owner authentication", () => {
  it("fails closed when Access configuration is missing", async () => {
    const result = await authenticateAdmin(new Request("https://shop.example/api/admin/orders"), {});

    expect(result).toEqual({
      ok: false,
      status: 503,
      code: "SERVICE_NOT_CONFIGURED",
      message: "Owner access is not configured.",
    });
  });

  it("rejects a missing Access assertion", async () => {
    const result = await authenticateAdmin(new Request("https://shop.example/api/admin/orders"), {
      ACCESS_TEAM_DOMAIN: "krishil-test.cloudflareaccess.com",
      ACCESS_AUD: "owner-app-audience",
      OWNER_EMAILS: "owner@example.com",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(401);
  });

  it("rejects a valid Access token for an email outside the allowlist", async () => {
    const teamDomain = "https://krishil-wrong-email.cloudflareaccess.com";
    const audience = "owner-app-audience";
    const { privateKey, publicKey } = await generateKeyPair("RS256");
    const publicJwk = await exportJWK(publicKey);
    publicJwk.kid = "test-key";
    const token = await new SignJWT({ email: "intruder@example.com" })
      .setProtectedHeader({ alg: "RS256", kid: "test-key" })
      .setIssuer(teamDomain)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ keys: [publicJwk] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await authenticateAdmin(new Request("https://shop.example/api/admin/orders", {
      headers: { "cf-access-jwt-assertion": token },
    }), {
      ACCESS_TEAM_DOMAIN: teamDomain,
      ACCESS_AUD: audience,
      OWNER_EMAILS: "owner@example.com,sister@example.com",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(result).toEqual({
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      message: "This account is not approved for owner access.",
    });
  });
});

describe("local owner authentication", () => {
  it("allows the owner workspace only on loopback in development", async () => {
    await expect(authenticateAdmin(new Request("http://127.0.0.1:5173/api/admin/orders", {
      headers: { "sec-fetch-site": "same-origin" },
    }), { ENVIRONMENT: "development" })).resolves.toEqual({
      ok: true,
      email: "local-owner@krishil.local",
    });

    const crossSite = await authenticateAdmin(new Request("http://127.0.0.1:5173/api/admin/orders", {
      headers: { "sec-fetch-site": "cross-site" },
    }), { ENVIRONMENT: "development" });
    expect(crossSite).toMatchObject({ ok: false, status: 503 });
  });

  it("never enables the loopback bypass in production", async () => {
    const result = await authenticateAdmin(new Request("http://localhost:5173/api/admin/orders"), {
      ENVIRONMENT: "production",
    });
    expect(result).toMatchObject({ ok: false, status: 503, code: "SERVICE_NOT_CONFIGURED" });
  });

  it("keeps the development bearer token for non-loopback API clients", async () => {
    const request = new Request("https://dev.example/api/admin/orders", {
      headers: { authorization: "Bearer local-test-token" },
    });
    await expect(authenticateAdmin(request, {
      ENVIRONMENT: "development",
      DEV_ADMIN_TOKEN: "local-test-token",
    })).resolves.toEqual({ ok: true, email: "development-owner@krishil.local" });
  });
});

describe("checkout and quote validation", () => {
  const customer = { name: "Test Customer", email: "CUSTOMER@example.com", phone: "9876543210" };
  const items = [{ productId: "bookmark", quantity: 1 }];

  it("accepts only cash on pickup orders", () => {
    const base = { customer, items, fulfillmentMethod: "vadodara_pickup" };

    expect(createOrderSchema.safeParse({ ...base, paymentMethod: "cash_on_pickup" }).success).toBe(true);
    expect(createOrderSchema.safeParse({ ...base, paymentMethod: "online_pending" }).success).toBe(false);
    expect(createOrderSchema.safeParse({ ...base, paymentMethod: "cod" }).success).toBe(false);
  });

  it("keeps quote requests strict and validates quote updates", () => {
    const quote = createQuoteSchema.safeParse({ customer, items, unexpected: true });
    expect(quote.success).toBe(false);

    expect(updateQuoteSchema.safeParse({}).success).toBe(false);
    expect(updateQuoteSchema.safeParse({ quotedPricePaise: -1 }).success).toBe(false);
    expect(updateQuoteSchema.safeParse({ estimatedReadyAt: "15-09-2026" }).success).toBe(false);
    expect(updateQuoteSchema.safeParse({
      status: "contacted",
      quotedPricePaise: 650_000,
      estimatedReadyAt: "2026-09-15",
      note: "Customer contacted",
    }).success).toBe(true);
  });
});

describe("owner workflow transitions", () => {
  it("allows only the intended order lifecycle", () => {
    expect(canTransitionOrder("received", "confirmed")).toBe(true);
    expect(canTransitionOrder("confirmed", "in_production")).toBe(true);
    expect(canTransitionOrder("in_production", "delayed")).toBe(true);
    expect(canTransitionOrder("delayed", "ready_for_pickup")).toBe(true);
    expect(canTransitionOrder("ready_for_pickup", "completed")).toBe(true);
    expect(canTransitionOrder("received", "completed")).toBe(false);
    expect(canTransitionOrder("completed", "cancelled")).toBe(false);
    expect(canTransitionOrder("received", "received")).toBe(false);
    expect(canTransitionOrder("unknown", "confirmed")).toBe(false);
  });

  it("allows quote progress while keeping terminal states terminal", () => {
    expect(canTransitionQuote("owner_review", "contacted")).toBe(true);
    expect(canTransitionQuote("contacted", "accepted")).toBe(true);
    expect(canTransitionQuote("contacted", "declined")).toBe(true);
    expect(canTransitionQuote("accepted", "contacted")).toBe(false);
    expect(canTransitionQuote("declined", "accepted")).toBe(false);
    expect(canTransitionQuote("contacted", "contacted")).toBe(true);
    expect(canTransitionQuote("unknown", "accepted")).toBe(false);
  });
});

describe("product image validation", () => {
  it("requires the declared type and file signature to agree", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = new TextEncoder().encode("RIFF0000WEBP");

    expect(detectImage(jpeg, "image/jpeg")).toEqual({ contentType: "image/jpeg", extension: "jpg" });
    expect(detectImage(jpeg, "image/png")).toBeNull();
    expect(detectImage(png, "image/png")).toEqual({ contentType: "image/png", extension: "png" });
    expect(detectImage(webp, "image/webp")).toEqual({ contentType: "image/webp", extension: "webp" });
    expect(detectImage(new Uint8Array([1, 2, 3, 4]), "image/jpeg")).toBeNull();
  });
});

describe("scheduled outbox", () => {
  it("does not touch D1 until both Resend secrets are configured", async () => {
    const prepare = vi.fn();
    const database = Object.create(null) as D1Database;
    database.prepare = prepare;

    await processOutbox({ DB: database });
    await processOutbox({ DB: database, RESEND_API_KEY: "test-key" });
    await processOutbox({ DB: database, RESEND_FROM_EMAIL: "Krishil <orders@example.com>" });

    expect(prepare).not.toHaveBeenCalled();
  });

  it("is inert without a database even when email secrets exist", async () => {
    const env: Env = { RESEND_API_KEY: "test-key", RESEND_FROM_EMAIL: "Krishil <orders@example.com>" };
    await expect(processOutbox(env)).resolves.toBeUndefined();
  });
});
