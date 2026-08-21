import { describe, expect, it } from "vitest";
import { calculateSuggestedPrice, clampElement, createDesignSnapshot, createInitialDesign, requiresOwnerReview, validateImage } from "./designEngine";
import type { DesignElement } from "./types";

describe("customizer design engine", () => {
  it("calculates all pricing on the model rather than trusting display values", () => {
    const design = createInitialDesign("mantra-frame");
    design.elements.push({
      id: "gold", kind: "decoration", label: "Gold flakes", value: "gold-flake",
      x: 20, y: 20, width: 50, height: 50, rotation: 0,
    });
    expect(calculateSuggestedPrice(design)).toBe(204900);
  });

  it("marks review templates and complex designs for the owner", () => {
    const reviewedTemplate = createInitialDesign("couple-frame", "couple-story");
    expect(requiresOwnerReview(reviewedTemplate)).toBe(true);

    const detailed = createInitialDesign("couple-frame", "couple-bloom");
    detailed.elements = Array.from({ length: 4 }, (_, index) => ({
      id: `detail-${index}`, kind: "decoration" as const, label: "Pearl", value: "pearl",
      x: 20, y: 20, width: 50, height: 50, rotation: 0,
    }));
    expect(requiresOwnerReview(detailed)).toBe(true);
  });

  it("creates a deeply immutable, JSON-serializable order snapshot", () => {
    const design = createInitialDesign("mantra-frame");
    design.elements.push({ id: "words", kind: "text", label: "Mantra", value: "ॐ नमः शिवाय", x: 100, y: 220, width: 300, height: 80, rotation: 0 });
    const snapshot = createDesignSnapshot(design);

    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.elements)).toBe(true);
    expect(Object.isFrozen(snapshot.elements[0])).toBe(true);
    expect(() => JSON.parse(JSON.stringify(snapshot))).not.toThrow();
  });

  it("keeps movable content within the correct production-safe zone", () => {
    const design = createInitialDesign("couple-frame", "couple-bloom");
    const photo: DesignElement = { id: "photo", kind: "photo", label: "Photo", value: "data:image/jpeg;base64,x", x: -900, y: 900, width: 370, height: 390, rotation: 0 };
    design.elements.push(photo);
    const bounded = clampElement(photo, design);
    expect(bounded.x).toBe(75);
    expect(bounded.y).toBe(72);
  });

  it("accepts high-resolution portrait or landscape images and rejects unsafe files", () => {
    expect(validateImage({ name: "portrait.jpg", type: "image/jpeg", size: 2_000_000, width: 1200, height: 1600 }, "couple-frame")).toBeNull();
    expect(validateImage({ name: "small.jpg", type: "image/jpeg", size: 1_000_000, width: 800, height: 600 }, "couple-frame")).toContain("1600 × 1200");
    expect(validateImage({ name: "vector.svg", type: "image/svg+xml", size: 1_000, width: 2000, height: 2000 }, "couple-frame")).toContain("JPG");
  });
});

