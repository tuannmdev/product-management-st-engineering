import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { ifMatch } from "@/utils/http-headers";

export const deleteCategory = async ({ id, version }: { id: string; version: number }) => {
  await api.delete(`/categories/${id}`, { headers: ifMatch(version) });
};

type UseDeleteCategoryOptions = {
  mutationConfig?: MutationConfig<typeof deleteCategory>;
};

export const useDeleteCategory = ({ mutationConfig }: UseDeleteCategoryOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: deleteCategory,
  });
};
