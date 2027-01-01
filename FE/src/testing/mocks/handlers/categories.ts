import { http, HttpResponse } from "msw";

import type { MockCategory, MockCategoryAttribute } from "../catalog-seed";
import {
  getDescendantCategoryIds,
  toCategoryAttributes,
  toCategoryDetails,
  toCategoryTree,
} from "../catalog-views";
import { db, persistDb } from "../db";
import {
  apiUrl,
  businessRule,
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

type SaveCategoryBody = {
  name?: string;
  slug?: string | null;
  parentId?: string | null;
};

type SetAttributesBody = {
  attributes?: MockCategoryAttribute[];
};

const findCategory = (id: string | readonly string[] | undefined) =>
  db.categories.find((category) => category.id === id);

const validateCategory = (body: SaveCategoryBody, currentId?: string) => {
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
  const parentId = body.parentId ?? null;
  if (parentId && currentId && parentId === currentId) {
    return {
      error: businessRule("category.invalid_parent", "A category cannot be its own parent."),
    };
  }
  if (parentId && !findCategory(parentId)) {
    return { error: validationProblem({ parentId: ["The parent category does not exist."] }) };
  }
  if (parentId && currentId && getDescendantCategoryIds(currentId).includes(parentId)) {
    return {
      error: validationProblem({
        parentId: ["A category cannot be moved under itself or one of its descendants."],
      }),
    };
  }
  if (db.categories.some((category) => category.slug === slug && category.id !== currentId)) {
    return {
      error: conflict("unique_violation", "A category with this slug already exists.", "slug"),
    };
  }
  return { name, slug, parentId };
};

export const categoryHandlers = [
  http.get(apiUrl("/categories"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    return HttpResponse.json(toCategoryTree());
  }),

  http.get(apiUrl("/categories/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const category = findCategory(params.id);
    return category
      ? withEtag(toCategoryDetails(category), category.version)
      : notFound("Category");
  }),

  http.post(apiUrl("/categories"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const result = validateCategory((await request.json()) as SaveCategoryBody);
    if (result.error) {
      return result.error;
    }
    const category: MockCategory = {
      id: newId(),
      name: result.name,
      slug: result.slug,
      parentId: result.parentId,
      attributes: [],
      version: 1,
    };
    db.categories.push(category);
    persistDb();
    return withEtag(toCategoryDetails(category), category.version, 201);
  }),

  http.put(apiUrl("/categories/:id/attributes"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const category = findCategory(params.id);
    if (!category) {
      return notFound("Category");
    }
    const assignments = ((await request.json()) as SetAttributesBody).attributes ?? [];
    const ids = assignments.map((assignment) => assignment.attributeDefinitionId);
    if (new Set(ids).size !== ids.length) {
      return businessRule(
        "category.duplicate_attribute",
        "An attribute can only be assigned to a category once.",
      );
    }
    const unknown = ids.find((id) => !db.attributeDefinitions.some((item) => item.id === id));
    if (unknown) {
      return validationProblem({
        attributes: [`Attribute definition '${unknown}' does not exist.`],
      });
    }
    category.attributes = assignments.map(
      ({ attributeDefinitionId, isRequired, displayOrder }) => ({
        attributeDefinitionId,
        isRequired,
        displayOrder,
      }),
    );
    persistDb();
    return HttpResponse.json(toCategoryAttributes(category));
  }),

  http.get(apiUrl("/categories/:id/attributes"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const category = findCategory(params.id);
    return category ? HttpResponse.json(toCategoryAttributes(category)) : notFound("Category");
  }),

  http.put(apiUrl("/categories/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const category = findCategory(params.id);
    if (!category) {
      return notFound("Category");
    }
    const precondition = checkIfMatch(request, category.version);
    if (precondition) {
      return precondition;
    }
    const result = validateCategory((await request.json()) as SaveCategoryBody, category.id);
    if (result.error) {
      return result.error;
    }
    Object.assign(category, {
      name: result.name,
      slug: result.slug,
      parentId: result.parentId,
      version: category.version + 1,
    });
    persistDb();
    return withEtag(toCategoryDetails(category), category.version);
  }),

  http.delete(apiUrl("/categories/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const category = findCategory(params.id);
    if (!category) {
      return notFound("Category");
    }
    const precondition = checkIfMatch(request, category.version);
    if (precondition) {
      return precondition;
    }
    if (db.categories.some((item) => item.parentId === category.id)) {
      return conflict(
        "category.has_children",
        "The category has sub-categories and cannot be deleted.",
      );
    }
    if (db.products.some((product) => product.categoryId === category.id)) {
      return conflict("category.in_use", "The category still has products and cannot be deleted.");
    }
    db.categories = db.categories.filter((item) => item.id !== category.id);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
