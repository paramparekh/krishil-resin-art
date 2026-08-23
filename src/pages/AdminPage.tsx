import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardList,
  Clock3,
  IndianRupee,
  LoaderCircle,
  PackageCheck,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Store,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminApiError,
  adminApi,
  ORDER_STATUSES,
  QUOTE_STATUSES,
  type AdminOrder,
  type AdminProduct,
  type AdminQuote,
  type OrderStatus,
  type ProductWrite,
  type QuoteStatus,
} from "../features/admin";
import { formatInr } from "../features/cart";
import "../styles/admin.css";

type AdminTab = "orders" | "quotes" | "catalogue";
type LoadState = "loading" | "ready" | "error";
type OrderFilter = "all" | OrderStatus;
type QuoteFilter = "all" | QuoteStatus;

const orderLabels: Record<OrderStatus, string> = {
  received: "Received",
  confirmed: "Confirmed",
  in_production: "In production",
  delayed: "Delayed",
  ready_for_pickup: "Ready for pickup",
  completed: "Completed",
  cancelled: "Cancelled",
};

const quoteLabels: Record<QuoteStatus, string> = {
  owner_review: "Needs review",
  contacted: "Contacted",
  accepted: "Accepted",
  declined: "Declined",
};

const orderNext: Record<OrderStatus, OrderStatus[]> = {
  received: ["confirmed", "cancelled"],
  confirmed: ["in_production", "cancelled"],
  in_production: ["delayed", "ready_for_pickup", "cancelled"],
  delayed: ["in_production", "ready_for_pickup", "cancelled"],
  ready_for_pickup: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

function formatDate(value: string | null | undefined, includeTime = false) {
  if (!value) return "Not set";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

function errorMessage(error: unknown) {
  if (error instanceof AdminApiError && error.status === 401) return "Your owner session has expired. Sign in through Cloudflare Access, then retry.";
  if (error instanceof AdminApiError && error.status === 403) return "This email is not allowed to use the owner workspace.";
  return error instanceof Error ? error.message : "Something went wrong while loading the owner workspace.";
}

function StatePanel({ state, error, onRetry, empty, children }: {
  state: LoadState;
  error: string;
  onRetry: () => void;
  empty: boolean;
  children: React.ReactNode;
}) {
  if (state === "loading") return <div className="admin-state" role="status"><LoaderCircle className="spin" /><h2>Loading live data…</h2><p>Connecting securely to the owner service.</p></div>;
  if (state === "error") return <div className="admin-state admin-state--error" role="alert"><AlertTriangle /><h2>We could not load this view</h2><p>{error}</p><button className="button button-primary" type="button" onClick={onRetry}><RefreshCw size={17} /> Retry</button></div>;
  if (empty) return <div className="admin-state"><ClipboardList /><h2>Nothing here yet</h2><p>New activity will appear here automatically.</p><button className="button button-secondary" type="button" onClick={onRetry}><RefreshCw size={17} /> Refresh</button></div>;
  return <>{children}</>;
}

function OrderDetail({ order, busy, onClose, onSave }: {
  order: AdminOrder;
  busy: boolean;
  onClose: () => void;
  onSave: (status: OrderStatus, note: string, estimatedReadyAt?: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(order.estimatedReadyAt?.slice(0, 10) ?? "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "cancelled" && !window.confirm(`Cancel ${order.reference}? This change will be recorded.`)) return;
    await onSave(status, note.trim(), date || undefined);
    setNote("");
  }

  return <section className="admin-detail" aria-labelledby="order-detail-title">
    <div className="admin-detail__header"><button className="admin-back" type="button" onClick={onClose}><ArrowLeft /> Back to orders</button><span className={`status-pill status-${order.status}`}>{orderLabels[order.status]}</span></div>
    <div className="admin-detail__title"><div><p className="order-reference">{order.reference}</p><h2 id="order-detail-title">{order.customerName}</h2><p>Placed {formatDate(order.createdAt, true)}</p></div><strong>{formatInr(order.totalPaise)}</strong></div>
    <div className="admin-detail-grid">
      <section><h3>Customer</h3><a href={`tel:${order.phone}`}>{order.phone}</a><a href={`mailto:${order.email}`}>{order.email}</a>{order.customerNote && <p className="admin-note">“{order.customerNote}”</p>}</section>
      <section><h3>Fulfilment</h3><p>{order.fulfillmentMethod.replaceAll("_", " ")}</p><p>{order.paymentMethod.replaceAll("_", " ")}</p><p>Expected: {formatDate(order.estimatedReadyAt)}</p>{order.delayMessage && <p className="admin-note">Delay note: {order.delayMessage}</p>}</section>
    </div>
    <section className="admin-line-items"><h3>Items</h3>{order.items?.map((item) => <div key={`${item.productId}-${item.productName}`}><span><strong>{item.productName}</strong><small>Qty {item.quantity} × {formatInr(item.unitPricePaise ?? 0)}</small></span><strong>{formatInr(item.lineTotalPaise ?? (item.unitPricePaise ?? 0) * item.quantity)}</strong></div>)}</section>
    <form className="admin-action-form" onSubmit={submit}>
      <div><h3>Update order</h3><p>Every update is saved to the activity history.</p></div>
      <label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as OrderStatus)}><option value={order.status}>Current: {orderLabels[order.status]}</option>{orderNext[order.status].map((value) => <option value={value} key={value}>{orderLabels[value]}</option>)}</select></label>
      <label><span>{status === "delayed" ? "New expected date (required)" : "Expected pickup date"}</span><input type="date" value={date} required={status === "delayed"} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="field-span"><span>Owner note {status === "delayed" ? "(customer will be notified)" : "(optional)"}</span><textarea rows={3} maxLength={500} required={status === "delayed"} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <button className="button button-primary" disabled={busy || status === order.status} type="submit">{busy ? <LoaderCircle className="spin" /> : <Check />} Save update</button>
    </form>
    <section className="admin-history"><h3>Activity history</h3>{order.history?.length ? <ol>{order.history.map((entry, index) => <li key={`${entry.createdAt}-${index}`}><span className={`history-dot status-${entry.status}`} /><div><strong>{orderLabels[entry.status as OrderStatus] ?? entry.status.replaceAll("_", " ")}</strong><small>{formatDate(entry.createdAt, true)}{entry.actorEmail ? ` · ${entry.actorEmail}` : ""}</small>{entry.note && <p>{entry.note}</p>}</div></li>)}</ol> : <p>No activity has been recorded yet.</p>}</section>
  </section>;
}

function QuoteDetail({ quote, busy, onClose, onSave }: {
  quote: AdminQuote;
  busy: boolean;
  onClose: () => void;
  onSave: (status: QuoteStatus, pricePaise: number | null, date: string | null, note: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<QuoteStatus>(quote.status);
  const [price, setPrice] = useState(quote.quotedPricePaise === null ? "" : String(quote.quotedPricePaise / 100));
  const [date, setDate] = useState(quote.estimatedReadyAt?.slice(0, 10) ?? "");
  const [note, setNote] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (status === "declined" && !window.confirm(`Decline ${quote.reference}? This change will be recorded.`)) return;
    await onSave(status, price ? Math.round(Number(price) * 100) : null, date || null, note.trim());
    setNote("");
  }

  return <section className="admin-detail" aria-labelledby="quote-detail-title">
    <div className="admin-detail__header"><button className="admin-back" type="button" onClick={onClose}><ArrowLeft /> Back to quotes</button><span className={`status-pill status-${quote.status}`}>{quoteLabels[quote.status]}</span></div>
    <div className="admin-detail__title"><div><p className="order-reference">{quote.reference}</p><h2 id="quote-detail-title">{quote.customerName}</h2><p>Requested {formatDate(quote.createdAt, true)}</p></div><strong>{quote.quotedPricePaise === null ? "Price pending" : formatInr(quote.quotedPricePaise)}</strong></div>
    <div className="admin-detail-grid"><section><h3>Customer</h3><a href={`tel:${quote.phone}`}>{quote.phone}</a><a href={`mailto:${quote.email}`}>{quote.email}</a></section><section><h3>Request</h3>{quote.items.map((item) => <p key={item.productId}>{item.productName} × {item.quantity}</p>)}{quote.customerNote && <p className="admin-note">“{quote.customerNote}”</p>}</section></div>
    <form className="admin-action-form" onSubmit={submit}>
      <div><h3>Update quote</h3><p>Record the discussion and current estimate.</p></div>
      <label><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value as QuoteStatus)}>{QUOTE_STATUSES.map((value) => <option value={value} key={value}>{quoteLabels[value]}</option>)}</select></label>
      <label><span>Quoted price (₹)</span><input type="number" min="1" step="1" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      <label><span>Expected date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="field-span"><span>Owner note (optional)</span><textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <button className="button button-primary" disabled={busy} type="submit">{busy ? <LoaderCircle className="spin" /> : <Check />} Save quote</button>
    </form>
    <section className="admin-history"><h3>Activity history</h3>{quote.history?.length ? <ol>{quote.history.map((entry, index) => <li key={`${entry.createdAt}-${index}`}><span className={`history-dot status-${entry.status}`} /><div><strong>{quoteLabels[entry.status as QuoteStatus] ?? entry.status.replaceAll("_", " ")}</strong><small>{formatDate(entry.createdAt, true)}{entry.actorEmail ? ` · ${entry.actorEmail}` : ""}</small>{entry.note && <p>{entry.note}</p>}</div></li>)}</ol> : <p>No activity has been recorded yet.</p>}</section>
  </section>;
}

const emptyProduct: ProductWrite = {
  id: "",
  slug: "",
  name: "",
  category: "Gifting",
  shortDescription: "",
  description: "",
  pricePaise: 0,
  pricingMode: "fixed",
  active: false,
  featured: false,
  stockStatus: "made_to_order",
  leadTimeDays: 7,
  careInstructions: "",
  sortOrder: 100,
};

function ProductEditor({ product, busy, onClose, onSave, onUpload }: {
  product: AdminProduct | null;
  busy: boolean;
  onClose: () => void;
  onSave: (value: ProductWrite, isNew: boolean) => Promise<void>;
  onUpload: (file: File) => Promise<void>;
}) {
  const isNew = product === null;
  const [value, setValue] = useState<ProductWrite>(product ? {
    id: product.id, slug: product.slug, name: product.name, category: product.category,
    shortDescription: product.shortDescription, description: product.description,
    pricePaise: product.pricePaise, pricingMode: product.pricingMode, active: product.active,
    featured: product.featured, stockStatus: product.stockStatus, leadTimeDays: product.leadTimeDays,
    careInstructions: product.careInstructions, sortOrder: product.sortOrder,
  } : emptyProduct);
  const [price, setPrice] = useState(value.pricePaise === null ? "" : String(value.pricePaise / 100));

  function field<K extends keyof ProductWrite>(key: K, next: ProductWrite[K]) { setValue((current) => ({ ...current, [key]: next })); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    await onSave({ ...value, pricePaise: value.pricingMode === "quote" ? null : Math.round(Number(price) * 100) }, isNew);
  }
  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) await onUpload(file);
    event.target.value = "";
  }

  return <section className="admin-detail" aria-labelledby="product-editor-title">
    <div className="admin-detail__header"><button className="admin-back" type="button" onClick={onClose}><ArrowLeft /> Back to catalogue</button>{!isNew && <span className={`catalogue-visibility ${product.active ? "is-live" : ""}`}>{product.active ? "Live" : "Hidden"}</span>}</div>
    <div className="admin-detail__title"><div><p className="eyebrow">{isNew ? "New catalogue item" : "Edit catalogue item"}</p><h2 id="product-editor-title">{isNew ? "Add a product" : product.name}</h2></div>{!isNew && product.imageUrl && <img className="admin-product-thumb" src={product.imageUrl} alt="" />}</div>
    <form className="catalogue-form" onSubmit={submit}>
      <label><span>Name</span><input required maxLength={100} value={value.name} onChange={(event) => field("name", event.target.value)} /></label>
      <label><span>Category</span><input required maxLength={50} value={value.category} onChange={(event) => field("category", event.target.value)} /></label>
      <label><span>Product ID</span><input required pattern="[a-z0-9-]+" disabled={!isNew} value={value.id} onChange={(event) => field("id", event.target.value.toLowerCase())} /></label>
      <label><span>URL slug</span><input required pattern="[a-z0-9-]+" value={value.slug} onChange={(event) => field("slug", event.target.value.toLowerCase())} /></label>
      <label className="field-span"><span>Short description</span><textarea required maxLength={180} rows={2} value={value.shortDescription} onChange={(event) => field("shortDescription", event.target.value)} /></label>
      <label className="field-span"><span>Full description</span><textarea required maxLength={1200} rows={4} value={value.description} onChange={(event) => field("description", event.target.value)} /></label>
      <label><span>Pricing mode</span><select value={value.pricingMode} onChange={(event) => field("pricingMode", event.target.value as ProductWrite["pricingMode"])}><option value="fixed">Fixed price</option><option value="quote">Quote required</option></select></label>
      <label><span>Price (₹)</span><input type="number" min="0" step="1" disabled={value.pricingMode === "quote"} required={value.pricingMode === "fixed"} value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      <label><span>Availability</span><select value={value.stockStatus} onChange={(event) => field("stockStatus", event.target.value as ProductWrite["stockStatus"])}><option value="ready">Ready stock</option><option value="made_to_order">Made to order</option><option value="out_of_stock">Out of stock</option></select></label>
      <label><span>Lead time (days)</span><input type="number" min="0" max="365" required value={value.leadTimeDays} onChange={(event) => field("leadTimeDays", Number(event.target.value))} /></label>
      <label><span>Display order</span><input type="number" min="0" max="9999" required value={value.sortOrder} onChange={(event) => field("sortOrder", Number(event.target.value))} /></label>
      <label className="admin-check"><input type="checkbox" checked={value.active} onChange={(event) => field("active", event.target.checked)} /><span>Visible in shop</span></label>
      <label className="admin-check"><input type="checkbox" checked={value.featured} onChange={(event) => field("featured", event.target.checked)} /><span>Featured product</span></label>
      <label className="field-span"><span>Care instructions</span><textarea required maxLength={1000} rows={3} value={value.careInstructions} onChange={(event) => field("careInstructions", event.target.value)} /></label>
      <div className="catalogue-form__actions field-span"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy} type="submit">{busy ? <LoaderCircle className="spin" /> : <Check />} Save product</button></div>
    </form>
    {!isNew && <section className="admin-image-upload"><div><h3>Product image</h3><p>JPEG, PNG or WebP, up to 5 MB.</p></div><label className="button button-secondary"><Upload size={17} /> Upload image<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={upload} /></label></section>}
  </section>;
}

export function AdminPage() {
  const [tab, setTab] = useState<AdminTab>("orders");
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [query, setQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [quoteFilter, setQuoteFilter] = useState<QuoteFilter>("all");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [quotes, setQuotes] = useState<AdminQuote[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [states, setStates] = useState<Record<AdminTab, LoadState>>({ orders: "loading", quotes: "loading", catalogue: "loading" });
  const [errors, setErrors] = useState<Record<AdminTab, string>>({ orders: "", quotes: "", catalogue: "" });
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<AdminQuote | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null | undefined>(undefined);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const setResource = useCallback((name: AdminTab, state: LoadState, error = "") => {
    setStates((current) => ({ ...current, [name]: state }));
    setErrors((current) => ({ ...current, [name]: error }));
  }, []);

  const loadOrders = useCallback(async () => { setResource("orders", "loading"); try { setOrders(await adminApi.listOrders()); setResource("orders", "ready"); } catch (error) { setResource("orders", "error", errorMessage(error)); } }, [setResource]);
  const loadQuotes = useCallback(async () => { setResource("quotes", "loading"); try { setQuotes(await adminApi.listQuotes()); setResource("quotes", "ready"); } catch (error) { setResource("quotes", "error", errorMessage(error)); } }, [setResource]);
  const loadProducts = useCallback(async () => { setResource("catalogue", "loading"); try { setProducts(await adminApi.listProducts()); setResource("catalogue", "ready"); } catch (error) { setResource("catalogue", "error", errorMessage(error)); } }, [setResource]);

  useEffect(() => { void loadOrders(); void loadQuotes(); void loadProducts(); }, [loadOrders, loadProducts, loadQuotes]);
  useEffect(() => {
    const goOnline = () => setOnline(true); const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline); window.addEventListener("offline", goOffline);
    return () => { window.removeEventListener("online", goOnline); window.removeEventListener("offline", goOffline); };
  }, []);

  const normalized = query.trim().toLowerCase();
  const visibleOrders = useMemo(() => orders.filter((order) => (orderFilter === "all" || order.status === orderFilter) && (!normalized || `${order.reference} ${order.customerName} ${order.email} ${order.phone}`.toLowerCase().includes(normalized))), [normalized, orderFilter, orders]);
  const visibleQuotes = useMemo(() => quotes.filter((quote) => (quoteFilter === "all" || quote.status === quoteFilter) && (!normalized || `${quote.reference} ${quote.customerName} ${quote.email} ${quote.phone} ${quote.items.map((item) => item.productName).join(" ")}`.toLowerCase().includes(normalized))), [normalized, quoteFilter, quotes]);
  const visibleProducts = useMemo(() => products.filter((product) => !normalized || `${product.name} ${product.category} ${product.id}`.toLowerCase().includes(normalized)), [normalized, products]);

  async function openOrder(reference: string) { setDetailLoading(true); setNotice(""); try { setSelectedOrder(await adminApi.getOrder(reference)); } catch (error) { setNotice(errorMessage(error)); } finally { setDetailLoading(false); } }
  async function openQuote(reference: string) { setDetailLoading(true); setNotice(""); try { setSelectedQuote(await adminApi.getQuote(reference)); } catch (error) { setNotice(errorMessage(error)); } finally { setDetailLoading(false); } }
  async function saveOrder(status: OrderStatus, note: string, estimatedReadyAt?: string) { if (!selectedOrder) return; setBusy(true); try { const order = await adminApi.updateOrder(selectedOrder.reference, { status, note: note || undefined, estimatedReadyAt }); setSelectedOrder(order); setOrders((current) => current.map((item) => item.reference === order.reference ? order : item)); setNotice(`${order.reference} updated.`); } catch (error) { setNotice(errorMessage(error)); } finally { setBusy(false); } }
  async function saveQuote(status: QuoteStatus, quotedPricePaise: number | null, estimatedReadyAt: string | null, note: string) { if (!selectedQuote) return; setBusy(true); try { const quote = await adminApi.updateQuote(selectedQuote.reference, { status, quotedPricePaise, estimatedReadyAt, note: note || undefined }); setSelectedQuote(quote); setQuotes((current) => current.map((item) => item.reference === quote.reference ? quote : item)); setNotice(`${quote.reference} updated.`); } catch (error) { setNotice(errorMessage(error)); } finally { setBusy(false); } }
  async function saveProduct(value: ProductWrite, isNew: boolean) { setBusy(true); try { const product = isNew ? await adminApi.createProduct(value) : await adminApi.updateProduct(value.id, value); setProducts((current) => isNew ? [...current, product].sort((a, b) => a.sortOrder - b.sortOrder) : current.map((item) => item.id === product.id ? product : item)); setSelectedProduct(product); setNotice(`${product.name} saved.`); } catch (error) { setNotice(errorMessage(error)); } finally { setBusy(false); } }
  async function uploadImage(file: File) { if (!selectedProduct) return; if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setNotice("Choose a JPEG, PNG or WebP image no larger than 5 MB."); return; } setBusy(true); try { const product = await adminApi.uploadProductImage(selectedProduct.id, file); setProducts((current) => current.map((item) => item.id === product.id ? product : item)); setSelectedProduct(product); setNotice("Product image uploaded."); } catch (error) { setNotice(errorMessage(error)); } finally { setBusy(false); } }

  const activeDetail = selectedOrder || selectedQuote || selectedProduct !== undefined;
  const hasLoadError = Object.values(states).some((state) => state === "error");
  const isLoading = Object.values(states).some((state) => state === "loading");
  const dataStatus = !online ? "Offline" : hasLoadError ? "Needs attention" : isLoading ? "Loading data" : "Live data";
  return <section className="admin-page" aria-labelledby="owner-title">
    <header className="admin-hero"><div><p className="eyebrow">Owner workspace · Private beta</p><h1 id="owner-title">Krishil operations</h1><p>Manage live orders, quote requests and the shop catalogue.</p></div><span className={`admin-live-badge${hasLoadError || !online ? " has-warning" : ""}`}><span /> {dataStatus}</span></header>
    {!online && <div className="admin-offline" role="alert"><WifiOff /> You are offline. Reconnect before saving changes.</div>}
    {notice && <div className="owner-notice" role="status"><Check /><span>{notice}</span><button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}><X /></button></div>}

    {!activeDetail && <><div className="admin-stats" aria-label="Business summary"><button type="button" onClick={() => { setTab("orders"); setOrderFilter("received"); }}><span><AlertTriangle /></span><strong>{orders.filter((item) => item.status === "received").length}</strong><small>New orders</small></button><button type="button" onClick={() => { setTab("orders"); setOrderFilter("in_production"); }}><span><Clock3 /></span><strong>{orders.filter((item) => item.status === "in_production" || item.status === "delayed").length}</strong><small>In progress</small></button><button type="button" onClick={() => { setTab("orders"); setOrderFilter("ready_for_pickup"); }}><span><PackageCheck /></span><strong>{orders.filter((item) => item.status === "ready_for_pickup").length}</strong><small>Ready for pickup</small></button><div><span><IndianRupee /></span><strong>{formatInr(orders.filter((item) => item.status !== "cancelled").reduce((sum, item) => sum + item.totalPaise, 0))}</strong><small>Visible order value</small></div></div>
      <nav className="admin-tabs" aria-label="Owner workspace sections">{(["orders", "quotes", "catalogue"] as const).map((value) => <button key={value} className={tab === value ? "is-active" : ""} type="button" onClick={() => { setTab(value); setQuery(""); }}>{value === "catalogue" ? "Catalogue" : value === "quotes" ? `Quotes (${quotes.filter((item) => item.status === "owner_review").length})` : "Orders"}</button>)}</nav>
      <section className="owner-workspace">
        <div className="owner-toolbar"><div><h2>{tab === "orders" ? "Orders" : tab === "quotes" ? "Quote requests" : "Catalogue"}</h2><p>{tab === "catalogue" ? "Control what customers can see and buy." : "Open a record to see customer details and activity."}</p></div><label className="admin-search"><Search /><span className="sr-only">Search {tab}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${tab}`} /></label>{tab === "catalogue" && <button className="button button-primary" type="button" onClick={() => setSelectedProduct(null)}><Plus /> Add product</button>}</div>
        {tab === "orders" && <><div className="admin-filters" aria-label="Filter orders">{(["all", ...ORDER_STATUSES] as const).map((value) => <button className={orderFilter === value ? "is-active" : ""} type="button" key={value} onClick={() => setOrderFilter(value)}>{value === "all" ? "All" : orderLabels[value]}</button>)}</div><StatePanel state={states.orders} error={errors.orders} onRetry={loadOrders} empty={orders.length === 0}><div className="admin-record-list">{visibleOrders.length === 0 ? <p className="admin-filter-empty">No orders match this search and filter.</p> : visibleOrders.map((order) => <article className="admin-record-card" key={order.reference}><div><span className={`status-pill status-${order.status}`}>{orderLabels[order.status]}</span><small>{formatDate(order.createdAt, true)}</small></div><p className="order-reference">{order.reference}</p><h3>{order.customerName}</h3><p>{order.phone} · {order.email}</p><footer><span><strong>{formatInr(order.totalPaise)}</strong><small>{order.paymentMethod.replaceAll("_", " ")}</small></span><button className="button button-secondary" disabled={detailLoading} type="button" onClick={() => void openOrder(order.reference)}>View order</button></footer></article>)}</div></StatePanel></>}
        {tab === "quotes" && <><div className="admin-filters" aria-label="Filter quotes">{(["all", ...QUOTE_STATUSES] as const).map((value) => <button className={quoteFilter === value ? "is-active" : ""} type="button" key={value} onClick={() => setQuoteFilter(value)}>{value === "all" ? "All" : quoteLabels[value]}</button>)}</div><StatePanel state={states.quotes} error={errors.quotes} onRetry={loadQuotes} empty={quotes.length === 0}><div className="admin-record-list">{visibleQuotes.length === 0 ? <p className="admin-filter-empty">No quote requests match this search and filter.</p> : visibleQuotes.map((quote) => <article className="admin-record-card" key={quote.reference}><div><span className={`status-pill status-${quote.status}`}>{quoteLabels[quote.status]}</span><small>{formatDate(quote.createdAt, true)}</small></div><p className="order-reference">{quote.reference}</p><h3>{quote.items.map((item) => item.productName).join(", ")}</h3><p>{quote.customerName} · {quote.phone}</p><footer><span><strong>{quote.quotedPricePaise === null ? "Price pending" : formatInr(quote.quotedPricePaise)}</strong><small>{quote.email}</small></span><button className="button button-secondary" disabled={detailLoading} type="button" onClick={() => void openQuote(quote.reference)}>Review quote</button></footer></article>)}</div></StatePanel></>}
        {tab === "catalogue" && <StatePanel state={states.catalogue} error={errors.catalogue} onRetry={loadProducts} empty={products.length === 0}><div className="catalogue-list">{visibleProducts.length === 0 ? <p className="admin-filter-empty">No products match this search.</p> : visibleProducts.map((product) => <article className="catalogue-card" key={product.id}>{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <span className="catalogue-placeholder"><Store /></span>}<div><span className={`catalogue-visibility ${product.active ? "is-live" : ""}`}>{product.active ? "Live" : "Hidden"}</span><small>#{product.sortOrder}</small><h3>{product.name}</h3><p>{product.category} · {product.stockStatus.replaceAll("_", " ")}</p><strong>{product.pricePaise === null ? "Quote required" : formatInr(product.pricePaise)}</strong></div><button type="button" aria-label={`Edit ${product.name}`} onClick={() => setSelectedProduct(product)}><Pencil /></button></article>)}</div></StatePanel>}
      </section></>}
    {selectedOrder && <OrderDetail order={selectedOrder} busy={busy || !online} onClose={() => setSelectedOrder(null)} onSave={saveOrder} />}
    {selectedQuote && <QuoteDetail quote={selectedQuote} busy={busy || !online} onClose={() => setSelectedQuote(null)} onSave={saveQuote} />}
    {selectedProduct !== undefined && <ProductEditor key={selectedProduct?.id ?? "new"} product={selectedProduct} busy={busy || !online} onClose={() => setSelectedProduct(undefined)} onSave={saveProduct} onUpload={uploadImage} />}
  </section>;
}
