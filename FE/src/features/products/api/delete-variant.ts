import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import { ifMatch } from "@/utils/http-headers";

import { refreshProduct } from "./invalidate-product";

type DeleteVariantVariables = {
  productId: string;
  variantId: string;
  version: number;
};

export const deleteVariant = async ({ productId, variantId, version }: DeleteVariantVariables) => {
  await api.delete(`/products/${productId}/variants/${variantId}`, { headers: ifMatch(version) });
};

type UseDeleteVariantOptions = {
  mutationConfig?: MutationConfig<typeof deleteVariant>;
};

export const useDeleteVariant = ({ mutationConfig }: UseDeleteVariantOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (data, variables, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onSuccess?.(data, variables, ...rest);
    },
    ...restConfig,
    mutationFn: deleteVariant,
  });
};
