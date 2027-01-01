import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import { productDetailsSchema, type ProductDetails } from "@/types/catalog";

export const getProduct = async (id: string, signal?: AbortSignal): Promise<ProductDetails> => {
  const response = await api.get(`/products/${id}`, { signal });
  return parseResponse(productDetailsSchema, response.data);
};

export const getProductQueryOptions = (id: string) =>
  queryOptions({
    queryKey: queryKeys.products.detail(id),
    queryFn: ({ signal }) => getProduct(id, signal),
  });

type UseProductOptions = {
  id: string;
  queryConfig?: QueryConfig<typeof getProductQueryOptions>;
};

export const useProduct = ({ id, queryConfig }: UseProductOptions) =>
  useQuery({ ...getProductQueryOptions(id), ...queryConfig });
