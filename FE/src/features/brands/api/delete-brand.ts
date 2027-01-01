import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { ifMatch } from "@/utils/http-headers";

export const deleteBrand = async ({ id, version }: { id: string; version: number }) => {
  await api.delete(`/brands/${id}`, { headers: ifMatch(version) });
};

type UseDeleteBrandOptions = {
  mutationConfig?: MutationConfig<typeof deleteBrand>;
};

export const useDeleteBrand = ({ mutationConfig }: UseDeleteBrandOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.brands.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: deleteBrand,
  });
};
