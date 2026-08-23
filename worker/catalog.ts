export interface CatalogRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  pricePaise: number | null;
  pricingMode: "fixed" | "quote";
  active: boolean;
  featured: boolean;
  stockStatus: "ready" | "made_to_order" | "out_of_stock";
  leadTimeDays: number;
  careInstructions: string;
  imageUrl: string | null;
  sortOrder: number;
}

const base = { shortDescription: "", description: "", active: true, featured: false, stockStatus: "made_to_order" as const, leadTimeDays: 7, careInstructions: "Keep away from direct heat and clean gently with a soft dry cloth.", imageUrl: null };

export const fallbackCatalog: CatalogRecord[] = [
  { ...base, id: "mantra-frame", slug: "shree-krishna-mantra-frame", name: "Shree Krishna Mantra Frame", category: "Devotional", pricePaise: 149900, pricingMode: "fixed", sortOrder: 10 },
  { ...base, id: "wall-clock", slug: "emerald-bloom-wall-clock", name: "Emerald Bloom Wall Clock", category: "Home Decor", pricePaise: 219900, pricingMode: "fixed", sortOrder: 20 },
  { ...base, id: "couple-frame", slug: "forever-us-couple-frame", name: "Forever Us Photo Frame", category: "Frames", pricePaise: 179900, pricingMode: "fixed", sortOrder: 30 },
  { ...base, id: "nameplate", slug: "botanical-welcome-nameplate", name: "Botanical Welcome Nameplate", category: "Home Decor", pricePaise: 249900, pricingMode: "fixed", sortOrder: 40 },
  { ...base, id: "bookmark", slug: "pressed-flower-bookmark", name: "Pressed Flower Bookmark", category: "Keepsakes", pricePaise: 29900, pricingMode: "fixed", sortOrder: 50 },
  { ...base, id: "pooja-thali", slug: "pearl-premium-pooja-thali", name: "Pearl Premium Pooja Thali", category: "Devotional", pricePaise: 189900, pricingMode: "fixed", sortOrder: 60 },
  { ...base, id: "coasters", slug: "ocean-gilded-coaster-set", name: "Ocean Gilded Coaster Set", category: "Gifting", pricePaise: 89900, pricingMode: "fixed", sortOrder: 70 },
  { ...base, id: "varmala", slug: "varmala-preservation-frame", name: "Varmala Preservation Frame", category: "Keepsakes", pricePaise: null, pricingMode: "quote", sortOrder: 80 },
];
