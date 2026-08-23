import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ProductCard } from "../components/layout/ProductCard";
import { CatalogNotice, useCatalog } from "../features/catalog";

type Sort = "featured" | "price-low" | "price-high" | "name";

export function ShopPage() {
  const { products, categories: catalogCategories } = useCatalog();
  const categories = ["All", ...catalogCategories];
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");
  const [category, setCategory] = useState<string>(
    initialCategory ?? "All",
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("featured");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return products
      .filter((product) => category === "All" || product.category === category)
      .filter((product) => !normalized || `${product.name} ${product.shortDescription} ${product.category}`.toLowerCase().includes(normalized))
      .sort((a, b) => {
        if (sort === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
        if (sort === "price-high") return (b.price ?? -1) - (a.price ?? -1);
        if (sort === "name") return a.name.localeCompare(b.name);
        return products.indexOf(a) - products.indexOf(b);
      });
  }, [category, query, sort]);

  const chooseCategory = (next: string) => {
    setCategory(next);
    setSearchParams(next === "All" ? {} : { category: next });
  };

  return (
    <div className="shop-page page-width">
      <header className="page-hero compact">
        <span className="eyebrow">The collection</span>
        <h1>Pieces with a little more meaning.</h1>
        <p>Discover ready-to-gift favorites, thoughtful keepsakes, and handcrafted pieces made to order.</p>
      </header>

      <div className="shop-toolbar">
        <label className="search-field"><Search size={19} /><span className="sr-only">Search products</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={18} /></button>}</label>
        <label className="sort-field"><SlidersHorizontal size={18} /><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select></label>
      </div>

      <CatalogNotice />

      <div className="filter-row" aria-label="Product categories">
        <div className="chip-scroll">{categories.map((item) => <button className={category === item ? "active" : ""} type="button" key={item} onClick={() => chooseCategory(item)}>{item}</button>)}</div>
      </div>

      <div className="results-line" aria-live="polite"><strong>{filtered.length} {filtered.length === 1 ? "piece" : "pieces"}</strong><span>Handmade in Vadodara</span></div>
      {filtered.length ? <div className="product-grid">{filtered.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="empty-state"><PaletteIcon /><h2>No pieces found</h2><p>Try a different category or search phrase.</p><button className="button button-secondary" type="button" onClick={() => { setQuery(""); chooseCategory("All"); }}>Clear filters</button></div>}
    </div>
  );
}

function PaletteIcon() {
  return <span aria-hidden="true" className="empty-icon">✦</span>;
}
