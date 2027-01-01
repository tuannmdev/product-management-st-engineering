import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { categorySchema, type Category } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import { toSaveCategoryRequest, type SaveCategoryInput } from "./save-category-input";

type UpdateCategoryVariables = {
  id: string;
  version: number;
  data: SaveCategoryInput;
};

export const updateCategory = async ({
  id,
  version,
  data,
}: UpdateCategoryVariables): Promise<Category> => {
  const response = await api.put(`/categories/${id}`, toSaveCategoryRequest(data), {
    headers: ifMatch(version),
  });
  return parseResponse(categorySchema, response.data);
};

type UseUpdateCategoryOptions = {
  mutationConfig?: MutationConfig<typeof updateCategory>;
};

export const useUpdateCategory = ({ mutationConfig }: UseUpdateCategoryOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: updateCategory,
  });
};
