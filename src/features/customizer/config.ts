import type { ProductCustomizerConfig, ProductType } from "./types";

export const customizerConfigs: Record<ProductType, ProductCustomizerConfig> = {
  "mantra-frame": {
    type: "mantra-frame",
    name: "Mantra frame",
    eyebrow: "Sacred, spelling-verified layouts",
    templates: [
      {
        id: "mantra-arch",
        name: "Temple arch",
        description: "Portrait arch with a protected mantra area.",
        basePricePaise: 189900,
        ownerReview: false,
        canvas: { width: 520, height: 650, shape: "portrait" },
        lockedZones: [
          { id: "arch", label: "Locked temple arch", x: 46, y: 38, width: 428, height: 574 },
          { id: "mantra-safe", label: "Approved mantra zone", x: 104, y: 226, width: 312, height: 168 },
        ],
      },
      {
        id: "mantra-lotus",
        name: "Lotus glow",
        description: "Layered lotus backdrop with optional dedication.",
        basePricePaise: 229900,
        ownerReview: true,
        canvas: { width: 520, height: 650, shape: "portrait" },
        lockedZones: [
          { id: "lotus", label: "Locked lotus backdrop", x: 34, y: 46, width: 452, height: 558 },
          { id: "mantra-safe", label: "Approved mantra zone", x: 98, y: 202, width: 324, height: 190 },
        ],
      },
    ],
    palettes: [
      { id: "saffron-pearl", name: "Saffron pearl", colors: ["#f4c36b", "#fff4d7", "#8f3f32"] },
      { id: "emerald-gold", name: "Emerald gold", colors: ["#174f45", "#d7aa50", "#f5ead1"] },
      { id: "rose-quartz", name: "Rose quartz", colors: ["#d99b9a", "#f9e5df", "#8d4a58"] },
    ],
    decorations: [
      { id: "gold-flake", name: "Gold flakes", symbol: "✦", pricePaise: 15000 },
      { id: "lotus", name: "Lotus", symbol: "❀", pricePaise: 18000 },
      { id: "pearl", name: "Pearl cluster", symbol: "●", pricePaise: 22000 },
    ],
    text: {
      label: "Approved mantra",
      maxLength: 56,
      placeholder: "Choose a mantra",
      defaults: ["ॐ नमः शिवाय", "श्री राम जय राम जय जय राम", "ॐ गं गणपतये नमः"],
    },
    photo: { maxCount: 0, minWidth: 1600, minHeight: 1200, maxBytes: 10_000_000 },
  },
  "couple-frame": {
    type: "couple-frame",
    name: "Couple frame",
    eyebrow: "Photos, names and a date—beautifully bounded",
    templates: [
      {
        id: "couple-bloom",
        name: "Bloom portrait",
        description: "One hero photograph in a floral portrait frame.",
        basePricePaise: 249900,
        ownerReview: false,
        canvas: { width: 520, height: 650, shape: "portrait" },
        lockedZones: [
          { id: "photo-safe", label: "Photo safe area", x: 75, y: 72, width: 370, height: 390 },
          { id: "caption-safe", label: "Names and date", x: 82, y: 486, width: 356, height: 100 },
        ],
      },
      {
        id: "couple-story",
        name: "Our story",
        description: "Two-photo landscape composition for milestone moments.",
        basePricePaise: 299900,
        ownerReview: true,
        canvas: { width: 650, height: 520, shape: "landscape" },
        lockedZones: [
          { id: "photo-left", label: "Photo one", x: 58, y: 76, width: 246, height: 292 },
          { id: "photo-right", label: "Photo two", x: 346, y: 76, width: 246, height: 292 },
          { id: "caption-safe", label: "Names and date", x: 106, y: 400, width: 438, height: 72 },
        ],
      },
    ],
    palettes: [
      { id: "wine-rose", name: "Wine & rose", colors: ["#6e233b", "#df9b9e", "#f7e5db"] },
      { id: "midnight-gold", name: "Midnight gold", colors: ["#162b38", "#cf9f51", "#eee4ce"] },
      { id: "sage-pearl", name: "Sage pearl", colors: ["#607d6c", "#d9c9ac", "#f7f2e8"] },
    ],
    decorations: [
      { id: "baby-breath", name: "Baby's breath", symbol: "❊", pricePaise: 20000 },
      { id: "rose-petal", name: "Rose petals", symbol: "❀", pricePaise: 25000 },
      { id: "gold-flake", name: "Gold flakes", symbol: "✦", pricePaise: 15000 },
      { id: "pearl", name: "Pearls", symbol: "●", pricePaise: 22000 },
    ],
    text: { label: "Names & date", maxLength: 44, placeholder: "Aarav & Meera · 14.02.2026", defaults: [] },
    photo: { maxCount: 2, minWidth: 1600, minHeight: 1200, maxBytes: 10_000_000 },
  },
};

export function isProductType(value: string | undefined): value is ProductType {
  return value === "mantra-frame" || value === "couple-frame";
}

