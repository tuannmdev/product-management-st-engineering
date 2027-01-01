import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { productImageSchema, type ProductImage } from "@/types/catalog";

type UploadProductImageVariables = {
  productId: string;
  file: File;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

export const uploadProductImage = async ({
  productId,
  file,
  onProgress,
  signal,
}: UploadProductImageVariables): Promise<ProductImage> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post(`/products/${productId}/images`, formData, {
    signal,
    onUploadProgress: (event) => {
      if (event.total) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    },
  });
  return parseResponse(productImageSchema, response.data);
};
