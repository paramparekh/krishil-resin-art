import { ArrowRight, Heart, Move, PackageCheck, Palette, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductCard } from "../components/layout/ProductCard";
import { products } from "../data/catalog";

export function HomePage() {
  return (
    <>
      <section className="hero page-width">
        <div className="hero-content">
          <span className="kicker"><Sparkles size={16} /> Hand-poured in Vadodara</span>
          <h1>Turn your moments into <em>art that stays.</em></h1>
          <p>Shop handcrafted resin keepsakes—or compose your own in our guided customization studio.</p>
          <div className="button-row">
            <Link className="button button-primary" to="/studio">Create your piece <ArrowRight size={18} /></Link>
            <Link className="button button-secondary" to="/shop">Explore the collection</Link>
          </div>
          <div className="hero-trust" aria-label="Shopping benefits">
            <span><Heart size={17} /> Handmade with care</span>
            <span><ShieldCheck size={17} /> Owner-reviewed designs</span>
          </div>
        </div>
        <div className="hero-visual">
          <img src="/resin-art-collection.png" alt="A collection of floral resin frames, a clock, tray, coasters and keepsakes" />
          <div className="floating-note"><strong>Made for you</strong><span>Pick. Place. Personalize.</span></div>
        </div>
      </section>

      <section className="category-strip page-width" aria-label="Popular categories">
        <Link to="/shop?category=Frames"><span className="category-icon crop-frame" /><span><strong>Frames</strong><small>Moments, beautifully held</small></span></Link>
        <Link to="/shop?category=Home%20Decor"><span className="category-icon crop-clock" /><span><strong>Home décor</strong><small>Useful pieces of art</small></span></Link>
        <Link to="/shop?category=Keepsakes"><span className="category-icon crop-keepsake" /><span><strong>Keepsakes</strong><small>Tiny things to treasure</small></span></Link>
        <Link to="/shop?category=Gifting"><span className="category-icon crop-gift" /><span><strong>Gifting</strong><small>Made thoughtful</small></span></Link>
      </section>

      <section className="section page-width">
        <div className="section-heading">
          <div><span className="eyebrow">Made to be remembered</span><h2>Find your next forever piece</h2></div>
          <Link className="text-link" to="/shop">See all products <ArrowRight size={17} /></Link>
        </div>
        <div className="product-grid featured-grid">
          {products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      <section className="studio-feature">
        <div className="page-width studio-feature-grid">
          <div className="studio-demo" aria-hidden="true">
            <div className="mini-tools"><span className="active">Color</span><i /><i /><i /><span>Florals</span><b>✿</b><b>❀</b></div>
            <div className="mini-canvas"><div className="mini-art"><span>ॐ</span><small>शुभं करोति कल्याणम्</small><i>❀</i></div></div>
          </div>
          <div className="studio-copy">
            <span className="kicker"><Palette size={16} /> Krishil Studio</span>
            <h2>Your idea. Our craft. One beautiful preview.</h2>
            <p>Customize a Mantra Frame or Couple Frame using only artist-approved layouts, colors, typography, photos and decorations. It feels creative, and every result stays possible to make.</p>
            <ol className="steps-list">
              <li><span><Upload size={19} /></span><div><strong>Choose a product</strong><small>Start from a production-ready template.</small></div></li>
              <li><span><Move size={19} /></span><div><strong>Make it yours</strong><small>Tap, drag and arrange on desktop or mobile.</small></div></li>
              <li><span><PackageCheck size={19} /></span><div><strong>We make it real</strong><small>Your saved design becomes the maker's guide.</small></div></li>
            </ol>
            <Link className="button button-light" to="/studio">Open the studio <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      <section className="section page-width story-section">
        <div className="story-image image-crop"><img src="/resin-art-collection.png" alt="Floral resin keepsakes arranged in the Krishil studio" /></div>
        <div className="story-copy"><span className="eyebrow">Meet the maker</span><h2>Created slowly, gifted wholeheartedly.</h2><p>Krishil Resin Art began with a love for turning flowers, photographs and meaningful words into objects that feel personal. Every piece is mixed, poured and finished by hand in Vadodara.</p><p className="note">Real botanicals and a handmade process mean subtle variations are part of the beauty—not imperfections.</p><a className="text-link" href="https://www.instagram.com/krishil_resin_art/" target="_blank" rel="noreferrer">Follow the making journey <ArrowRight size={17} /></a></div>
      </section>
    </>
  );
}
