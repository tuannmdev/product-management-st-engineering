import { http, HttpResponse } from "msw";

import { PRODUCT_STATUSES, type AttributeValue, type ProductStatus } from "@/types/catalog";

import {
  findProduct,
  isSkuTaken,
  optionsSignature,
  validateProductAttributes,
  validateVariantOptions,
} from "../catalog-rules";
import type { MockAttributeDefinition, MockProduct, MockVariant } from "../catalog-seed";
import { getDescendantCategoryIds, toProductDetails, toProductListItem } from "../catalog-views";
import { db, persistDb } from "../db";
import { withIdempotency } from "../idempotency";
import {
  apiUrl,
  businessRule,
  checkIfMatch,
  conflict,
  networkDelay,
  newId,
  notFound,
  nowIso,
  requireAdmin,
  requireAuth,
  slugify,
  validationProblem,
  withEtag,
} from "../utils";

type VariantInput = {
  sku?: string;
  price?: number;
  stockQuantity?: number;
  options?: Record<string, unknown> | null;
};

type SaveProductBody = {
  name?: string;
  slug?: string | null;
  description?: string | null;
  categoryId?: string;
  brandId?: string | null;
  basePrice?: number;
  currency?: string | null;
  status?: ProductStatus | null;
  attributes?: Record<string, unknown> | null;
  variants?: VariantInput[];
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const SORTERS: Record<string, (left: MockProduct, right: MockProduct) => number> = {
  name: (left, right) => left.name.localeCompare(right.name),
  "-name": (left, right) => right.name.localeCompare(left.name),
  price: (left, right) => left.basePrice - right.basePrice,
  "-price": (left, right) => right.basePrice - left.basePrice,
  createdAt: (left, right) => left.createdAt.localeCompare(right.createdAt),
  "-createdAt": (left, right) => right.createdAt.localeCompare(left.createdAt),
};

const parseNumber = (value: string | null) => {
  if (value === null || value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

const matchesSearch = (product: MockProduct, search: string) => {
  const term = search.toLowerCase();
  return (
    product.name.toLowerCase().includes(term) ||
    product.variants.some((variant) => variant.sku.toLowerCase().includes(term))
  );
};

type AttributeFilter = {
  code: string;
  isVariantAxis: boolean;
  value: AttributeValue;
};

const MAX_ATTRIBUTE_FILTERS = 10;
const ATTRIBUTE_PARAM_PATTERN = /^attributes\[(.+)\]$/;

const parseFilterValue = (definition: MockAttributeDefinition, raw: string) => {
  const value = raw.trim();
  switch (definition.dataType) {
    case "Text":
      return value || undefined;
    case "Number": {
      const parsed = Number(value);
      return value && Number.isFinite(parsed) ? parsed : undefined;
    }
    case "Boolean":
      return ["true", "false"].includes(value.toLowerCase())
        ? value.toLowerCase() === "true"
        : undefined;
    default:
      return definition.allowedValues.find(
        (allowed) => allowed.toLowerCase() === value.toLowerCase(),
      );
  }
};

const parseAttributeFilters = (query: URLSearchParams, errors: Record<string, string[]>) => {
  const filters: AttributeFilter[] = [];
  for (const [key, raw] of query.entries()) {
    const code = ATTRIBUTE_PARAM_PATTERN.exec(key)?.[1];
    if (!code) {
      continue;
    }
    const definition = db.attributeDefinitions.find((item) => item.code === code);
    if (!definition) {
      errors[`attributes.${code}`] = [`'${code}' is not a known attribute.`];
      continue;
    }
    const value = parseFilterValue(definition, raw);
    if (value === undefined) {
      errors[`attributes.${code}`] = [`'${raw}' is not a valid value for '${definition.name}'.`];
      continue;
    }
    filters.push({ code, isVariantAxis: definition.isVariantAxis, value });
  }
  if (filters.length > MAX_ATTRIBUTE_FILTERS) {
    errors.attributes = [`At most ${MAX_ATTRIBUTE_FILTERS} attribute filters are supported.`];
  }
  return filters;
};

const matchesAttributes = (product: MockProduct, filters: AttributeFilter[]) =>
  filters.every((filter) =>
    filter.isVariantAxis
      ? product.variants.some((variant) => variant.options[filter.code] === filter.value)
      : product.attributes[filter.code] === filter.value,
  );

const validateProduct = (body: SaveProductBody, current?: MockProduct) => {
  const errors: Record<string, string[]> = {};
  const name = body.name?.trim() ?? "";
  if (!name) {
    errors.name = ["Name is required."];
  }
  if (typeof body.basePrice !== "number" || body.basePrice < 0) {
    errors.basePrice = ["Base price must be zero or greater."];
  }
  const category = db.categories.find((item) => item.id === body.categoryId);
  if (!category) {
    errors.categoryId = ["The category does not exist."];
  }
  const brandId = body.brandId ?? null;
  if (brandId && !db.brands.some((brand) => brand.id === brandId)) {
    errors.brandId = ["The brand does not exist."];
  }
  const slug = body.slug?.trim() || slugify(name);
  if (name && !slug) {
    errors.slug = ["A slug could not be generated from the name. Provide one explicitly."];
  }
  const attributes = category ? validateProductAttributes(category, body.attributes, errors) : {};

  if (Object.keys(errors).length > 0 || !category) {
    return { error: validationProblem(errors) };
  }
  if (db.products.some((product) => product.slug === slug && product.id !== current?.id)) {
    return {
      error: conflict("unique_violation", "A product with this slug already exists.", "slug"),
    };
  }
  return {
    category,
    values: {
      name,
      slug,
      description: body.description?.trim() || null,
      categoryId: category.id,
      brandId,
      basePrice: body.basePrice ?? 0,
      currency: body.currency?.trim().toUpperCase() || "VND",
      attributes,
    },
  };
};

const buildVariants = (
  inputs: VariantInput[],
  category: NonNullable<ReturnType<typeof validateProduct>["category"]>,
) => {
  const errors: Record<string, string[]> = {};
  const seenSkus = new Set<string>();
  const seenOptions = new Set<string>();
  const timestamp = nowIso();

  const variants = inputs.map((input, index): MockVariant => {
    const prefix = `variants[${index}]`;
    const sku = input.sku?.trim() ?? "";
    if (!sku) {
      errors[`${prefix}.sku`] = ["SKU is required."];
    } else if (seenSkus.has(sku.toLowerCase()) || isSkuTaken(sku)) {
      errors[`${prefix}.sku`] = ["A variant with this SKU already exists."];
    }
    seenSkus.add(sku.toLowerCase());
    if (typeof input.price !== "number" || input.price < 0) {
      errors[`${prefix}.price`] = ["Price must be zero or greater."];
    }
    if (!Number.isInteger(input.stockQuantity) || (input.stockQuantity ?? 0) < 0) {
      errors[`${prefix}.stockQuantity`] = ["Stock quantity must be zero or greater."];
    }
    const options = validateVariantOptions(category, input.options, `${prefix}.options`, errors);
    const signature = optionsSignature(options);
    if (signature && seenOptions.has(signature)) {
      errors[`${prefix}.options`] = [
        "Another variant of this product already has the same options.",
      ];
    }
    seenOptions.add(signature);
    return {
      id: newId(),
      sku,
      price: input.price ?? 0,
      stockQuantity: input.stockQuantity ?? 0,
      options,
      updatedAt: timestamp,
      version: 1,
    };
  });

  return { variants, errors };
};

export const productHandlers = [
  http.get(apiUrl("/products"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const query = new URL(request.url).searchParams;
    const page = parseNumber(query.get("page")) ?? 1;
    const pageSize = parseNumber(query.get("pageSize")) ?? DEFAULT_PAGE_SIZE;
    const minPrice = parseNumber(query.get("minPrice"));
    const maxPrice = parseNumber(query.get("maxPrice"));
    const status = query.get("status");
    const sort = query.get("sort") ?? "-createdAt";

    const errors: Record<string, string[]> = {};
    if (!Number.isInteger(page) || page < 1) {
      errors.page = ["Page must be 1 or greater."];
    }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
      errors.pageSize = [`Page size must be between 1 and ${MAX_PAGE_SIZE}.`];
    }
    if (status && !PRODUCT_STATUSES.includes(status as ProductStatus)) {
      errors.status = [`Status must be one of: ${PRODUCT_STATUSES.join(", ")}.`];
    }
    if (Number.isNaN(minPrice)) {
      errors.minPrice = ["Min price must be a number."];
    }
    if (Number.isNaN(maxPrice)) {
      errors.maxPrice = ["Max price must be a number."];
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      errors.maxPrice = ["Max price must be greater than or equal to min price."];
    }
    if (!SORTERS[sort]) {
      errors.sort = [`Sort must be one of: ${Object.keys(SORTERS).join(", ")}.`];
    }
    const attributeFilters = parseAttributeFilters(query, errors);
    if (Object.keys(errors).length > 0) {
      return validationProblem(errors);
    }

    const search = query.get("search")?.trim();
    const categoryId = query.get("categoryId");
    const categoryIds = categoryId ? getDescendantCategoryIds(categoryId) : null;
    const brandId = query.get("brandId");

    const filtered = db.products
      .filter((product) => !search || matchesSearch(product, search))
      .filter((product) => !categoryIds || categoryIds.includes(product.categoryId))
      .filter((product) => !brandId || product.brandId === brandId)
      .filter((product) => !status || product.status === status)
      .filter((product) => minPrice === undefined || product.basePrice >= minPrice)
      .filter((product) => maxPrice === undefined || product.basePrice <= maxPrice)
      .filter((product) => matchesAttributes(product, attributeFilters))
      .sort((left, right) => SORTERS[sort](left, right) || left.id.localeCompare(right.id));

    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: filtered.slice(start, start + pageSize).map(toProductListItem),
      page,
      pageSize,
      totalCount: filtered.length,
      totalPages: Math.ceil(filtered.length / pageSize),
    });
  }),

  http.get(apiUrl("/products/by-slug/:slug"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const product = db.products.find((item) => item.slug === params.slug);
    return product ? withEtag(toProductDetails(product), product.version) : notFound("Product");
  }),

  http.get(apiUrl("/products/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.id);
    return product ? withEtag(toProductDetails(product), product.version) : notFound("Product");
  }),

  http.post(apiUrl("/products"), async ({ request }) => {
    await networkDelay();
    const { user, error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const body = (await request.json()) as SaveProductBody;
    return withIdempotency(request, `${user.id}:POST:/products`, body, () => {
      const result = validateProduct(body);
      if (result.error) {
        return result.error;
      }
      const { variants, errors } = buildVariants(body.variants ?? [], result.category);
      if (Object.keys(errors).length > 0) {
        return validationProblem(errors);
      }
      const status = body.status ?? "Draft";
      if (status === "Active" && variants.length === 0) {
        return businessRule(
          "product.no_variants",
          "A product needs at least one variant before it can be activated.",
        );
      }
      const timestamp = nowIso();
      const product: MockProduct = {
        id: newId(),
        ...result.values,
        status,
        variants,
        images: [],
        createdAt: timestamp,
        updatedAt: timestamp,
        version: 1,
      };
      db.products.push(product);
      persistDb();
      return withEtag(toProductDetails(product), product.version, 201);
    });
  }),

  http.put(apiUrl("/products/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.id);
    if (!product) {
      return notFound("Product");
    }
    const precondition = checkIfMatch(request, product.version);
    if (precondition) {
      return precondition;
    }
    const result = validateProduct((await request.json()) as SaveProductBody, product);
    if (result.error) {
      return result.error;
    }
    if (result.category.id !== product.categoryId) {
      const optionErrors: Record<string, string[]> = {};
      product.variants.forEach((variant, index) =>
        validateVariantOptions(
          result.category,
          variant.options,
          `variants[${index}]`,
          optionErrors,
        ),
      );
      if (Object.keys(optionErrors).length > 0) {
        return conflict(
          "product.variants_incompatible",
          "The existing variants do not match the variant attributes of the new category.",
        );
      }
    }
    Object.assign(product, result.values, { updatedAt: nowIso(), version: product.version + 1 });
    persistDb();
    return withEtag(toProductDetails(product), product.version);
  }),

  http.patch(apiUrl("/products/:id/status"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.id);
    if (!product) {
      return notFound("Product");
    }
    const precondition = checkIfMatch(request, product.version);
    if (precondition) {
      return precondition;
    }
    const { status } = (await request.json()) as { status?: ProductStatus | null };
    if (!status || !PRODUCT_STATUSES.includes(status)) {
      return validationProblem({
        status: [`Status must be one of: ${PRODUCT_STATUSES.join(", ")}.`],
      });
    }
    if (status !== product.status) {
      if (product.status === "Archived" && status === "Active") {
        return businessRule(
          "product.invalid_status_transition",
          "An archived product must be moved back to draft before it can be activated.",
        );
      }
      if (status === "Active" && product.variants.length === 0) {
        return businessRule(
          "product.no_variants",
          "A product needs at least one variant before it can be activated.",
        );
      }
      Object.assign(product, { status, updatedAt: nowIso(), version: product.version + 1 });
      persistDb();
    }
    return withEtag(toProductDetails(product), product.version);
  }),

  http.delete(apiUrl("/products/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.id);
    if (!product) {
      return notFound("Product");
    }
    const precondition = checkIfMatch(request, product.version);
    if (precondition) {
      return precondition;
    }
    db.products = db.products.filter((item) => item.id !== product.id);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
