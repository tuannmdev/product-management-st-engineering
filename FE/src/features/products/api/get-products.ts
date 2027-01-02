import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys, type ProductListParams } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import type { Paged } from "@/types/api";
import { productPageSchema, type ProductListItem } from "@/types/catalog";

const toRequestParams = ({ attributes, ...rest }: ProductListParams) => ({
  ...rest,
  ...Object.fromEntries(
    Object.entries(attributes ?? {}).map(([code, value]) => [`attributes[${code}]`, value]),
  ),
});

export const getProducts = async (
  params: ProductListParams,
  signal?: AbortSignal,
): Promise<Paged<ProductListItem>> => {
  const response = await api.get("/products", { params: toRequestParams(params), signal });
  return parseResponse(productPageSchema, response.data);
};

export const getProductsQueryOptions = (params: ProductListParams) =>
  queryOptions({
    queryKey: queryKeys.products.list(params),
    queryFn: ({ signal }) => getProducts(params, signal),
  });

type UseProductsOptions = {
  params: ProductListParams;
  queryConfig?: QueryConfig<typeof getProductsQueryOptions>;
};

export const useProducts = ({ params, queryConfig }: UseProductsOptions) =>
  useQuery({
    ...getProductsQueryOptions(params),
    placeholderData: keepPreviousData,
    ...queryConfig,
  });
