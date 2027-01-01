import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import type { MutationConfig } from "@/lib/react-query";
import { productDetailsSchema, type ProductDetails } from "@/types/catalog";
import { idempotencyKey } from "@/utils/http-headers";

import type { CreateProductRequest } from "../types";

import { storeProduct } from "./invalidate-product";

type CreateProductVariables = {
  data: CreateProductRequest;
  idempotencyKey: string;
};

export const createProduct = async ({
  data,
  idempotencyKey: key,
}: CreateProductVariables): Promise<ProductDetails> => {
  const response = await api.post("/products", data, { headers: idempotencyKey(key) });
  return parseResponse(productDetailsSchema, response.data);
};

type UseCreateProductOptions = {
  mutationConfig?: MutationConfig<typeof createProduct>;
};

export const useCreateProduct = ({ mutationConfig }: UseCreateProductOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (product, ...rest) => {
      storeProduct(queryClient, product);
      onSuccess?.(product, ...rest);
    },
    ...restConfig,
    mutationFn: createProduct,
  });
};
