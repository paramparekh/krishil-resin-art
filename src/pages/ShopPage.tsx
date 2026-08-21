import { Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ProductCard } from "../components/layout/ProductCard";
import { categories, products, type ProductCategory } from "../data/catalog";

type Sort = "featured" | "price-low" | "price-high" | "name";

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");
  const [category, setCategory] = useState<string>(
    initialCategory && categories.includes(initialCategory as ProductCategory) ? initialCategory : "All",
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("featured");
  const [customOnly, setCustomOnly] = useState(false);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return products
      .filter((product) => category === "All" || product.category === category)
      .filter((product) => !customOnly || product.customizable)
      .filter((product) => !normalized || `${product.name} ${product.shortDescription} ${product.category}`.toLowerCase().includes(normalized))
      .sort((a, b) => {
        if (sort === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
        if (sort === "price-high") return (b.price ?? -1) - (a.price ?? -1);
        if (sort === "name") return a.name.localeCompare(b.name);
        return Number(b.customizable) - Number(a.customizable);
      });
  }, [category, customOnly, query, sort]);

  const chooseCategory = (next: string) => {
    setCategory(next);
    setSearchParams(next === "All" ? {} : { category: next });
  };

  return (
    <div className="shop-page page-width">
      <header className="page-hero compact">
        <span className="eyebrow">The collection</span>
        <h1>Pieces with a little more meaning.</h1>
        <p>Ready-to-gift favorites, made-to-order keepsakes, and designs you can personalize in the studio.</p>
      </header>

      <div className="shop-toolbar">
        <label className="search-field"><Search size={19} /><span className="sr-only">Search products</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={18} /></button>}</label>
        <label className="sort-field"><SlidersHorizontal size={18} /><span>Sort</span><select value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select></label>
      </div>

      <div className="filter-row" aria-label="Product filters">
        <div className="chip-scroll">{categories.map((item) => <button className={category === item ? "active" : ""} type="button" key={item} onClick={() => chooseCategory(item)}>{item}</button>)}</div>
        <label className="toggle-filter"><input type="checkbox" checked={customOnly} onChange={(event) => setCustomOnly(event.target.checked)} /><span /> Studio enabled only</label>
      </div>

      <div className="results-line" aria-live="polite"><strong>{filtered.length} {filtered.length === 1 ? "piece" : "pieces"}</strong><span>Handmade in Vadodara</span></div>
      {filtered.length ? <div className="product-grid">{filtered.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="empty-state"><PaletteIcon /><h2>No pieces found</h2><p>Try a different category or search phrase.</p><button className="button button-secondary" type="button" onClick={() => { setQuery(""); setCustomOnly(false); chooseCategory("All"); }}>Clear filters</button></div>}
    </div>
  );
}

function PaletteIcon() {
  return <span aria-hidden="true" className="empty-icon">✦</span>;
}
