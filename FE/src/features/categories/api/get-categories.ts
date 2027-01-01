import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import { categoryTreeNodeSchema, type CategoryTreeNode } from "@/types/catalog";

export const getCategories = async (): Promise<CategoryTreeNode[]> => {
  const response = await api.get("/categories");
  return parseResponse(z.array(categoryTreeNodeSchema), response.data);
};

export const getCategoriesQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.categories.tree(),
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

type UseCategoriesOptions = {
  queryConfig?: QueryConfig<typeof getCategoriesQueryOptions>;
};

export const useCategories = ({ queryConfig }: UseCategoriesOptions = {}) =>
  useQuery({ ...getCategoriesQueryOptions(), ...queryConfig });
