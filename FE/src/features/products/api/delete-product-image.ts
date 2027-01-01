import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import { refreshProduct } from "./invalidate-product";

export const deleteProductImage = async ({
  productId,
  imageId,
}: {
  productId: string;
  imageId: string;
}) => {
  await api.delete(`/products/${productId}/images/${imageId}`);
};

type UseDeleteProductImageOptions = {
  mutationConfig?: MutationConfig<typeof deleteProductImage>;
};

export const useDeleteProductImage = ({ mutationConfig }: UseDeleteProductImageOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (data, variables, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onSuccess?.(data, variables, ...rest);
    },
    ...restConfig,
    mutationFn: deleteProductImage,
  });
};
