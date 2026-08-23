export interface CatalogRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number | null;
  pricingMode: "fixed" | "quote";
  active: boolean;
}

export const fallbackCatalog: CatalogRecord[] = [
  { id: "mantra-frame", slug: "shree-krishna-mantra-frame", name: "Shree Krishna Mantra Frame", category: "Devotional", pricePaise: 149900, pricingMode: "fixed", active: true },
  { id: "wall-clock", slug: "emerald-bloom-wall-clock", name: "Emerald Bloom Wall Clock", category: "Home Decor", pricePaise: 219900, pricingMode: "fixed", active: true },
  { id: "couple-frame", slug: "forever-us-couple-frame", name: "Forever Us Photo Frame", category: "Frames", pricePaise: 179900, pricingMode: "fixed", active: true },
  { id: "nameplate", slug: "botanical-welcome-nameplate", name: "Botanical Welcome Nameplate", category: "Home Decor", pricePaise: 249900, pricingMode: "fixed", active: true },
  { id: "bookmark", slug: "pressed-flower-bookmark", name: "Pressed Flower Bookmark", category: "Keepsakes", pricePaise: 29900, pricingMode: "fixed", active: true },
  { id: "pooja-thali", slug: "pearl-premium-pooja-thali", name: "Pearl Premium Pooja Thali", category: "Devotional", pricePaise: 189900, pricingMode: "fixed", active: true },
  { id: "coasters", slug: "ocean-gilded-coaster-set", name: "Ocean Gilded Coaster Set", category: "Gifting", pricePaise: 89900, pricingMode: "fixed", active: true },
  { id: "varmala", slug: "varmala-preservation-frame", name: "Varmala Preservation Frame", category: "Keepsakes", pricePaise: null, pricingMode: "quote", active: true },
];
