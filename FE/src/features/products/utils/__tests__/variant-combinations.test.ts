import type { CategoryAttribute } from "@/types/catalog";

import { generateMissingVariants, suggestSku } from "../variant-combinations";

const axis = (code: string, name: string, allowedValues: string[]): CategoryAttribute => ({
  attributeDefinitionId: crypto.randomUUID(),
  code,
  name,
  dataType: "Enum",
  allowedValues,
  isVariantAxis: true,
  isRequired: true,
  displayOrder: 0,
});

const size = axis("size", "Size", ["S", "M"]);
const color = axis("color", "Color", ["Black", "Off White"]);

describe("suggestSku", () => {
  it("builds an upper-case SKU from the product name and options", () => {
    expect(suggestSku("Áo thun Basic", { size: "M", color: "Off White" })).toBe(
      "AO-THUN-BASIC-M-OFF-WHITE",
    );
  });

  it("falls back to a default prefix when the name has no usable characters", () => {
    expect(suggestSku("***", { size: "S" })).toBe("SKU-S");
  });
});

describe("generateMissingVariants", () => {
  it("creates every missing combination of the axes", () => {
    const existing = [
      { sku: "TEE-S-BLACK", price: 100, stockQuantity: 3, options: { size: "s", color: "black" } },
    ];

    const variants = generateMissingVariants([size, color], existing, "Tee", 199000);

    expect(variants.map((variant) => variant.options)).toEqual([
      { size: "S", color: "Off White" },
      { size: "M", color: "Black" },
      { size: "M", color: "Off White" },
    ]);
    expect(variants[0]).toMatchObject({ sku: "TEE-S-OFF-WHITE", price: 199000, stockQuantity: 0 });
  });

  it("returns nothing when the category has no variant axes", () => {
    expect(generateMissingVariants([], [], "Bag", 100)).toEqual([]);
  });
});
