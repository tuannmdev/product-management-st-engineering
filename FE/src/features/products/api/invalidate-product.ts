import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import type { ProductDetails } from "@/types/catalog";

export const storeProduct = (queryClient: QueryClient, product: ProductDetails) => {
  queryClient.setQueryData(queryKeys.products.detail(product.id), product);
  void queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
};

export const refreshProduct = (queryClient: QueryClient, productId: string) => {
  void queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
};
