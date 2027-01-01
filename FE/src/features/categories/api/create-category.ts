import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { categorySchema, type Category } from "@/types/catalog";

import { toSaveCategoryRequest, type SaveCategoryInput } from "./save-category-input";

export const createCategory = async ({ data }: { data: SaveCategoryInput }): Promise<Category> => {
  const response = await api.post("/categories", toSaveCategoryRequest(data));
  return parseResponse(categorySchema, response.data);
};

type UseCreateCategoryOptions = {
  mutationConfig?: MutationConfig<typeof createCategory>;
};

export const useCreateCategory = ({ mutationConfig }: UseCreateCategoryOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: createCategory,
  });
};
