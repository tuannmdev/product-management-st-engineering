import { Button } from "@mui/material";
import type { GridSlotProps } from "@mui/x-data-grid";

import { EmptyState } from "@/components/ui/empty-state";

declare module "@mui/x-data-grid" {
  interface NoRowsOverlayPropsOverrides {
    hasActiveFilters?: boolean;
    onClearFilters?: () => void;
  }
}

export const ProductsNoRows = ({
  hasActiveFilters,
  onClearFilters,
}: GridSlotProps["noRowsOverlay"]) =>
  hasActiveFilters ? (
    <EmptyState
      title="No products match these filters"
      description="Try a different search term or clear the filters."
      action={<Button onClick={onClearFilters}>Clear filters</Button>}
    />
  ) : (
    <EmptyState title="No products yet" description="Products you create will appear here." />
  );
