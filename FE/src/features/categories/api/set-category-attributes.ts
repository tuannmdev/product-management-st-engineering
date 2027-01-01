import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { categoryAttributeSchema, type CategoryAttribute } from "@/types/catalog";

export type CategoryAttributeAssignment = {
  attributeDefinitionId: string;
  isRequired: boolean;
};

type SetCategoryAttributesVariables = {
  categoryId: string;
  assignments: CategoryAttributeAssignment[];
};

export const setCategoryAttributes = async ({
  categoryId,
  assignments,
}: SetCategoryAttributesVariables): Promise<CategoryAttribute[]> => {
  const response = await api.put(`/categories/${categoryId}/attributes`, {
    attributes: assignments.map((assignment, index) => ({ ...assignment, displayOrder: index })),
  });
  return parseResponse(z.array(categoryAttributeSchema), response.data);
};

type UseSetCategoryAttributesOptions = {
  mutationConfig?: MutationConfig<typeof setCategoryAttributes>;
};

export const useSetCategoryAttributes = ({
  mutationConfig,
}: UseSetCategoryAttributesOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (attributes, variables, ...rest) => {
      queryClient.setQueryData(queryKeys.categories.attributes(variables.categoryId), attributes);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.categories.detail(variables.categoryId),
      });
      onSuccess?.(attributes, variables, ...rest);
    },
    ...restConfig,
    mutationFn: setCategoryAttributes,
  });
};
