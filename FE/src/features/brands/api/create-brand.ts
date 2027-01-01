import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { brandSchema, type Brand } from "@/types/catalog";

import { toSaveBrandRequest, type SaveBrandInput } from "./save-brand-input";

export const createBrand = async ({ data }: { data: SaveBrandInput }): Promise<Brand> => {
  const response = await api.post("/brands", toSaveBrandRequest(data));
  return parseResponse(brandSchema, response.data);
};

type UseCreateBrandOptions = {
  mutationConfig?: MutationConfig<typeof createBrand>;
};

export const useCreateBrand = ({ mutationConfig }: UseCreateBrandOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.brands.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: createBrand,
  });
};
