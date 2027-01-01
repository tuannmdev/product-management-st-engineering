import { attributeDefinitionHandlers } from "./attribute-definitions";
import { authHandlers } from "./auth";
import { brandHandlers } from "./brands";
import { categoryHandlers } from "./categories";
import { productImageHandlers } from "./product-images";
import { productVariantHandlers } from "./product-variants";
import { productHandlers } from "./products";

export const handlers = [
  ...authHandlers,
  ...brandHandlers,
  ...attributeDefinitionHandlers,
  ...categoryHandlers,
  ...productHandlers,
  ...productVariantHandlers,
  ...productImageHandlers,
];
