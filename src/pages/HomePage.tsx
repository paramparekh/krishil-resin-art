import { ArrowRight, Clock3, Gift, Heart, MapPin, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductCard } from "../components/layout/ProductCard";
import { CatalogNotice, useCatalog } from "../features/catalog";

export function HomePage() {
  const { products } = useCatalog();
  return (
    <>
      <section className="hero page-width">
        <div className="hero-content">
          <span className="kicker"><Sparkles size={16} /> Hand-poured in Vadodara</span>
          <h1>Turn meaningful moments into <em>art that stays.</em></h1>
          <p>Discover handcrafted resin gifts, home décor and keepsakes, thoughtfully made for the people and occasions you treasure.</p>
          <div className="button-row">
            <Link className="button button-primary" to="/shop">Shop the collection <ArrowRight size={18} /></Link>
            <Link className="button button-secondary" to="/shop?category=Gifting">Explore gifts</Link>
          </div>
          <div className="hero-trust" aria-label="Shopping benefits">
            <span><Heart size={17} /> Handmade with care</span>
            <span><MapPin size={17} /> Local Vadodara pickup</span>
          </div>
        </div>
        <div className="hero-visual">
          <img src="/resin-art-collection.png" alt="A collection of floral resin frames, a clock, tray, coasters and keepsakes" />
          <div className="floating-note"><strong>Made with heart</strong><span>Thoughtful gifts, finished by hand.</span></div>
        </div>
      </section>

      <section className="category-strip page-width" aria-label="Popular categories">
        <Link to="/shop?category=Frames"><span className="category-icon crop-frame" /><span><strong>Frames</strong><small>Moments, beautifully held</small></span></Link>
        <Link to="/shop?category=Home%20Decor"><span className="category-icon crop-clock" /><span><strong>Home décor</strong><small>Useful pieces of art</small></span></Link>
        <Link to="/shop?category=Keepsakes"><span className="category-icon crop-keepsake" /><span><strong>Keepsakes</strong><small>Tiny things to treasure</small></span></Link>
        <Link to="/shop?category=Gifting"><span className="category-icon crop-gift" /><span><strong>Gifting</strong><small>Made thoughtful</small></span></Link>
      </section>

      <section className="section page-width">
        <CatalogNotice />
        <div className="section-heading">
          <div><span className="eyebrow">Made to be remembered</span><h2>Find your next forever piece</h2></div>
          <Link className="text-link" to="/shop">See all products <ArrowRight size={17} /></Link>
        </div>
        <div className="product-grid featured-grid">
          {products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      <section className="shopping-feature">
        <div className="page-width shopping-feature-grid">
          <div className="shopping-feature-visual image-crop">
            <img src="/resin-art-collection.png" alt="Handcrafted resin gifts arranged together" />
            <div className="shopping-feature-label"><Gift size={20} /><span><strong>Gifting made thoughtful</strong><small>Something meaningful for every occasion</small></span></div>
          </div>
          <div className="shopping-feature-copy">
            <span className="kicker"><PackageCheck size={16} /> A simple way to shop</span>
            <h2>Beautiful pieces, from our hands to yours.</h2>
            <p>Browse the collection, choose your favorite, and place your order online. We will confirm when your piece is ready for pickup in Vadodara.</p>
            <div className="shopping-benefits">
              <div><span><Sparkles size={20} /></span><div><strong>Handcrafted quality</strong><small>Each resin piece is poured, finished and checked by hand.</small></div></div>
              <div><span><Clock3 size={20} /></span><div><strong>Clear making times</strong><small>See the expected lead time before placing your order.</small></div></div>
              <div><span><ShieldCheck size={20} /></span><div><strong>Owner-led service</strong><small>Quote requests and order questions are reviewed personally.</small></div></div>
            </div>
            <Link className="button button-light" to="/shop">Browse all products <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      <section className="section page-width story-section">
        <div className="story-image image-crop"><img src="/resin-art-collection.png" alt="Floral resin keepsakes arranged by the Krishil maker" /></div>
        <div className="story-copy"><span className="eyebrow">Meet the maker</span><h2>Created slowly, gifted wholeheartedly.</h2><p>Krishil Resin Art began with a love for turning flowers, photographs and meaningful words into objects that feel personal. Every piece is mixed, poured and finished by hand in Vadodara.</p><p className="note">Real botanicals and a handmade process mean subtle variations are part of the beauty—not imperfections.</p><a className="text-link" href="https://www.instagram.com/krishil_resin_art/" target="_blank" rel="noreferrer">Follow the making journey <ArrowRight size={17} /></a></div>
      </section>
    </>
  );
}
