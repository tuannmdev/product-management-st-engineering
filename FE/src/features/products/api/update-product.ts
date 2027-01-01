import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productDetailsSchema, type ProductDetails } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import type { ProductRequest } from "../types";

import { storeProduct } from "./invalidate-product";

type UpdateProductVariables = {
  id: string;
  version: number;
  data: ProductRequest;
};

export const updateProduct = async ({
  id,
  version,
  data,
}: UpdateProductVariables): Promise<ProductDetails> => {
  const response = await api.put(`/products/${id}`, data, { headers: ifMatch(version) });
  return parseResponse(productDetailsSchema, response.data);
};

type UseUpdateProductOptions = {
  mutationConfig?: MutationConfig<typeof updateProduct>;
};

export const useUpdateProduct = ({ mutationConfig }: UseUpdateProductOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (product, ...rest) => {
      storeProduct(queryClient, product);
      onSuccess?.(product, ...rest);
    },
    ...restConfig,
    mutationFn: updateProduct,
  });
};
