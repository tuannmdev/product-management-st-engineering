import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productDetailsSchema, type ProductDetails, type ProductStatus } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import { storeProduct } from "./invalidate-product";

type UpdateProductStatusVariables = {
  id: string;
  version: number;
  status: ProductStatus;
};

export const updateProductStatus = async ({
  id,
  version,
  status,
}: UpdateProductStatusVariables): Promise<ProductDetails> => {
  const response = await api.patch(
    `/products/${id}/status`,
    { status },
    { headers: ifMatch(version) },
  );
  return parseResponse(productDetailsSchema, response.data);
};

type UseUpdateProductStatusOptions = {
  mutationConfig?: MutationConfig<typeof updateProductStatus>;
};

export const useUpdateProductStatus = ({ mutationConfig }: UseUpdateProductStatusOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (product, ...rest) => {
      storeProduct(queryClient, product);
      onSuccess?.(product, ...rest);
    },
    ...restConfig,
    mutationFn: updateProductStatus,
  });
};
