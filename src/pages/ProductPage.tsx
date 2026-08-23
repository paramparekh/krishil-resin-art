import { ArrowLeft, Check, ChevronRight, Clock3, Heart, MapPin, Minus, Package, Plus, ShieldCheck, Star } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductCard } from "../components/layout/ProductCard";
import { formatPrice } from "../data/catalog";
import { CatalogNotice, useCatalog } from "../features/catalog";
import { useCart } from "../features/cart";
import { NotFoundPage } from "./NotFoundPage";

export function ProductPage() {
  const { slug } = useParams();
  const { products, getProductBySlug, loading } = useCatalog();
  const product = getProductBySlug(slug);
  const [quantity, setQuantity] = useState(1);
  const [saved, setSaved] = useState(false);
  const { addItem } = useCart();
  const navigate = useNavigate();

  if (!product && loading) return <section className="commerce-empty page-width"><p role="status">Loading product…</p></section>;
  if (!product) return <NotFoundPage />;

  const recommendations = products.filter((item) => item.category === product.category && item.id !== product.id).concat(products.filter((item) => item.category !== product.category && item.id !== product.id)).slice(0, 3);

  const addProduct = () => {
    if (product.stockStatus === "out_of_stock") return;
    addItem({
      id: `catalog-${product.id}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl ?? "/resin-art-collection.png",
      imagePosition: product.imagePosition,
      unitPricePaise: (product.price ?? 0) * 100,
      pricingMode: product.price === null ? "quote" : "fixed",
      quantity: product.price === null ? 1 : quantity,
    });
    navigate("/cart");
  };

  return (
    <div className="product-page page-width">
      <CatalogNotice />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/shop"><ArrowLeft size={16} /> Shop</Link><ChevronRight size={14} /><span>{product.category}</span>
      </nav>
      <div className="product-layout">
        <div className="product-gallery">
          <div className="product-main-image image-crop" style={{ "--image-position": product.imagePosition } as React.CSSProperties}>
            <img src={product.imageUrl ?? "/resin-art-collection.png"} alt={`${product.name}, handcrafted by Krishil Resin Art`} />
            {product.badge && <span className="product-badge">{product.badge}</span>}
          </div>
          <div className="product-thumbnails" aria-label="Product views">
            {[product.imagePosition, "50% center", "20% 75%"].map((position, index) => <button type="button" className={index === 0 ? "active image-crop" : "image-crop"} key={position} aria-label={`View ${index + 1}`}><img src={product.imageUrl ?? "/resin-art-collection.png"} alt="" style={{ objectPosition: position }} /></button>)}
          </div>
        </div>
        <div className="product-info">
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="product-rating"><span><Star size={16} fill="currentColor" /> {product.rating}</span><a href="#details">{product.reviews} customer notes</a></div>
          <div className="product-price"><strong>{formatPrice(product.price)}</strong>{product.suggestedPrice && <span>Suggested launch price · final price set by owner</span>}</div>
          <p className="product-description">{product.description}</p>

          <div className="product-actions">
            {product.stockStatus === "out_of_stock" ? (
              <button className="button button-secondary button-wide" type="button" disabled>Currently unavailable</button>
            ) : product.price === null ? (
              <button className="button button-primary button-wide" type="button" onClick={addProduct}>Request a quote <ChevronRight size={19} /></button>
            ) : (
              <>
                <div className="quantity-control" aria-label="Quantity"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity"><Minus size={17} /></button><span>{quantity}</span><button type="button" onClick={() => setQuantity((value) => Math.min(10, value + 1))} aria-label="Increase quantity"><Plus size={17} /></button></div>
                <button className="button button-primary button-grow" type="button" onClick={addProduct}>Add to bag · {formatPrice((product.price ?? 0) * quantity)}</button>
              </>
            )}
            <button className={`wishlist-button ${saved ? "is-saved" : ""}`} type="button" aria-pressed={saved} aria-label={saved ? "Remove from favorites" : "Save to favorites"} onClick={() => setSaved((value) => !value)}><Heart size={20} fill={saved ? "currentColor" : "none"} /></button>
          </div>

          <div className="fulfillment-list">
            <div><Clock3 size={20} /><span><strong>Making time</strong><small>{product.leadTime}</small></span></div>
            <div><MapPin size={20} /><span><strong>Fulfilment</strong><small>Local Vadodara pickup at launch</small></span></div>
            <div><Package size={20} /><span><strong>Packaging</strong><small>Krishil brand bag and card</small></span></div>
          </div>
        </div>
      </div>

      <section id="details" className="product-details-section">
        <div><span className="eyebrow">In the details</span><h2>Handmade with intention.</h2><p>Each item is poured and finished by hand. Natural flowers, pigments and metallic leaf settle a little differently in every piece, making yours genuinely one of a kind.</p></div>
        <ul>{product.details.map((detail) => <li key={detail}><span><Check size={15} /></span>{detail}</li>)}</ul>
        <div className="care-card"><ShieldCheck size={24} /><div><strong>Carefully finished</strong><p>{product.careInstructions ?? "Every made-to-order piece is checked by the owner for quality before it is prepared for pickup."}</p></div></div>
      </section>

      <section className="section recommendations">
        <div className="section-heading"><div><span className="eyebrow">You may also love</span><h2>More handcrafted pieces</h2></div><Link className="text-link" to="/shop">View all <ChevronRight size={17} /></Link></div>
        <div className="product-grid product-grid-three">{recommendations.map((item) => <ProductCard key={item.id} product={item} />)}</div>
      </section>
    </div>
  );
}
