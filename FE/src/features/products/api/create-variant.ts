import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productVariantSchema, type ProductVariant } from "@/types/catalog";

import type { VariantRequest } from "../types";

import { refreshProduct } from "./invalidate-product";

export const createVariant = async ({
  productId,
  data,
}: {
  productId: string;
  data: VariantRequest;
}): Promise<ProductVariant> => {
  const response = await api.post(`/products/${productId}/variants`, data);
  return parseResponse(productVariantSchema, response.data);
};

type UseCreateVariantOptions = {
  mutationConfig?: MutationConfig<typeof createVariant>;
};

export const useCreateVariant = ({ mutationConfig }: UseCreateVariantOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (variant, variables, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onSuccess?.(variant, variables, ...rest);
    },
    ...restConfig,
    mutationFn: createVariant,
  });
};
