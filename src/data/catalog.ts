export type ProductCategory =
  | "Frames"
  | "Home Decor"
  | "Keepsakes"
  | "Gifting"
  | "Devotional";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;
  price: number | null;
  suggestedPrice?: boolean;
  customizable: boolean;
  studioType?: "mantra-frame" | "couple-frame";
  madeToOrder: boolean;
  leadTime: string;
  imagePosition: string;
  badge?: string;
  rating: number;
  reviews: number;
  details: string[];
};

export const formatPrice = (price: number | null) =>
  price === null
    ? "Price after review"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(price);

export const products: Product[] = [
  {
    id: "mantra-frame",
    slug: "personalised-mantra-frame",
    name: "Personalised Mantra Frame",
    category: "Devotional",
    shortDescription: "A serene, made-for-you frame with an approved mantra, palette and dedication.",
    description:
      "Create a devotional keepsake with a carefully typeset mantra, layered botanical details and a luminous resin finish. The composition stays production-safe while you choose the details that make it yours.",
    price: 1499,
    suggestedPrice: true,
    customizable: true,
    studioType: "mantra-frame",
    madeToOrder: true,
    leadTime: "7–10 working days",
    imagePosition: "18% center",
    badge: "Studio enabled",
    rating: 4.9,
    reviews: 18,
    details: ["8 × 10 inch frame", "Choice of approved mantras", "Personal dedication", "Gift-ready brand bag & card"],
  },
  {
    id: "wall-clock",
    slug: "emerald-bloom-wall-clock",
    name: "Emerald Bloom Wall Clock",
    category: "Home Decor",
    shortDescription: "A statement clock composed with your colors, florals and gold details.",
    description:
      "A functional artwork designed around a quiet sweep clock movement. Pick a studio palette and place approved botanicals and metallic accents inside safe design zones.",
    price: 2199,
    suggestedPrice: true,
    customizable: false,
    madeToOrder: true,
    leadTime: "10–14 working days",
    imagePosition: "47% center",
    badge: "Made to order",
    rating: 4.8,
    reviews: 12,
    details: ["10 inch round mold", "Silent sweep movement", "Gold or classic hands", "Gift-ready brand bag & card"],
  },
  {
    id: "couple-frame",
    slug: "forever-us-couple-frame",
    name: "Forever Us Couple Frame",
    category: "Frames",
    shortDescription: "A romantic photo keepsake with names, date and delicate floral inclusions.",
    description:
      "Celebrate an anniversary, engagement or a tiny everyday moment with a preserved photograph and handcrafted resin detailing.",
    price: 1799,
    suggestedPrice: true,
    customizable: true,
    studioType: "couple-frame",
    madeToOrder: true,
    leadTime: "8–12 working days",
    imagePosition: "20% center",
    badge: "Studio enabled",
    rating: 4.9,
    reviews: 24,
    details: ["Photo and text personalisation", "Premium resin finish", "Easel stand included", "Owner confirms artwork before making"],
  },
  {
    id: "nameplate",
    slug: "botanical-family-nameplate",
    name: "Botanical Family Nameplate",
    category: "Home Decor",
    shortDescription: "A welcoming nameplate layered with botanical details and metallic leaf.",
    description:
      "A warm first impression for your home, handmade with a durable base, custom lettering and a nature-inspired resin composition.",
    price: 2499,
    suggestedPrice: true,
    customizable: false,
    madeToOrder: true,
    leadTime: "12–16 working days",
    imagePosition: "21% 78%",
    badge: "Made to order",
    rating: 4.8,
    reviews: 16,
    details: ["Custom family name", "Indoor mounting set", "Approved lettering styles", "Final feasibility review included"],
  },
  {
    id: "bookmark",
    slug: "pressed-flower-bookmark",
    name: "Pressed Flower Bookmark",
    category: "Keepsakes",
    shortDescription: "A small garden held in clear resin, finished with a soft tassel.",
    description:
      "A thoughtful little keepsake for readers, teachers and return gifts. Each piece uses real dried botanicals, so no two are exactly alike.",
    price: 299,
    suggestedPrice: true,
    customizable: false,
    madeToOrder: false,
    leadTime: "Ready for pickup in 2–3 days",
    imagePosition: "70% 72%",
    badge: "Ready to gift",
    rating: 4.7,
    reviews: 31,
    details: ["Real dried flowers", "Assorted botanical composition", "Tassel included", "Ideal for return gifting"],
  },
  {
    id: "pooja-thali",
    slug: "pearl-premium-pooja-thali",
    name: "Pearl Premium Pooja Thali",
    category: "Devotional",
    shortDescription: "A celebratory pooja setting with pearl, gold and floral resin detailing.",
    description:
      "Designed for gifting and special occasions, this coordinated pooja thali is assembled around a fixed, studio-approved functional layout.",
    price: 1899,
    suggestedPrice: true,
    customizable: false,
    madeToOrder: true,
    leadTime: "8–12 working days",
    imagePosition: "86% center",
    badge: "Made to order",
    rating: 4.8,
    reviews: 9,
    details: ["Coordinated fixed layout", "Pearl and metallic detailing", "Care card included", "Decorative use guidance provided"],
  },
  {
    id: "coasters",
    slug: "ocean-gilded-coaster-set",
    name: "Ocean Gilded Coaster Set",
    category: "Gifting",
    shortDescription: "Four rich emerald coasters traced with hand-laid golden accents.",
    description:
      "A useful, luminous set for housewarmings and festive gifting, individually poured and finished by hand.",
    price: 899,
    suggestedPrice: true,
    customizable: false,
    madeToOrder: false,
    leadTime: "Ready for pickup in 2–3 days",
    imagePosition: "48% 78%",
    badge: "Ready to gift",
    rating: 4.9,
    reviews: 27,
    details: ["Set of four", "Cork feet", "Heat-resistant for warm drinkware", "Wipe-clean finish"],
  },
  {
    id: "varmala",
    slug: "varmala-preservation-frame",
    name: "Varmala Preservation Frame",
    category: "Keepsakes",
    shortDescription: "Preserve wedding florals in a composition created after careful inspection.",
    description:
      "Because every varmala arrives in a different condition, this heirloom begins with an owner review. Submit your vision, then receive feasibility, timing and pricing guidance.",
    price: null,
    customizable: false,
    madeToOrder: true,
    leadTime: "Timeline confirmed after inspection",
    imagePosition: "18% center",
    badge: "Request a quote",
    rating: 5,
    reviews: 7,
    details: ["Material condition review", "Composition consultation", "Documented design approval", "Pickup process confirmed separately"],
  },
];

export const categories = ["All", "Frames", "Home Decor", "Keepsakes", "Gifting", "Devotional"] as const;

export const getProductBySlug = (slug: string | undefined) => products.find((product) => product.slug === slug);
