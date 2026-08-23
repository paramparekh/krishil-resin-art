import { CheckCircle2, Clock3, MapPin, ShieldCheck } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { formatInr, useCart } from "../features/cart";
import "../styles/commerce.css";

type PaymentMethod = "cash_on_pickup" | "online_pending";
type SubmissionState = { kind: "idle" } | { kind: "submitting" } | { kind: "error"; message: string } | { kind: "success"; reference: string; isQuote: boolean };

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `checkout-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function CheckoutPage() {
  const { items, subtotalPaise, clearCart, removeItem } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash_on_pickup");
  const [submission, setSubmission] = useState<SubmissionState>({ kind: "idle" });
  const idempotencyKey = useRef(newIdempotencyKey());
  const quoteItems = useMemo(() => items.filter((item) => item.pricingMode === "quote"), [items]);
  const fixedItems = useMemo(() => items.filter((item) => item.pricingMode === "fixed"), [items]);
  const isQuoteFlow = quoteItems.length > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = {
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
    };
    setSubmission({ kind: "submitting" });

    const selectedItems = isQuoteFlow ? quoteItems : fixedItems;
    const payloadItems = selectedItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));
    const payload = isQuoteFlow
      ? { customer, items: payloadItems, note: String(form.get("note") ?? "").trim() }
      : {
          customer,
          items: payloadItems,
          fulfillmentMethod: "vadodara_pickup",
          paymentMethod,
          note: String(form.get("note") ?? "").trim(),
        };

    try {
      const response = await fetch(isQuoteFlow ? "/api/quotes" : "/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": idempotencyKey.current },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { reference?: string; error?: { message?: string } };
      if (!response.ok || !result.reference) throw new Error(result.error?.message ?? "We could not send this request.");

      if (isQuoteFlow && fixedItems.length > 0) quoteItems.forEach((item) => removeItem(item.id));
      else clearCart();
      setSubmission({ kind: "success", reference: result.reference, isQuote: isQuoteFlow });
    } catch (error) {
      setSubmission({ kind: "error", message: error instanceof Error ? error.message : "Please try again." });
    }
  }

  if (submission.kind === "success") {
    return (
      <section className="checkout-success page-width" aria-labelledby="success-title">
        <CheckCircle2 size={44} aria-hidden="true" />
        <p className="eyebrow">{submission.isQuote ? "Request sent" : "Order received"}</p>
        <h1 id="success-title">Thank you — Krishil has it from here.</h1>
        <p>
          {submission.isQuote
            ? "The owner will review your requirements and confirm the price and pickup timing before you pay."
            : "You’ll receive confirmation and a pickup date after the owner reviews the production schedule."}
        </p>
        <div className="reference-card"><span>Your reference</span><strong>{submission.reference}</strong></div>
        <div className="commerce-actions">
          {fixedItems.length > 0 && submission.isQuote && (
            <Link
              className="button button-primary"
              to="/checkout"
              onClick={() => {
                idempotencyKey.current = newIdempotencyKey();
                setSubmission({ kind: "idle" });
              }}
            >
              Checkout remaining items
            </Link>
          )}
          <Link className="button button-secondary" to="/shop">Back to shop</Link>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="commerce-empty page-width">
        <h1>Your bag is empty.</h1><p>Add a piece before starting checkout.</p>
        <Link className="button button-primary" to="/shop">Browse products</Link>
      </section>
    );
  }

  return (
    <section className="commerce-page checkout-page page-width" aria-labelledby="checkout-title">
      <header className="commerce-heading">
        <p className="eyebrow">{isQuoteFlow ? "Quote request" : "Secure checkout"}</p>
        <h1 id="checkout-title">{isQuoteFlow ? "Tell us where to reach you" : "Pickup details"}</h1>
        <p>{isQuoteFlow ? "No payment is taken for a quote request." : "Guest checkout — no account needed."}</p>
      </header>

      {isQuoteFlow && fixedItems.length > 0 && (
        <div className="flow-notice" role="status">
          Price-on-request products are submitted first. Your {fixedItems.length} ready-price {fixedItems.length === 1 ? "item stays" : "items stay"} in the bag for a separate checkout.
        </div>
      )}

      <form className="checkout-layout" onSubmit={submit}>
        <div className="checkout-form-stack">
          <fieldset className="checkout-card">
            <legend>Contact details</legend>
            <div className="field-grid">
              <label className="field field-span"><span>Full name</span><input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>
              <label className="field"><span>Mobile number</span><input name="phone" type="tel" autoComplete="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required /></label>
              <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" maxLength={120} required /></label>
            </div>
          </fieldset>

          {!isQuoteFlow && (
            <>
              <fieldset className="checkout-card">
                <legend>How you’ll receive it</legend>
                <label className="choice-card is-selected">
                  <input type="radio" name="fulfillment" value="vadodara_pickup" defaultChecked />
                  <MapPin aria-hidden="true" /><span><strong>Vadodara pickup</strong><small>Free · Exact location and date confirmed by the owner</small></span>
                </label>
                <div className="disabled-choice"><span>Delivery across India</span><small>Coming in a later release</small></div>
              </fieldset>

              <fieldset className="checkout-card">
                <legend>Payment</legend>
                <label className={`choice-card ${paymentMethod === "cash_on_pickup" ? "is-selected" : ""}`}>
                  <input type="radio" name="payment" value="cash_on_pickup" checked={paymentMethod === "cash_on_pickup"} onChange={() => setPaymentMethod("cash_on_pickup")} />
                  <span><strong>Cash on pickup</strong><small>Pay when your order is ready</small></span>
                </label>
                <label className={`choice-card ${paymentMethod === "online_pending" ? "is-selected" : ""}`}>
                  <input type="radio" name="payment" value="online_pending" checked={paymentMethod === "online_pending"} onChange={() => setPaymentMethod("online_pending")} />
                  <span><strong>Prepaid</strong><small>Payment instructions are shared after the owner confirms your order</small></span>
                </label>
              </fieldset>
            </>
          )}

          <fieldset className="checkout-card">
            <legend>{isQuoteFlow ? "Requirement details" : "Anything we should know?"}</legend>
            <label className="field"><span className="sr-only">Order note</span><textarea name="note" rows={3} maxLength={500} placeholder="Optional note for the artist" /></label>
          </fieldset>
        </div>

        <aside className="order-summary checkout-summary">
          <h2>{isQuoteFlow ? "Quote request" : "Your order"}</h2>
          {(isQuoteFlow ? quoteItems : fixedItems).map((item) => (
            <div className="checkout-line" key={item.id}>
              <span>{item.name}<small>Qty {item.quantity}</small></span>
              <strong>{isQuoteFlow ? "Review" : formatInr(item.unitPricePaise * item.quantity)}</strong>
            </div>
          ))}
          {!isQuoteFlow && <div className="summary-total"><span>Total</span><strong>{formatInr(subtotalPaise)}</strong></div>}
          {isQuoteFlow && <div className="quote-notice"><Clock3 aria-hidden="true" /><p>Price and completion date are confirmed after the owner responds.</p></div>}
          {submission.kind === "error" && <p className="form-error" role="alert">{submission.message}</p>}
          <button className="button button-primary button-wide" type="submit" disabled={submission.kind === "submitting"}>
            {submission.kind === "submitting" ? "Sending…" : isQuoteFlow ? "Request a quote" : "Place pickup order"}
          </button>
          <p className="secure-note"><ShieldCheck size={16} aria-hidden="true" /> Your details are used only to fulfil this request.</p>
        </aside>
      </form>
    </section>
  );
}
