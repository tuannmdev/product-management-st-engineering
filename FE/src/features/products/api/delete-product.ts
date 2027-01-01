import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { ifMatch } from "@/utils/http-headers";

export const deleteProduct = async ({ id, version }: { id: string; version: number }) => {
  await api.delete(`/products/${id}`, { headers: ifMatch(version) });
};

type UseDeleteProductOptions = {
  mutationConfig?: MutationConfig<typeof deleteProduct>;
};

export const useDeleteProduct = ({ mutationConfig }: UseDeleteProductOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (data, variables, ...rest) => {
      queryClient.removeQueries({ queryKey: queryKeys.products.detail(variables.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      onSuccess?.(data, variables, ...rest);
    },
    ...restConfig,
    mutationFn: deleteProduct,
  });
};
