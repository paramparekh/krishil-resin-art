import { ArrowUpRight, Palette, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice, type Product } from "../../data/catalog";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link className="product-card-image image-crop" to={`/products/${product.slug}`} style={{ "--image-position": product.imagePosition } as React.CSSProperties}>
        <img src="/resin-art-collection.png" alt="" />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {product.customizable && <span className="custom-icon" aria-label="Customizable"><Palette size={17} /></span>}
      </Link>
      <div className="product-card-content">
        <span className="eyebrow">{product.category}</span>
        <h3><Link to={`/products/${product.slug}`}>{product.name}</Link></h3>
        <p>{product.shortDescription}</p>
        <div className="product-meta">
          <div>
            <strong>{formatPrice(product.price)}</strong>
            {product.suggestedPrice && <small>Suggested launch price</small>}
          </div>
          <span className="rating"><Star size={15} fill="currentColor" /> {product.rating}</span>
        </div>
        <Link className="card-link" to={product.customizable ? `/studio/${product.studioType}` : `/products/${product.slug}`}>
          {product.customizable ? "Customize this" : product.price === null ? "Request details" : "View product"}
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </article>
  );
}
