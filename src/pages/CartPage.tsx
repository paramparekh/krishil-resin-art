import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { formatInr, useCart } from "../features/cart";
import "../styles/commerce.css";

export function CartPage() {
  const { items, itemCount, subtotalPaise, hasQuoteItems, removeItem, setQuantity } = useCart();

  if (items.length === 0) {
    return (
      <section className="commerce-empty page-width" aria-labelledby="empty-cart-title">
        <span className="commerce-empty__icon"><ShoppingBag aria-hidden="true" /></span>
        <p className="eyebrow">Your bag</p>
        <h1 id="empty-cart-title">Room for something meaningful.</h1>
        <p>Explore ready-to-gift pieces, or create a keepsake in the studio.</p>
        <div className="commerce-actions">
          <Link className="button button-primary" to="/shop">Shop the collection</Link>
          <Link className="button button-secondary" to="/studio">Open the studio</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="commerce-page page-width" aria-labelledby="cart-title">
      <header className="commerce-heading">
        <p className="eyebrow">Your selection</p>
        <h1 id="cart-title">Shopping bag</h1>
        <p>{itemCount} {itemCount === 1 ? "piece" : "pieces"}, handmade in Vadodara.</p>
      </header>

      <div className="cart-layout">
        <div className="cart-items" aria-label="Shopping bag items">
          {items.map((item) => (
            <article className="cart-item" key={item.id}>
              <div className="cart-item__image" aria-hidden={!item.imageUrl}>
                {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span>{item.name.slice(0, 1)}</span>}
              </div>
              <div className="cart-item__body">
                <div>
                  <p className="cart-item__type">
                    {item.customization ? "Studio design" : "Krishil collection"}
                  </p>
                  <h2>{item.name}</h2>
                  {item.customization && (
                    <p className="cart-item__meta">
                      {item.customization.productType.replaceAll("-", " ")} · Saved design
                    </p>
                  )}
                  <p className="cart-item__price">
                    {item.pricingMode === "quote" ? "Price after owner review" : formatInr(item.unitPricePaise)}
                  </p>
                </div>
                <div className="cart-item__controls">
                  <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                    <button type="button" onClick={() => setQuantity(item.id, item.quantity - 1)} aria-label="Decrease quantity"><Minus size={16} /></button>
                    <output aria-live="polite">{item.quantity}</output>
                    <button type="button" onClick={() => setQuantity(item.id, item.quantity + 1)} aria-label="Increase quantity"><Plus size={16} /></button>
                  </div>
                  <button className="remove-button" type="button" onClick={() => removeItem(item.id)}>
                    <Trash2 size={16} aria-hidden="true" /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="order-summary" aria-labelledby="summary-title">
          <h2 id="summary-title">Summary</h2>
          <div className="summary-row"><span>Priced items</span><strong>{formatInr(subtotalPaise)}</strong></div>
          <div className="summary-row"><span>Pickup</span><strong>Free</strong></div>
          {hasQuoteItems && (
            <div className="quote-notice">
              <strong>Owner review needed</strong>
              <p>Quote-based designs are sent to Krishil for feasibility, timing and final pricing before payment.</p>
            </div>
          )}
          <div className="summary-total"><span>{hasQuoteItems ? "Priced subtotal" : "Total"}</span><strong>{formatInr(subtotalPaise)}</strong></div>
          <p className="summary-note">Final production and pickup date will be confirmed with you.</p>
          <Link className="button button-primary button-wide" to="/checkout">
            {hasQuoteItems ? "Continue to review" : "Continue to checkout"}<ArrowRight size={18} />
          </Link>
          <Link className="text-link" to="/shop">Continue shopping</Link>
        </aside>
      </div>
    </section>
  );
}
