import { Clock3, PackageCheck, Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { formatInr } from "../features/cart";
import { TurnstileWidget, useTurnstileToken } from "../features/turnstile";
import "../styles/commerce.css";

type TrackingKind = "order" | "quote";
type TrackingItem = { productId?: string; productName?: string; name?: string; quantity: number; unitPricePaise?: number | null };
type TrackingEvent = { status: string; note?: string | null; createdAt?: string; changedAt?: string };
type TrackingRecord = {
  reference: string;
  status: string;
  totalPaise?: number | null;
  quotedPricePaise?: number | null;
  fulfillmentMethod?: string;
  estimatedReadyAt?: string | null;
  createdAt?: string;
  items?: TrackingItem[];
  history?: TrackingEvent[];
};
type TrackingState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; record: TrackingRecord; recordKind: TrackingKind };

function label(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function displayDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: value.includes("T") ? "short" : undefined }).format(date);
}

export function TrackingPage() {
  const [tracking, setTracking] = useState<TrackingState>({ kind: "idle" });
  const [recordKind, setRecordKind] = useState<TrackingKind>("order");
  const turnstile = useTurnstileToken();

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (turnstile.required && !turnstile.token) {
      setTracking({ kind: "error", message: "Complete the security check before tracking." });
      return;
    }
    const form = new FormData(event.currentTarget);
    const reference = String(form.get("reference") ?? "").trim().toUpperCase();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    setTracking({ kind: "loading" });

    try {
      const resource = recordKind === "order" ? "orders" : "quotes";
      const response = await fetch(`/api/${resource}/${encodeURIComponent(reference)}?email=${encodeURIComponent(email)}`, {
        headers: {
          accept: "application/json",
          ...(turnstile.token ? { "x-turnstile-token": turnstile.token } : {}),
        },
      });
      const result = await response.json() as { order?: TrackingRecord; quote?: TrackingRecord; error?: { message?: string } };
      const record = recordKind === "order" ? result.order : result.quote;
      if (!response.ok || !record) throw new Error(result.error?.message ?? "We could not find that reference and email combination.");
      setTracking({ kind: "success", record, recordKind });
    } catch (error) {
      setTracking({ kind: "error", message: error instanceof Error ? error.message : "Tracking is temporarily unavailable." });
      turnstile.reset();
    }
  }

  const timeline = useMemo(() => {
    if (tracking.kind !== "success") return [];
    if (tracking.record.history?.length) return tracking.record.history;
    return [{ status: tracking.record.status, createdAt: tracking.record.createdAt }];
  }, [tracking]);

  return (
    <section className="commerce-page tracking-page page-width" aria-labelledby="tracking-title">
      <header className="commerce-heading">
        <p className="eyebrow">Order updates</p>
        <h1 id="tracking-title">Track your Krishil piece.</h1>
        <p>Use the reference from your confirmation and the same email address you provided.</p>
      </header>

      <div className="tracking-layout">
        <form className="tracking-form checkout-card" onSubmit={lookup}>
          <fieldset className="tracking-kind">
            <legend>What are you tracking?</legend>
            <label className={recordKind === "order" ? "is-selected" : ""}><input type="radio" name="kind" value="order" checked={recordKind === "order"} onChange={() => setRecordKind("order")} /> Order</label>
            <label className={recordKind === "quote" ? "is-selected" : ""}><input type="radio" name="kind" value="quote" checked={recordKind === "quote"} onChange={() => setRecordKind("quote")} /> Quote request</label>
          </fieldset>
          <label className="field"><span>{recordKind === "order" ? "Order" : "Quote"} reference</span><input name="reference" autoCapitalize="characters" autoComplete="off" placeholder={recordKind === "order" ? "KRA-…" : "QUOTE-…"} required /></label>
          <label className="field"><span>Email address</span><input name="email" type="email" autoComplete="email" required /></label>
          <TurnstileWidget action="track" onTokenChange={turnstile.setToken} resetKey={turnstile.resetKey} />
          {tracking.kind === "error" && <p className="form-error" role="alert">{tracking.message}</p>}
          <button className="button button-primary button-wide" type="submit" disabled={tracking.kind === "loading"}>
            <Search size={18} aria-hidden="true" /> {tracking.kind === "loading" ? "Checking…" : "Track status"}
          </button>
          <p className="secure-note">For privacy, both the reference and email must match.</p>
        </form>

        {tracking.kind === "success" ? (
          <article className="tracking-result" aria-live="polite">
            <div className="tracking-result__head">
              <span><PackageCheck aria-hidden="true" /></span>
              <div><p className="eyebrow">{tracking.recordKind === "order" ? "Order" : "Quote request"}</p><h2>{tracking.record.reference}</h2></div>
              <strong className="status-pill">{label(tracking.record.status)}</strong>
            </div>
            <dl className="tracking-facts">
              {tracking.record.totalPaise != null && <div><dt>Order total</dt><dd>{formatInr(tracking.record.totalPaise)}</dd></div>}
              {tracking.record.quotedPricePaise != null && <div><dt>Quoted price</dt><dd>{formatInr(tracking.record.quotedPricePaise)}</dd></div>}
              {tracking.record.estimatedReadyAt && <div><dt>Expected ready date</dt><dd>{displayDate(tracking.record.estimatedReadyAt)}</dd></div>}
              {tracking.record.createdAt && <div><dt>Received</dt><dd>{displayDate(tracking.record.createdAt)}</dd></div>}
            </dl>
            {tracking.record.items && tracking.record.items.length > 0 && (
              <div className="tracking-items"><h3>Items</h3>{tracking.record.items.map((item, index) => <div key={`${item.productId ?? item.productName ?? index}`}><span>{item.productName ?? item.name ?? item.productId ?? "Krishil product"}<small>Qty {item.quantity}</small></span>{item.unitPricePaise != null && <strong>{formatInr(item.unitPricePaise * item.quantity)}</strong>}</div>)}</div>
            )}
            <div className="status-timeline"><h3><Clock3 size={18} aria-hidden="true" /> Progress</h3><ol>{timeline.map((event, index) => <li key={`${event.status}-${event.createdAt ?? event.changedAt ?? index}`}><span aria-hidden="true" /><div><strong>{label(event.status)}</strong>{event.note && <p>{event.note}</p>}<small>{displayDate(event.createdAt ?? event.changedAt)}</small></div></li>)}</ol></div>
          </article>
        ) : (
          <aside className="tracking-help"><Clock3 size={28} aria-hidden="true" /><h2>Updates from the maker</h2><p>Once your request is received, this page shows its latest production or review status. Pickup details appear when confirmed by the owner.</p></aside>
        )}
      </div>
    </section>
  );
}
