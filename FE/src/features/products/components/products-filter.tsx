import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import SearchIcon from "@mui/icons-material/Search";
import { Button, Grid, InputAdornment, MenuItem, TextField } from "@mui/material";
import { useEffect, useRef, useState } from "react";

import type { SelectOption } from "@/components/ui/form";
import { useDebounce } from "@/hooks/use-debounce";
import type { ProductListParams } from "@/lib/query-keys";
import { PRODUCT_STATUSES } from "@/types/catalog";

import type { ProductFilterChanges } from "../hooks/use-product-filters";

import { AttributeFilters } from "./attribute-filters";

type ProductsFilterProps = {
  params: ProductListParams;
  categoryOptions: readonly SelectOption[];
  brandOptions: readonly SelectOption[];
  hasActiveFilters: boolean;
  onChange: (changes: ProductFilterChanges) => void;
  onReset: () => void;
};

const parsePrice = (value: string) => {
  if (value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};

export const ProductsFilter = ({
  params,
  categoryOptions,
  brandOptions,
  hasActiveFilters,
  onChange,
  onReset,
}: ProductsFilterProps) => {
  const [search, setSearch] = useState(params.search ?? "");
  const [minPrice, setMinPrice] = useState(params.minPrice?.toString() ?? "");
  const [maxPrice, setMaxPrice] = useState(params.maxPrice?.toString() ?? "");
  const [synced, setSynced] = useState({
    search: params.search,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
  });
  const debouncedSearch = useDebounce(search, 400);
  const latest = useRef({ onChange, search: params.search });

  if (
    synced.search !== params.search ||
    synced.minPrice !== params.minPrice ||
    synced.maxPrice !== params.maxPrice
  ) {
    setSynced({ search: params.search, minPrice: params.minPrice, maxPrice: params.maxPrice });
    if ((params.search ?? "") !== search.trim()) {
      setSearch(params.search ?? "");
    }
    if (parsePrice(minPrice) !== params.minPrice) {
      setMinPrice(params.minPrice?.toString() ?? "");
    }
    if (parsePrice(maxPrice) !== params.maxPrice) {
      setMaxPrice(params.maxPrice?.toString() ?? "");
    }
  }

  useEffect(() => {
    latest.current = { onChange, search: params.search };
  });

  useEffect(() => {
    const next = debouncedSearch.trim() || undefined;
    if (next !== latest.current.search) {
      latest.current.onChange({ search: next });
    }
  }, [debouncedSearch]);

  const priceError =
    parsePrice(minPrice) !== undefined &&
    parsePrice(maxPrice) !== undefined &&
    (parsePrice(maxPrice) ?? 0) < (parsePrice(minPrice) ?? 0);

  const commitPrices = () => {
    if (priceError) {
      return;
    }
    const nextMin = parsePrice(minPrice);
    const nextMax = parsePrice(maxPrice);
    if (nextMin !== params.minPrice || nextMax !== params.maxPrice) {
      onChange({ minPrice: nextMin, maxPrice: nextMax });
    }
  };

  const handleReset = () => {
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    onReset();
  };

  return (
    <Grid container spacing={2} sx={{ p: 2, alignItems: "flex-start" }}>
      <Grid size={{ xs: 12, md: 4, lg: 3 }}>
        <TextField
          fullWidth
          label="Search"
          placeholder="Name or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            htmlInput: { maxLength: 200 },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
        <TextField
          select
          fullWidth
          label="Category"
          value={params.categoryId ?? ""}
          onChange={(event) => onChange({ categoryId: event.target.value || undefined })}
        >
          <MenuItem value="">
            <em>All categories</em>
          </MenuItem>
          {categoryOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
        <TextField
          select
          fullWidth
          label="Brand"
          value={params.brandId ?? ""}
          onChange={(event) => onChange({ brandId: event.target.value || undefined })}
        >
          <MenuItem value="">
            <em>All brands</em>
          </MenuItem>
          {brandOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 12, sm: 4, md: 3, lg: 1.5 }}>
        <TextField
          select
          fullWidth
          label="Status"
          value={params.status ?? ""}
          onChange={(event) => onChange({ status: event.target.value || undefined })}
        >
          <MenuItem value="">
            <em>Any</em>
          </MenuItem>
          {PRODUCT_STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {status}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 3, lg: 1.25 }}>
        <TextField
          fullWidth
          label="Min price"
          type="number"
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value)}
          onBlur={commitPrices}
          onKeyDown={(event) => event.key === "Enter" && commitPrices()}
          slotProps={{ htmlInput: { min: 0 } }}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 3, lg: 1.25 }}>
        <TextField
          fullWidth
          label="Max price"
          type="number"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          onBlur={commitPrices}
          onKeyDown={(event) => event.key === "Enter" && commitPrices()}
          error={priceError}
          helperText={priceError ? "Must be ≥ min price" : undefined}
          slotProps={{ htmlInput: { min: 0 } }}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 3, lg: 1 }} sx={{ display: "flex", alignItems: "center" }}>
        <Button
          fullWidth
          startIcon={<FilterAltOffOutlinedIcon />}
          onClick={handleReset}
          disabled={!hasActiveFilters && !search && !minPrice && !maxPrice}
          sx={{ height: 40 }}
        >
          Clear
        </Button>
      </Grid>
      {params.categoryId && (
        <AttributeFilters
          categoryId={params.categoryId}
          values={params.attributes}
          onChange={(attributes) => onChange({ attributes })}
        />
      )}
    </Grid>
  );
};
