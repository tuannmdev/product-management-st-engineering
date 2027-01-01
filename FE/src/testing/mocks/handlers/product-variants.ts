import { http, HttpResponse } from "msw";

import {
  findProduct,
  isSkuTaken,
  optionsSignature,
  validateVariantOptions,
} from "../catalog-rules";
import type { MockProduct, MockVariant } from "../catalog-seed";
import { toVariantView } from "../catalog-views";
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
  validationProblem,
  withEtag,
} from "../utils";

type SaveVariantBody = {
  sku?: string;
  price?: number;
  stockQuantity?: number;
  options?: Record<string, unknown> | null;
};

type StockAdjustmentBody = {
  delta?: number;
  reason?: string | null;
};

const locate = (productId: unknown, variantId?: unknown) => {
  const product = findProduct(productId as string);
  if (!product) {
    return { error: notFound("Product") };
  }
  if (variantId === undefined) {
    return { product };
  }
  const variant = product.variants.find((item) => item.id === variantId);
  if (!variant) {
    return { error: notFound("Product variant") };
  }
  return { product, variant };
};

const validateVariant = (
  product: MockProduct,
  body: SaveVariantBody,
  requireStock: boolean,
  current?: MockVariant,
) => {
  const category = db.categories.find((item) => item.id === product.categoryId);
  const errors: Record<string, string[]> = {};
  const sku = body.sku?.trim() ?? "";
  if (!sku) {
    errors.sku = ["SKU is required."];
  }
  if (typeof body.price !== "number" || body.price < 0) {
    errors.price = ["Price must be zero or greater."];
  }
  if (requireStock && (!Number.isInteger(body.stockQuantity) || (body.stockQuantity ?? 0) < 0)) {
    errors.stockQuantity = ["Stock quantity must be zero or greater."];
  }
  const options = category ? validateVariantOptions(category, body.options, "options", errors) : {};
  if (Object.keys(errors).length > 0) {
    return { error: validationProblem(errors) };
  }
  if (isSkuTaken(sku, current?.id)) {
    return {
      error: conflict("unique_violation", "A variant with this SKU already exists.", "sku"),
    };
  }
  const signature = optionsSignature(options);
  if (
    product.variants.some(
      (variant) => variant.id !== current?.id && optionsSignature(variant.options) === signature,
    )
  ) {
    return {
      error: conflict(
        "variant.duplicate_options",
        "Another variant of this product already has the same options.",
        "options",
      ),
    };
  }
  return { sku, price: body.price ?? 0, options };
};

export const productVariantHandlers = [
  http.post(apiUrl("/products/:productId/variants"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const located = locate(params.productId);
    if (located.error) {
      return located.error;
    }
    const body = (await request.json()) as SaveVariantBody;
    const result = validateVariant(located.product, body, true);
    if (result.error) {
      return result.error;
    }
    const variant: MockVariant = {
      id: newId(),
      sku: result.sku,
      price: result.price,
      stockQuantity: body.stockQuantity ?? 0,
      options: result.options,
      updatedAt: nowIso(),
      version: 1,
    };
    located.product.variants.push(variant);
    persistDb();
    return withEtag(toVariantView(located.product.id, variant), variant.version, 201);
  }),

  http.put(apiUrl("/products/:productId/variants/:variantId"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const located = locate(params.productId, params.variantId);
    if (located.error) {
      return located.error;
    }
    const { product, variant } = located;
    if (!variant) {
      return notFound("Product variant");
    }
    const precondition = checkIfMatch(request, variant.version);
    if (precondition) {
      return precondition;
    }
    const result = validateVariant(
      product,
      (await request.json()) as SaveVariantBody,
      false,
      variant,
    );
    if (result.error) {
      return result.error;
    }
    Object.assign(variant, {
      sku: result.sku,
      price: result.price,
      options: result.options,
      updatedAt: nowIso(),
      version: variant.version + 1,
    });
    persistDb();
    return withEtag(toVariantView(product.id, variant), variant.version);
  }),

  http.delete(apiUrl("/products/:productId/variants/:variantId"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const located = locate(params.productId, params.variantId);
    if (located.error) {
      return located.error;
    }
    const { product, variant } = located;
    if (!variant) {
      return notFound("Product variant");
    }
    const precondition = checkIfMatch(request, variant.version);
    if (precondition) {
      return precondition;
    }
    if (product.status === "Active" && product.variants.length === 1) {
      return businessRule(
        "product.last_variant",
        "The last variant of an active product cannot be removed.",
      );
    }
    product.variants = product.variants.filter((item) => item.id !== variant.id);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(
    apiUrl("/products/:productId/variants/:variantId/stock-adjustments"),
    async ({ request, params }) => {
      await networkDelay();
      const { user, error } = requireAdmin(request);
      if (error) {
        return error;
      }
      const body = (await request.json()) as StockAdjustmentBody;
      const scope = `${user.id}:POST:${new URL(request.url).pathname}`;
      return withIdempotency(request, scope, body, () => {
        const located = locate(params.productId, params.variantId);
        if (located.error) {
          return located.error;
        }
        const { product, variant } = located;
        if (!variant) {
          return notFound("Product variant");
        }
        if (!Number.isInteger(body.delta) || body.delta === 0) {
          return validationProblem({ delta: ["Delta must be a non-zero whole number."] });
        }
        const delta = body.delta ?? 0;
        if (variant.stockQuantity + delta < 0) {
          return conflict(
            "variant.insufficient_stock",
            "The adjustment would make the stock quantity negative.",
          );
        }
        Object.assign(variant, {
          stockQuantity: variant.stockQuantity + delta,
          updatedAt: nowIso(),
          version: variant.version + 1,
        });
        persistDb();
        return withEtag(toVariantView(product.id, variant), variant.version);
      });
    },
  ),
];
