import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Instagram, Menu, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { useCart } from "../../features/cart";

const navItems = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop", end: false },
  { to: "/track", label: "Track", end: false },
];

const privateBeta = import.meta.env.VITE_PRIVATE_BETA === "true" || import.meta.env.VITE_PRIVATE_BETA === "1";

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { itemCount } = useCart();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="announcement">
        <Sparkles aria-hidden="true" size={15} />
        <span>{privateBeta ? "Private beta · Test orders only · " : ""}Handmade in Vadodara · Local pickup available</span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="Krishil Resin Art, home">
            <img src="/krishil-logo.png" alt="" />
            <span><strong>Krishil</strong><small>Resin Art</small></span>
          </Link>
          {privateBeta && <span className="beta-badge" aria-label="Private beta environment">Private beta</span>}

          <nav className="desktop-nav" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Link className="icon-button desktop-only" to="/shop" aria-label="Search products"><Search size={20} /></Link>
            <Link className="bag-button" to="/cart" aria-label={`Open shopping bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}><ShoppingBag size={20} /><span>Bag{itemCount > 0 ? ` · ${itemCount}` : ""}</span>{itemCount > 0 && <b className="mobile-bag-count">{itemCount > 9 ? "9+" : itemCount}</b>}</Link>
            <button
              className="icon-button menu-button"
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        <nav id="mobile-menu" className={`mobile-menu ${menuOpen ? "is-open" : ""}`} aria-label="Mobile navigation">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>
          ))}
          <Link to="/owner">Owner workspace</Link>
        </nav>
      </header>

      <main id="main-content"><Outlet /></main>

      <footer className="site-footer">
        <div className="footer-grid page-width">
          <div className="footer-brand">
            <Link className="brand brand-light" to="/">
              <img src="/krishil-logo.png" alt="" />
              <span><strong>Krishil</strong><small>Resin Art</small></span>
            </Link>
            <p>Little moments, lovingly preserved in resin. Designed and handmade in Vadodara.</p>
            <a className="social-link" href="https://www.instagram.com/krishil_resin_art/" target="_blank" rel="noreferrer">
              <Instagram size={18} aria-hidden="true" /> @krishil_resin_art
            </a>
          </div>
          <div><h2>Explore</h2><Link to="/shop">All products</Link><Link to="/shop?category=Keepsakes">Keepsakes</Link><Link to="/shop?category=Gifting">Gifting</Link></div>
          <div><h2>Help</h2><Link to="/track">Track order or quote</Link><Link to="/contact">Contact</Link><Link to="/pickup">Vadodara pickup</Link><Link to="/privacy">Privacy</Link></div>
          <div><h2>Policies</h2><Link to="/cancellations">Cancellations</Link><Link to="/refunds">Refunds</Link><Link to="/grievance">Consumer grievance</Link></div>
          <div><h2>Owner</h2><Link to="/owner">Owner workspace</Link><span>Production updates</span><span>Order review</span></div>
        </div>
        <div className="footer-bottom page-width">
          <span>© 2026 Krishil Resin Art</span><span>Made by hand, made with heart.</span>
        </div>
      </footer>
    </div>
  );
}
