import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { productImageSchema, type ProductDetails, type ProductImage } from "@/types/catalog";

import { refreshProduct } from "./invalidate-product";

type ReorderProductImagesVariables = {
  productId: string;
  imageIds: string[];
};

export const reorderProductImages = async ({
  productId,
  imageIds,
}: ReorderProductImagesVariables): Promise<ProductImage[]> => {
  const response = await api.put(`/products/${productId}/images/order`, { imageIds });
  return parseResponse(z.array(productImageSchema), response.data);
};

type UseReorderProductImagesOptions = {
  mutationConfig?: MutationConfig<typeof reorderProductImages>;
};

export const useReorderProductImages = ({
  mutationConfig,
}: UseReorderProductImagesOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onMutate: async ({ productId, imageIds }) => {
      const key = queryKeys.products.detail(productId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ProductDetails>(key);
      if (previous) {
        const byId = new Map(previous.images.map((image) => [image.id, image]));
        const images = imageIds.flatMap((id, index) => {
          const image = byId.get(id);
          return image ? [{ ...image, sortOrder: index, isPrimary: index === 0 }] : [];
        });
        queryClient.setQueryData<ProductDetails>(key, { ...previous, images });
      }
      return { previous };
    },
    onSuccess: (images, variables, ...rest) => {
      queryClient.setQueryData<ProductDetails>(
        queryKeys.products.detail(variables.productId),
        (current) => (current ? { ...current, images } : current),
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      onSuccess?.(images, variables, ...rest);
    },
    onError: (error, variables, context, ...rest) => {
      refreshProduct(queryClient, variables.productId);
      onError?.(error, variables, context, ...rest);
    },
    ...restConfig,
    mutationFn: reorderProductImages,
  });
};
