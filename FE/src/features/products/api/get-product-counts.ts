import { useQueries } from "@tanstack/react-query";

import { PRODUCT_STATUSES, type ProductStatus } from "@/types/catalog";

import { getProductsQueryOptions } from "./get-products";

export type ProductCounts = Record<ProductStatus | "total", number>;

const SCOPES = [undefined, ...PRODUCT_STATUSES] as const;

export const useProductCounts = () =>
  useQueries({
    queries: SCOPES.map((status) =>
      getProductsQueryOptions({ page: 1, pageSize: 1, ...(status ? { status } : {}) }),
    ),
    combine: (results) => {
      const loaded = results.every((result) => result.data);
      const counts = loaded
        ? (Object.fromEntries(
            SCOPES.map((status, index) => [
              status ?? "total",
              results[index]?.data?.totalCount ?? 0,
            ]),
          ) as ProductCounts)
        : undefined;
      return {
        data: counts,
        isPending: results.some((result) => result.isPending),
        error: results.find((result) => result.error)?.error ?? null,
        refetch: () => results.forEach((result) => void result.refetch()),
      };
    },
  });
