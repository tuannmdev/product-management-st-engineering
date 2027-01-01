import { Chip } from "@mui/material";

import type { ProductStatus } from "@/types/catalog";

import { STATUS_COLORS } from "../utils/product-status";

export const ProductStatusChip = ({ status }: { status: ProductStatus }) => (
  <Chip
    label={status}
    size="small"
    color={STATUS_COLORS[status]}
    sx={status === "Draft" ? { bgcolor: "grey.300", color: "text.primary" } : undefined}
  />
);
