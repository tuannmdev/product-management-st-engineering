import type { ProductStatus } from "@/types/catalog";

export const STATUS_COLORS: Record<ProductStatus, "default" | "primary" | "secondary"> = {
  Draft: "default",
  Active: "primary",
  Archived: "secondary",
};

const TRANSITIONS: Record<ProductStatus, ProductStatus[]> = {
  Draft: ["Active", "Archived"],
  Active: ["Draft", "Archived"],
  Archived: ["Draft"],
};

export const getNextStatuses = (status: ProductStatus) => TRANSITIONS[status];

export const STATUS_ACTION_LABELS: Record<ProductStatus, string> = {
  Draft: "Move to draft",
  Active: "Activate",
  Archived: "Archive",
};

export const STATUS_ERROR_MESSAGES: Record<string, string> = {
  "product.no_variants": "Add at least one variant before activating this product.",
  "product.invalid_status_transition": "Archived products must be moved back to draft first.",
};
