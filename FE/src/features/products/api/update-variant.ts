import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productVariantSchema, type ProductVariant } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import type { UpdateVariantRequest } from "../types";

import { refreshProduct } from "./invalidate-product";

type UpdateVariantVariables = {
  productId: string;
  variantId: string;
  version: number;
  data: UpdateVariantRequest;
};

export const updateVariant = async ({
  productId,
  variantId,
  version,
  data,
}: UpdateVariantVariables): Promise<ProductVariant> => {
  const response = await api.put(`/products/${productId}/variants/${variantId}`, data, {
    headers: ifMatch(version),
  });
  return parseResponse(productVariantSchema, response.data);
};

type UseUpdateVariantOptions = {
  mutationConfig?: MutationConfig<typeof updateVariant>;
};

export const useUpdateVariant = ({ mutationConfig }: UseUpdateVariantOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (variant, variables, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onSuccess?.(variant, variables, ...rest);
    },
    ...restConfig,
    mutationFn: updateVariant,
  });
};
