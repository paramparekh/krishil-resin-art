import { customizerConfigs } from "./config";
import type { DesignElement, DesignSnapshot, DesignState, ProductType } from "./types";

export const formatInr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

export function createInitialDesign(productType: ProductType, templateId?: string): DesignState {
  const config = customizerConfigs[productType];
  const template = config.templates.find((item) => item.id === templateId) ?? config.templates[0];
  return {
    productType,
    templateId: template.id,
    paletteId: config.palettes[0].id,
    elements: [],
  };
}

export function calculateSuggestedPrice(state: DesignState): number {
  const config = customizerConfigs[state.productType];
  const template = config.templates.find((item) => item.id === state.templateId) ?? config.templates[0];
  return state.elements.reduce((total, element) => {
    if (element.kind !== "decoration") return total;
    return total + (config.decorations.find((item) => item.id === element.value)?.pricePaise ?? 0);
  }, template.basePricePaise);
}

export function requiresOwnerReview(state: DesignState): boolean {
  const config = customizerConfigs[state.productType];
  const template = config.templates.find((item) => item.id === state.templateId) ?? config.templates[0];
  return template.ownerReview || state.elements.filter((item) => item.kind === "decoration").length > 3;
}

export function clampElement(element: DesignElement, state: DesignState): DesignElement {
  const config = customizerConfigs[state.productType];
  const template = config.templates.find((item) => item.id === state.templateId) ?? config.templates[0];
  const canvas = template.canvas;
  let bounds = { x: 20, y: 20, width: canvas.width - 40, height: canvas.height - 40 };
  if (element.kind === "photo") {
    const photoZones = template.lockedZones.filter((zone) => zone.id.includes("photo"));
    const photoIndex = Math.max(0, state.elements.filter((item) => item.kind === "photo").findIndex((item) => item.id === element.id));
    bounds = photoZones[photoIndex] ?? photoZones[0] ?? bounds;
  } else if (element.kind === "text") {
    bounds = template.lockedZones.find((zone) => zone.id.includes("caption") || zone.id.includes("mantra-safe")) ?? bounds;
  }
  const width = Math.min(element.width, bounds.width);
  const height = Math.min(element.height, bounds.height);
  return {
    ...element,
    width,
    height,
    x: Math.round(Math.max(bounds.x, Math.min(element.x, bounds.x + bounds.width - width))),
    y: Math.round(Math.max(bounds.y, Math.min(element.y, bounds.y + bounds.height - height))),
  };
}

export function createDesignSnapshot(state: DesignState): DesignSnapshot {
  const copy: DesignSnapshot = {
    schemaVersion: 1,
    productType: state.productType,
    templateId: state.templateId,
    paletteId: state.paletteId,
    requiresOwnerReview: requiresOwnerReview(state),
    suggestedPricePaise: calculateSuggestedPrice(state),
    elements: state.elements.map((element) => Object.freeze({ ...element })),
  };
  Object.freeze(copy.elements);
  return Object.freeze(copy);
}

export interface ImageValidationInput {
  name: string;
  type: string;
  size: number;
  width: number;
  height: number;
}

export function validateImage(input: ImageValidationInput, productType: ProductType): string | null {
  const rule = customizerConfigs[productType].photo;
  if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(input.type)) return "Use a JPG, PNG or WebP image.";
  if (input.size > rule.maxBytes) return "Image must be smaller than 10 MB.";
  const longEdge = Math.max(input.width, input.height);
  const shortEdge = Math.min(input.width, input.height);
  const minLongEdge = Math.max(rule.minWidth, rule.minHeight);
  const minShortEdge = Math.min(rule.minWidth, rule.minHeight);
  if (longEdge < minLongEdge || shortEdge < minShortEdge) {
    return `For a crisp print, upload at least ${rule.minWidth} × ${rule.minHeight} px.`;
  }
  return null;
}
