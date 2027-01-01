import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import { categoryAttributeSchema, type CategoryAttribute } from "@/types/catalog";

export const getCategoryAttributes = async (categoryId: string): Promise<CategoryAttribute[]> => {
  const response = await api.get(`/categories/${categoryId}/attributes`);
  const attributes = parseResponse(z.array(categoryAttributeSchema), response.data);
  return [...attributes].sort((a, b) => a.displayOrder - b.displayOrder);
};

export const getCategoryAttributesQueryOptions = (categoryId: string) =>
  queryOptions({
    queryKey: queryKeys.categories.attributes(categoryId),
    queryFn: () => getCategoryAttributes(categoryId),
    staleTime: 5 * 60_000,
  });

export const useCategoryAttributes = (categoryId: string | null) =>
  useQuery({
    ...getCategoryAttributesQueryOptions(categoryId ?? ""),
    enabled: !!categoryId,
  });
