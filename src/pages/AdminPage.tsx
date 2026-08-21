import { AlertTriangle, CalendarClock, Check, Clock3, IndianRupee, PackageCheck, Search, Send, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { formatInr } from "../features/cart";
import "../styles/admin.css";

type OrderStatus = "received" | "owner_review" | "in_production" | "ready_for_pickup" | "delayed";

interface OwnerOrder {
  reference: string;
  customerName: string;
  customerPhone: string;
  item: string;
  amountPaise: number | null;
  status: OrderStatus;
  promisedDate: string;
  createdLabel: string;
  isCustom: boolean;
}

const fixtureOrders: OwnerOrder[] = [
  { reference: "KRA-260821-A7C2", customerName: "Aarohi Shah", customerPhone: "+91 98••• ••214", item: "Personalised Mantra Frame", amountPaise: 149900, status: "owner_review", promisedDate: "29 Aug", createdLabel: "Today, 11:40 AM", isCustom: true },
  { reference: "KRA-260820-D4F1", customerName: "Riya Patel", customerPhone: "+91 99••• ••806", item: "Emerald Bloom Wall Clock", amountPaise: 219900, status: "in_production", promisedDate: "31 Aug", createdLabel: "Yesterday", isCustom: true },
  { reference: "KRA-260818-B9E5", customerName: "Nisha Desai", customerPhone: "+91 97••• ••410", item: "Pressed Flower Bookmark × 4", amountPaise: 119600, status: "ready_for_pickup", promisedDate: "22 Aug", createdLabel: "18 Aug", isCustom: false },
  { reference: "QUOTE-260817-C2D8", customerName: "Meera Joshi", customerPhone: "+91 96••• ••178", item: "Varmala Preservation Frame", amountPaise: null, status: "owner_review", promisedDate: "Needs response", createdLabel: "17 Aug", isCustom: true },
];

const statusLabels: Record<OrderStatus, string> = {
  received: "Received",
  owner_review: "Needs review",
  in_production: "In production",
  ready_for_pickup: "Ready for pickup",
  delayed: "Delayed",
};

export function AdminPage() {
  const [orders, setOrders] = useState(fixtureOrders);
  const [filter, setFilter] = useState<"all" | "attention" | "production" | "ready">("all");
  const [query, setQuery] = useState("");
  const [delayOrder, setDelayOrder] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const visibleOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesQuery = !normalizedQuery || `${order.reference} ${order.customerName} ${order.item}`.toLowerCase().includes(normalizedQuery);
      const matchesFilter = filter === "all" ||
        (filter === "attention" && (order.status === "owner_review" || order.status === "delayed")) ||
        (filter === "production" && order.status === "in_production") ||
        (filter === "ready" && order.status === "ready_for_pickup");
      return matchesQuery && matchesFilter;
    });
  }, [filter, orders, query]);

  function updateStatus(reference: string, status: OrderStatus) {
    setOrders((current) => current.map((order) => order.reference === reference ? { ...order, status } : order));
    setNotice(`${reference} moved to ${statusLabels[status].toLowerCase()}.`);
  }

  function saveDelay(reference: string, form: HTMLFormElement) {
    const data = new FormData(form);
    const newDate = String(data.get("newDate") ?? "");
    const message = String(data.get("message") ?? "").trim();
    setOrders((current) => current.map((order) => order.reference === reference ? { ...order, status: "delayed", promisedDate: newDate || order.promisedDate } : order));
    setDelayOrder(null);
    setNotice(`Delay saved. Customer message queued${message ? `: “${message}”` : "."}`);
  }

  const reviewCount = orders.filter((order) => order.status === "owner_review").length;
  const productionCount = orders.filter((order) => order.status === "in_production").length;
  const readyCount = orders.filter((order) => order.status === "ready_for_pickup").length;
  const knownRevenue = orders.reduce((sum, order) => sum + (order.amountPaise ?? 0), 0);

  return (
    <section className="admin-page" aria-labelledby="owner-title">
      <header className="admin-hero">
        <div><p className="eyebrow">Owner workspace · Preview data</p><h1 id="owner-title">Good afternoon, Krishil.</h1><p>Focus on the pieces that need a decision today.</p></div>
        <span className="admin-demo-badge"><Sparkles size={15} /> Demo workspace</span>
      </header>

      <div className="admin-stats" aria-label="Order summary">
        <button type="button" onClick={() => setFilter("attention")}><span><AlertTriangle /></span><strong>{reviewCount}</strong><small>Need review</small></button>
        <button type="button" onClick={() => setFilter("production")}><span><Clock3 /></span><strong>{productionCount}</strong><small>In production</small></button>
        <button type="button" onClick={() => setFilter("ready")}><span><PackageCheck /></span><strong>{readyCount}</strong><small>Ready for pickup</small></button>
        <div><span><IndianRupee /></span><strong>{formatInr(knownRevenue)}</strong><small>Visible order value</small></div>
      </div>

      <section className="owner-orders" aria-labelledby="orders-title">
        <div className="owner-orders__heading">
          <div><h2 id="orders-title">Orders & requests</h2><p>Customer details are masked in this gift preview.</p></div>
          <label className="admin-search"><Search size={17} /><span className="sr-only">Search orders</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search orders" /></label>
        </div>
        <div className="admin-filters" role="group" aria-label="Filter orders">
          {(["all", "attention", "production", "ready"] as const).map((value) => <button className={filter === value ? "is-active" : ""} type="button" key={value} onClick={() => setFilter(value)}>{value === "all" ? "All" : value === "attention" ? "Needs attention" : value === "production" ? "In production" : "Ready"}</button>)}
        </div>
        {notice && <p className="owner-notice" role="status"><Check size={16} /> {notice}</p>}

        <div className="order-card-list">
          {visibleOrders.length === 0 && <div className="owner-empty"><PackageCheck /><h3>Nothing in this view</h3><p>Try another filter or search term.</p></div>}
          {visibleOrders.map((order) => (
            <article className="owner-order-card" key={order.reference}>
              <div className="owner-order-card__top">
                <div><span className={`status-pill status-${order.status}`}>{statusLabels[order.status]}</span><p>{order.createdLabel}</p></div>
                <strong>{order.amountPaise === null ? "Quote pending" : formatInr(order.amountPaise)}</strong>
              </div>
              <div className="owner-order-card__main">
                <p className="order-reference">{order.reference}</p><h3>{order.item}</h3><p>{order.customerName} · {order.customerPhone}</p>
                <div className="owner-order-meta"><span><CalendarClock size={16} /> {order.promisedDate}</span>{order.isCustom && <span>Custom design</span>}</div>
              </div>
              {delayOrder === order.reference ? (
                <form className="delay-form" onSubmit={(event) => { event.preventDefault(); saveDelay(order.reference, event.currentTarget); }}>
                  <strong>Update the customer</strong>
                  <label><span>New expected date</span><input name="newDate" type="date" required /></label>
                  <label><span>Message</span><textarea name="message" rows={2} maxLength={240} defaultValue={`We’re taking a little more time to finish your ${order.item} beautifully. We’ll update you again soon.`} required /></label>
                  <div><button type="button" className="button button-secondary" onClick={() => setDelayOrder(null)}>Cancel</button><button className="button button-primary" type="submit"><Send size={16} /> Save & queue message</button></div>
                </form>
              ) : (
                <div className="owner-order-actions">
                  {order.status === "owner_review" && <button className="button button-primary" type="button" onClick={() => updateStatus(order.reference, "in_production")}>Approve & start</button>}
                  {order.status === "in_production" && <button className="button button-primary" type="button" onClick={() => updateStatus(order.reference, "ready_for_pickup")}>Mark ready</button>}
                  <button className="button button-secondary" type="button" onClick={() => setDelayOrder(order.reference)}>Report delay</button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
      <p className="admin-footnote">This owner workspace uses sample data until authentication, notifications and business policies are connected.</p>
    </section>
  );
}
