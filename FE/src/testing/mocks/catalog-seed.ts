import type { AttributeDataType, AttributeValue, ProductStatus } from "@/types/catalog";

export type MockBrand = {
  id: string;
  name: string;
  slug: string;
  version: number;
};

export type MockAttributeDefinition = {
  id: string;
  code: string;
  name: string;
  dataType: AttributeDataType;
  allowedValues: string[];
  isVariantAxis: boolean;
  version: number;
};

export type MockCategoryAttribute = {
  attributeDefinitionId: string;
  isRequired: boolean;
  displayOrder: number;
};

export type MockCategory = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  attributes: MockCategoryAttribute[];
  version: number;
};

export type MockVariant = {
  id: string;
  sku: string;
  price: number;
  stockQuantity: number;
  options: Record<string, string>;
  updatedAt: string;
  version: number;
};

export type MockImage = {
  id: string;
  url: string;
  contentType: string;
  sizeBytes: number;
};

export type MockProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryId: string;
  brandId: string | null;
  status: ProductStatus;
  basePrice: number;
  currency: string;
  attributes: Record<string, AttributeValue>;
  variants: MockVariant[];
  images: MockImage[];
  createdAt: string;
  updatedAt: string;
  version: number;
};

export type MockCatalog = {
  brands: MockBrand[];
  attributeDefinitions: MockAttributeDefinition[];
  categories: MockCategory[];
  products: MockProduct[];
};

const SEED_TIME = "2027-01-01T09:00:00.000Z";

const minutesAfterSeed = (minutes: number) =>
  new Date(Date.parse(SEED_TIME) + minutes * 60_000).toISOString();

const BRAND_IDS = {
  urbanLoom: "5b1c2d3e-4f50-4a61-8b72-93a4b5c6d701",
  lumenStudio: "5b1c2d3e-4f50-4a61-8b72-93a4b5c6d702",
  northwind: "5b1c2d3e-4f50-4a61-8b72-93a4b5c6d703",
};

const ATTRIBUTE_IDS = {
  size: "6c2d3e4f-5061-4b72-9c83-a4b5c6d7e801",
  color: "6c2d3e4f-5061-4b72-9c83-a4b5c6d7e802",
  material: "6c2d3e4f-5061-4b72-9c83-a4b5c6d7e803",
  sustainable: "6c2d3e4f-5061-4b72-9c83-a4b5c6d7e804",
  weight: "6c2d3e4f-5061-4b72-9c83-a4b5c6d7e805",
};

const CATEGORY_IDS = {
  apparel: "7d3e4f50-6172-4c83-8d94-b5c6d7e8f901",
  tShirts: "7d3e4f50-6172-4c83-8d94-b5c6d7e8f902",
  shoes: "7d3e4f50-6172-4c83-8d94-b5c6d7e8f903",
  sneakers: "7d3e4f50-6172-4c83-8d94-b5c6d7e8f904",
  accessories: "7d3e4f50-6172-4c83-8d94-b5c6d7e8f905",
};

const variant = (
  id: string,
  sku: string,
  price: number,
  stockQuantity: number,
  options: Record<string, string>,
): MockVariant => ({
  id,
  sku,
  price,
  stockQuantity,
  options,
  updatedAt: SEED_TIME,
  version: 1,
});

export const seedCatalog = (): MockCatalog => ({
  brands: [
    { id: BRAND_IDS.urbanLoom, name: "Urban Loom", slug: "urban-loom", version: 1 },
    { id: BRAND_IDS.lumenStudio, name: "Lumen Studio", slug: "lumen-studio", version: 1 },
    { id: BRAND_IDS.northwind, name: "Northwind Apparel", slug: "northwind-apparel", version: 1 },
  ],
  attributeDefinitions: [
    {
      id: ATTRIBUTE_IDS.size,
      code: "size",
      name: "Size",
      dataType: "Enum",
      allowedValues: ["S", "M", "L", "40", "41", "42"],
      isVariantAxis: true,
      version: 1,
    },
    {
      id: ATTRIBUTE_IDS.color,
      code: "color",
      name: "Color",
      dataType: "Enum",
      allowedValues: ["Black", "White", "Navy"],
      isVariantAxis: true,
      version: 1,
    },
    {
      id: ATTRIBUTE_IDS.material,
      code: "material",
      name: "Material",
      dataType: "Text",
      allowedValues: [],
      isVariantAxis: false,
      version: 1,
    },
    {
      id: ATTRIBUTE_IDS.sustainable,
      code: "sustainable",
      name: "Sustainable material",
      dataType: "Boolean",
      allowedValues: [],
      isVariantAxis: false,
      version: 1,
    },
    {
      id: ATTRIBUTE_IDS.weight,
      code: "weight_grams",
      name: "Weight (g)",
      dataType: "Number",
      allowedValues: [],
      isVariantAxis: false,
      version: 1,
    },
  ],
  categories: [
    {
      id: CATEGORY_IDS.apparel,
      name: "Apparel",
      slug: "apparel",
      parentId: null,
      attributes: [],
      version: 1,
    },
    {
      id: CATEGORY_IDS.tShirts,
      name: "T-Shirts",
      slug: "t-shirts",
      parentId: CATEGORY_IDS.apparel,
      attributes: [
        { attributeDefinitionId: ATTRIBUTE_IDS.size, isRequired: true, displayOrder: 0 },
        { attributeDefinitionId: ATTRIBUTE_IDS.color, isRequired: true, displayOrder: 1 },
        { attributeDefinitionId: ATTRIBUTE_IDS.material, isRequired: true, displayOrder: 2 },
        { attributeDefinitionId: ATTRIBUTE_IDS.sustainable, isRequired: false, displayOrder: 3 },
      ],
      version: 1,
    },
    {
      id: CATEGORY_IDS.shoes,
      name: "Shoes",
      slug: "shoes",
      parentId: null,
      attributes: [],
      version: 1,
    },
    {
      id: CATEGORY_IDS.sneakers,
      name: "Sneakers",
      slug: "sneakers",
      parentId: CATEGORY_IDS.shoes,
      attributes: [
        { attributeDefinitionId: ATTRIBUTE_IDS.size, isRequired: true, displayOrder: 0 },
        { attributeDefinitionId: ATTRIBUTE_IDS.color, isRequired: true, displayOrder: 1 },
        { attributeDefinitionId: ATTRIBUTE_IDS.material, isRequired: false, displayOrder: 2 },
      ],
      version: 1,
    },
    {
      id: CATEGORY_IDS.accessories,
      name: "Accessories",
      slug: "accessories",
      parentId: null,
      attributes: [
        { attributeDefinitionId: ATTRIBUTE_IDS.material, isRequired: false, displayOrder: 0 },
        { attributeDefinitionId: ATTRIBUTE_IDS.weight, isRequired: false, displayOrder: 1 },
      ],
      version: 1,
    },
  ],
  products: [
    {
      id: "8e4f5061-7283-4d94-9ea5-c6d7e8f90a01",
      name: "Essential Crew Neck Tee",
      slug: "essential-crew-neck-tee",
      description: "Soft everyday tee made from combed cotton.",
      categoryId: CATEGORY_IDS.tShirts,
      brandId: BRAND_IDS.urbanLoom,
      status: "Active",
      basePrice: 199000,
      currency: "VND",
      attributes: { material: "Cotton", sustainable: true },
      variants: [
        variant("9f506172-8394-4ea5-8fb6-d7e8f90a1b01", "TEE-CREW-M-BLACK", 199000, 24, {
          size: "M",
          color: "Black",
        }),
        variant("9f506172-8394-4ea5-8fb6-d7e8f90a1b02", "TEE-CREW-L-WHITE", 199000, 18, {
          size: "L",
          color: "White",
        }),
      ],
      images: [],
      createdAt: minutesAfterSeed(3),
      updatedAt: minutesAfterSeed(3),
      version: 1,
    },
    {
      id: "8e4f5061-7283-4d94-9ea5-c6d7e8f90a02",
      name: "Canvas Low-Top Sneakers",
      slug: "canvas-low-top-sneakers",
      description: "Breathable canvas sneakers with a vulcanised sole.",
      categoryId: CATEGORY_IDS.sneakers,
      brandId: BRAND_IDS.lumenStudio,
      status: "Active",
      basePrice: 750000,
      currency: "VND",
      attributes: { material: "Canvas" },
      variants: [
        variant("9f506172-8394-4ea5-8fb6-d7e8f90a1b03", "SNK-CANVAS-41-NAVY", 750000, 12, {
          size: "41",
          color: "Navy",
        }),
        variant("9f506172-8394-4ea5-8fb6-d7e8f90a1b04", "SNK-CANVAS-42-WHITE", 790000, 0, {
          size: "42",
          color: "White",
        }),
      ],
      images: [],
      createdAt: minutesAfterSeed(2),
      updatedAt: minutesAfterSeed(2),
      version: 1,
    },
    {
      id: "8e4f5061-7283-4d94-9ea5-c6d7e8f90a03",
      name: "Leather Crossbody Bag",
      slug: "leather-crossbody-bag",
      description: null,
      categoryId: CATEGORY_IDS.accessories,
      brandId: BRAND_IDS.northwind,
      status: "Draft",
      basePrice: 1290000,
      currency: "VND",
      attributes: { material: "Leather", weight_grams: 650 },
      variants: [],
      images: [],
      createdAt: minutesAfterSeed(1),
      updatedAt: minutesAfterSeed(1),
      version: 1,
    },
    {
      id: "8e4f5061-7283-4d94-9ea5-c6d7e8f90a04",
      name: "Heritage Oxford Tee",
      slug: "heritage-oxford-tee",
      description: "Discontinued colourway kept for order history.",
      categoryId: CATEGORY_IDS.tShirts,
      brandId: null,
      status: "Archived",
      basePrice: 159000,
      currency: "VND",
      attributes: { material: "Cotton blend" },
      variants: [
        variant("9f506172-8394-4ea5-8fb6-d7e8f90a1b05", "TEE-OXF-S-NAVY", 159000, 3, {
          size: "S",
          color: "Navy",
        }),
      ],
      images: [],
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
      version: 1,
    },
  ],
});
