import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import { categorySchema, type Category } from "@/types/catalog";

export const getCategory = async (id: string): Promise<Category> => {
  const response = await api.get(`/categories/${id}`);
  return parseResponse(categorySchema, response.data);
};

export const getCategoryQueryOptions = (id: string) =>
  queryOptions({
    queryKey: queryKeys.categories.detail(id),
    queryFn: () => getCategory(id),
  });

type UseCategoryOptions = {
  id: string;
  queryConfig?: QueryConfig<typeof getCategoryQueryOptions>;
};

export const useCategory = ({ id, queryConfig }: UseCategoryOptions) =>
  useQuery({ ...getCategoryQueryOptions(id), ...queryConfig });
