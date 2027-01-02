import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { z } from "zod";

import type { ProductListParams } from "@/lib/query-keys";
import { productStatusSchema } from "@/types/catalog";

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;
export const SORT_OPTIONS = [
  "name",
  "-name",
  "price",
  "-price",
  "createdAt",
  "-createdAt",
] as const;
export const DEFAULT_SORT = "-createdAt";
export const MAX_ATTRIBUTE_FILTERS = 10;

const ATTRIBUTE_PARAM_PATTERN = /^attributes\[([A-Za-z0-9_-]{1,64})\]$/;

const blankToUndefined = (value: unknown) =>
  value === null || value === undefined || value === "" ? undefined : value;

const optionalNumber = z
  .preprocess(blankToUndefined, z.coerce.number().finite().min(0).optional())
  .catch(undefined);

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().min(1).max(max).optional()).catch(undefined);

const filtersSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((value) => (PAGE_SIZE_OPTIONS as readonly number[]).includes(value))
    .catch(DEFAULT_PAGE_SIZE),
  search: optionalText(200),
  categoryId: optionalText(64),
  brandId: optionalText(64),
  status: z.preprocess(blankToUndefined, productStatusSchema.optional()).catch(undefined),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  sort: z.enum(SORT_OPTIONS).catch(DEFAULT_SORT),
});

const parseAttributeFilters = (searchParams: URLSearchParams) => {
  const attributes: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    const code = ATTRIBUTE_PARAM_PATTERN.exec(key)?.[1];
    const trimmed = value.trim();
    if (!code || !trimmed || code in attributes) {
      continue;
    }
    if (Object.keys(attributes).length === MAX_ATTRIBUTE_FILTERS) {
      break;
    }
    attributes[code] = trimmed.slice(0, 200);
  }
  return Object.keys(attributes).length > 0 ? attributes : undefined;
};

export const parseProductFilters = (searchParams: URLSearchParams): ProductListParams => {
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = filtersSchema.parse(raw);
  const attributes = parsed.categoryId ? parseAttributeFilters(searchParams) : undefined;
  const maxPrice =
    parsed.minPrice !== undefined &&
    parsed.maxPrice !== undefined &&
    parsed.maxPrice < parsed.minPrice
      ? undefined
      : parsed.maxPrice;
  return { ...parsed, maxPrice, attributes };
};

export type ProductFilterChanges = Partial<Omit<ProductListParams, "page" | "pageSize">>;

const toSearchParams = (params: ProductListParams) => {
  const next = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }
    if (key === "attributes") {
      Object.entries(value as Record<string, string>).forEach(([code, attributeValue]) =>
        next.set(`attributes[${code}]`, attributeValue),
      );
      return;
    }
    if (key === "page" && value === 1) {
      return;
    }
    if (key === "pageSize" && value === DEFAULT_PAGE_SIZE) {
      return;
    }
    if (key === "sort" && value === DEFAULT_SORT) {
      return;
    }
    next.set(key, String(value));
  });
  return next;
};

export const useProductFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo(() => parseProductFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (changes: ProductFilterChanges) =>
      setSearchParams(
        (current) => {
          const previous = parseProductFilters(current);
          const categoryChanged =
            "categoryId" in changes && changes.categoryId !== previous.categoryId;
          return toSearchParams({
            ...previous,
            ...(categoryChanged ? { attributes: undefined } : {}),
            ...changes,
            page: 1,
          });
        },
        {
          replace: true,
        },
      ),
    [setSearchParams],
  );

  const setPagination = useCallback(
    (page: number, pageSize: number) =>
      setSearchParams((current) => {
        const previous = parseProductFilters(current);
        return toSearchParams({
          ...previous,
          page: pageSize === previous.pageSize ? page : 1,
          pageSize,
        });
      }),
    [setSearchParams],
  );

  const resetFilters = useCallback(
    () =>
      setSearchParams((current) => {
        const previous = parseProductFilters(current);
        return toSearchParams({ page: 1, pageSize: previous.pageSize, sort: previous.sort });
      }),
    [setSearchParams],
  );

  const hasActiveFilters = !!(
    params.search ||
    params.categoryId ||
    params.brandId ||
    params.status ||
    params.minPrice !== undefined ||
    params.maxPrice !== undefined ||
    params.attributes
  );

  return { params, setFilters, setPagination, resetFilters, hasActiveFilters };
};
