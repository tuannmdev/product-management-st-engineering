import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { brandSchema, type Brand } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import { toSaveBrandRequest, type SaveBrandInput } from "./save-brand-input";

type UpdateBrandVariables = {
  id: string;
  version: number;
  data: SaveBrandInput;
};

export const updateBrand = async ({ id, version, data }: UpdateBrandVariables): Promise<Brand> => {
  const response = await api.put(`/brands/${id}`, toSaveBrandRequest(data), {
    headers: ifMatch(version),
  });
  return parseResponse(brandSchema, response.data);
};

type UseUpdateBrandOptions = {
  mutationConfig?: MutationConfig<typeof updateBrand>;
};

export const useUpdateBrand = ({ mutationConfig }: UseUpdateBrandOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.brands.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: updateBrand,
  });
};
