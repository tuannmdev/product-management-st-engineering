import type { CategoryAttribute } from "@/types/catalog";

import {
  buildAttributesSchema,
  buildAttributeValueSchema,
  buildVariantOptionsSchema,
  normalizeAttributeValue,
  splitCategoryAttributes,
  TEXT_ATTRIBUTE_MAX_LENGTH,
} from "../build-attribute-schema";

const attribute = (overrides: Partial<CategoryAttribute>): CategoryAttribute => ({
  attributeDefinitionId: "4f1d2c3b-5a69-4e7f-8d90-a1b2c3d4e5f6",
  code: "material",
  name: "Material",
  dataType: "Text",
  allowedValues: [],
  isVariantAxis: false,
  isRequired: false,
  displayOrder: 0,
  ...overrides,
});

const firstIssue = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("buildAttributeValueSchema", () => {
  it("accepts an empty optional value", () => {
    const schema = buildAttributeValueSchema(attribute({}));

    expect(schema.safeParse(null).success).toBe(true);
    expect(schema.safeParse("").success).toBe(true);
  });

  it("rejects blank values for required attributes", () => {
    const schema = buildAttributeValueSchema(attribute({ isRequired: true }));

    expect(firstIssue(schema.safeParse("   "))).toBe("Material is required");
    expect(firstIssue(schema.safeParse(null))).toBe("Material is required");
    expect(schema.safeParse("Cotton").success).toBe(true);
  });

  it("limits the length of text values", () => {
    const schema = buildAttributeValueSchema(attribute({}));

    expect(schema.safeParse("a".repeat(TEXT_ATTRIBUTE_MAX_LENGTH)).success).toBe(true);
    expect(firstIssue(schema.safeParse("a".repeat(TEXT_ATTRIBUTE_MAX_LENGTH + 1)))).toBe(
      `Material must be at most ${TEXT_ATTRIBUTE_MAX_LENGTH} characters`,
    );
  });

  it("requires numbers for number attributes", () => {
    const schema = buildAttributeValueSchema(
      attribute({ code: "weight", name: "Weight", dataType: "Number" }),
    );

    expect(schema.safeParse(650).success).toBe(true);
    expect(schema.safeParse("650").success).toBe(false);
    expect(schema.safeParse(Number.POSITIVE_INFINITY).success).toBe(false);
  });

  it("only accepts allowed values for enum attributes", () => {
    const schema = buildAttributeValueSchema(
      attribute({ code: "fit", name: "Fit", dataType: "Enum", allowedValues: ["Slim", "Regular"] }),
    );

    expect(schema.safeParse("Slim").success).toBe(true);
    expect(firstIssue(schema.safeParse("Loose"))).toBe("Choose one of: Slim, Regular");
  });

  it("treats false as a valid value for a required boolean", () => {
    const schema = buildAttributeValueSchema(
      attribute({ code: "organic", name: "Organic", dataType: "Boolean", isRequired: true }),
    );

    expect(schema.safeParse(false).success).toBe(true);
    expect(schema.safeParse("yes").success).toBe(false);
  });
});

describe("buildAttributesSchema", () => {
  it("validates descriptive attributes and ignores variant axes", () => {
    const schema = buildAttributesSchema([
      attribute({ isRequired: true }),
      attribute({
        code: "size",
        name: "Size",
        dataType: "Enum",
        allowedValues: ["S", "M"],
        isVariantAxis: true,
        isRequired: true,
      }),
    ]);

    const result = schema.safeParse({ material: "" });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["material"], message: "Material is required" }),
    ]);
    expect(schema.safeParse({ material: "Cotton" }).success).toBe(true);
  });
});

describe("buildVariantOptionsSchema", () => {
  const size = attribute({
    code: "size",
    name: "Size",
    dataType: "Enum",
    allowedValues: ["S", "M"],
    isVariantAxis: true,
  });

  it("requires a value for every axis", () => {
    const result = buildVariantOptionsSchema([size]).safeParse({ size: null });

    expect(firstIssue(result)).toBe("Size is required");
  });

  it("rejects values outside the allowed list", () => {
    const result = buildVariantOptionsSchema([size]).safeParse({ size: "XL" });

    expect(firstIssue(result)).toBe("Choose one of: S, M");
  });
});

describe("splitCategoryAttributes", () => {
  it("separates descriptive attributes from variant axes", () => {
    const material = attribute({});
    const size = attribute({ code: "size", isVariantAxis: true });

    expect(splitCategoryAttributes([material, size])).toEqual({
      descriptive: [material],
      axes: [size],
    });
  });
});

describe("normalizeAttributeValue", () => {
  it("converts stored values to form values", () => {
    expect(normalizeAttributeValue(attribute({ dataType: "Number" }), "42")).toBe(42);
    expect(normalizeAttributeValue(attribute({ dataType: "Number" }), "abc")).toBeNull();
    expect(normalizeAttributeValue(attribute({ dataType: "Boolean" }), "true")).toBe(true);
    expect(normalizeAttributeValue(attribute({ dataType: "Boolean" }), undefined)).toBe(false);
    expect(normalizeAttributeValue(attribute({}), 12)).toBe("12");
    expect(normalizeAttributeValue(attribute({}), null)).toBeNull();
  });
});
