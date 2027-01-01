import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productVariantSchema, type ProductVariant } from "@/types/catalog";
import { idempotencyKey } from "@/utils/http-headers";

import { refreshProduct } from "./invalidate-product";

type AdjustStockVariables = {
  productId: string;
  variantId: string;
  delta: number;
  reason: string | null;
  idempotencyKey: string;
};

export const adjustStock = async ({
  productId,
  variantId,
  delta,
  reason,
  idempotencyKey: key,
}: AdjustStockVariables): Promise<ProductVariant> => {
  const response = await api.post(
    `/products/${productId}/variants/${variantId}/stock-adjustments`,
    { delta, reason },
    { headers: idempotencyKey(key) },
  );
  return parseResponse(productVariantSchema, response.data);
};

type UseAdjustStockOptions = {
  mutationConfig?: MutationConfig<typeof adjustStock>;
};

export const useAdjustStock = ({ mutationConfig }: UseAdjustStockOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (variant, variables, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onSuccess?.(variant, variables, ...rest);
    },
    ...restConfig,
    mutationFn: adjustStock,
  });
};
