export type ProductType = "mantra-frame" | "couple-frame";

export type DesignElementKind = "text" | "photo" | "decoration";

export interface Point {
  x: number;
  y: number;
}

export interface DesignElement {
  id: string;
  kind: DesignElementKind;
  label: string;
  value: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  locked?: boolean;
}

export interface DesignState {
  productType: ProductType;
  templateId: string;
  paletteId: string;
  elements: DesignElement[];
  selectedElementId?: string;
}

export interface DesignSnapshot {
  readonly schemaVersion: 1;
  readonly productType: ProductType;
  readonly templateId: string;
  readonly paletteId: string;
  readonly requiresOwnerReview: boolean;
  readonly suggestedPricePaise: number;
  readonly elements: ReadonlyArray<Readonly<DesignElement>>;
}

export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  basePricePaise: number;
  ownerReview: boolean;
  canvas: { width: number; height: number; shape: "portrait" | "landscape" };
  lockedZones: Array<{ id: string; label: string; x: number; y: number; width: number; height: number }>;
}

export interface ProductCustomizerConfig {
  type: ProductType;
  name: string;
  eyebrow: string;
  templates: TemplateConfig[];
  palettes: Array<{ id: string; name: string; colors: [string, string, string] }>;
  decorations: Array<{ id: string; name: string; symbol: string; pricePaise: number }>;
  text: { label: string; maxLength: number; placeholder: string; defaults: string[] };
  photo: { maxCount: number; minWidth: number; minHeight: number; maxBytes: number };
}

