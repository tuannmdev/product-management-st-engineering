import { http, HttpResponse } from "msw";

import type { AttributeDataType } from "@/types/catalog";

import type { MockAttributeDefinition } from "../catalog-seed";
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
  validationProblem,
  withEtag,
} from "../utils";

type CreateAttributeBody = {
  code?: string;
  name?: string;
  dataType?: AttributeDataType | null;
  allowedValues?: string[] | null;
  isVariantAxis?: boolean;
};

type UpdateAttributeBody = Omit<CreateAttributeBody, "code" | "dataType">;

const CODE_PATTERN = /^[a-z][a-z0-9_]*$/;

const normalizeValues = (values: string[] | null | undefined) => [
  ...new Set((values ?? []).map((value) => value.trim()).filter((value) => value.length > 0)),
];

const checkRules = (
  dataType: AttributeDataType,
  allowedValues: string[],
  isVariantAxis: boolean,
) => {
  if (dataType === "Enum" && allowedValues.length === 0) {
    return businessRule(
      "attribute.allowed_values_required",
      "An enum attribute must define at least one allowed value.",
    );
  }
  if (isVariantAxis && dataType !== "Enum") {
    return businessRule(
      "attribute.variant_axis_requires_enum",
      "Only enum attributes can be used as a variant axis.",
    );
  }
  return null;
};

const isAssigned = (id: string) =>
  db.categories.some((category) =>
    category.attributes.some((assignment) => assignment.attributeDefinitionId === id),
  );

const findDefinition = (id: string | readonly string[] | undefined) =>
  db.attributeDefinitions.find((definition) => definition.id === id);

export const attributeDefinitionHandlers = [
  http.get(apiUrl("/attribute-definitions"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    return HttpResponse.json(
      [...db.attributeDefinitions].sort((left, right) => left.code.localeCompare(right.code)),
    );
  }),

  http.get(apiUrl("/attribute-definitions/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAuth(request);
    if (error) {
      return error;
    }
    const definition = findDefinition(params.id);
    return definition ? withEtag(definition, definition.version) : notFound("Attribute definition");
  }),

  http.post(apiUrl("/attribute-definitions"), async ({ request }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const body = (await request.json()) as CreateAttributeBody;
    const code = body.code?.trim() ?? "";
    const name = body.name?.trim() ?? "";
    const errors: Record<string, string[]> = {};
    if (!CODE_PATTERN.test(code)) {
      errors.code = [
        "Code must start with a lowercase letter and contain only lowercase letters, digits and underscores.",
      ];
    }
    if (!name) {
      errors.name = ["Name is required."];
    }
    if (Object.keys(errors).length > 0) {
      return validationProblem(errors);
    }
    if (db.attributeDefinitions.some((definition) => definition.code === code)) {
      return conflict("unique_violation", "An attribute with this code already exists.", "code");
    }
    const dataType = body.dataType ?? "Text";
    const allowedValues = dataType === "Enum" ? normalizeValues(body.allowedValues) : [];
    const isVariantAxis = body.isVariantAxis ?? false;
    const ruleError = checkRules(dataType, allowedValues, isVariantAxis);
    if (ruleError) {
      return ruleError;
    }
    const definition: MockAttributeDefinition = {
      id: newId(),
      code,
      name,
      dataType,
      allowedValues,
      isVariantAxis,
      version: 1,
    };
    db.attributeDefinitions.push(definition);
    persistDb();
    return withEtag(definition, definition.version, 201);
  }),

  http.put(apiUrl("/attribute-definitions/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const definition = findDefinition(params.id);
    if (!definition) {
      return notFound("Attribute definition");
    }
    const precondition = checkIfMatch(request, definition.version);
    if (precondition) {
      return precondition;
    }
    const body = (await request.json()) as UpdateAttributeBody;
    const name = body.name?.trim() ?? "";
    if (!name) {
      return validationProblem({ name: ["Name is required."] });
    }
    const isVariantAxis = body.isVariantAxis ?? definition.isVariantAxis;
    if (isVariantAxis !== definition.isVariantAxis && isAssigned(definition.id)) {
      return conflict(
        "attribute.in_use",
        "The variant axis flag cannot be changed while the attribute is assigned to a category.",
      );
    }
    const allowedValues = definition.dataType === "Enum" ? normalizeValues(body.allowedValues) : [];
    const ruleError = checkRules(definition.dataType, allowedValues, isVariantAxis);
    if (ruleError) {
      return ruleError;
    }
    Object.assign(definition, {
      name,
      allowedValues,
      isVariantAxis,
      version: definition.version + 1,
    });
    persistDb();
    return withEtag(definition, definition.version);
  }),

  http.delete(apiUrl("/attribute-definitions/:id"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const definition = findDefinition(params.id);
    if (!definition) {
      return notFound("Attribute definition");
    }
    const precondition = checkIfMatch(request, definition.version);
    if (precondition) {
      return precondition;
    }
    if (isAssigned(definition.id)) {
      return conflict(
        "attribute.in_use",
        "The attribute is assigned to one or more categories and cannot be deleted.",
      );
    }
    db.attributeDefinitions = db.attributeDefinitions.filter((item) => item.id !== definition.id);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
