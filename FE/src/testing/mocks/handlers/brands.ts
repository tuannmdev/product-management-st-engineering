import { http, HttpResponse } from "msw";

import type { MockBrand } from "../catalog-seed";
import { db, persistDb } from "../db";
import {
  apiUrl,
  checkIfMatch,
  conflict,
  networkDelay,
  newId,
  notFound,
  requireAdmin,
  requireAuth,
  slugify,
  validationProblem,
  withEtag,
} from "../utils";

type SaveBrandBody = {
  name?: string;
  slug?: string | null;
};

const validateBrand = (body: SaveBrandBody, currentId?: string) => {
  const name = body.name?.trim() ?? "";
  if (!name) {
    return { error: validationProblem({ name: ["Name is required."] }) };
  }
  const slug = body.slug?.trim() || slugify(name);
  if (!slug) {
    return {
      error: validationProblem({
        slug: ["A slug could not be generated from the name. Provide one explicitly."],
      }),
    };
  }
  if (db.brands.some((brand) => brand.slug === slug && brand.id !== currentId)) {
    return {
      error: conflict("unique_violation", "A brand with this slug already exists.", "slug"),
    };
  }
  return { name, slug };
};

const findBrand = (id: string | readonly string[] | undefined) =>
  db.brands.find((brand) => brand.id === id);

export const brandHandlers = [
  http.get(apiUrl("/brands"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    return HttpResponse.json(
      [...db.brands].sort((left, right) => left.name.localeCompare(right.name)),
    );
  }),

  http.get(apiUrl("/brands/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const brand = findBrand(params.id);
    return brand ? withEtag(brand, brand.version) : notFound("Brand");
  }),

  http.post(apiUrl("/brands"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const result = validateBrand((await request.json()) as SaveBrandBody);
    if (result.error) {
      return result.error;
    }
    const brand: MockBrand = { id: newId(), name: result.name, slug: result.slug, version: 1 };
    db.brands.push(brand);
    persistDb();
    return withEtag(brand, brand.version, 201);
  }),

  http.put(apiUrl("/brands/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const brand = findBrand(params.id);
    if (!brand) {
      return notFound("Brand");
    }
    const precondition = checkIfMatch(request, brand.version);
    if (precondition) {
      return precondition;
    }
    const result = validateBrand((await request.json()) as SaveBrandBody, brand.id);
    if (result.error) {
      return result.error;
    }
    Object.assign(brand, { name: result.name, slug: result.slug, version: brand.version + 1 });
    persistDb();
    return withEtag(brand, brand.version);
  }),

  http.delete(apiUrl("/brands/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const brand = findBrand(params.id);
    if (!brand) {
      return notFound("Brand");
    }
    const precondition = checkIfMatch(request, brand.version);
    if (precondition) {
      return precondition;
    }
    if (db.products.some((product) => product.brandId === brand.id)) {
      return conflict("brand.in_use", "The brand still has products and cannot be deleted.");
    }
    db.brands = db.brands.filter((item) => item.id !== brand.id);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
