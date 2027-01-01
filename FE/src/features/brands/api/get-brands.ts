import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import { brandSchema, type Brand } from "@/types/catalog";

export const getBrands = async (): Promise<Brand[]> => {
  const response = await api.get("/brands");
  return parseResponse(z.array(brandSchema), response.data);
};

export const getBrandsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.brands.list(),
    queryFn: getBrands,
    staleTime: 5 * 60_000,
  });

type UseBrandsOptions = {
  queryConfig?: QueryConfig<typeof getBrandsQueryOptions>;
};

export const useBrands = ({ queryConfig }: UseBrandsOptions = {}) =>
  useQuery({ ...getBrandsQueryOptions(), ...queryConfig });
