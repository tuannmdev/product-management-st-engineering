import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { attributeDefinitionSchema, type AttributeDefinition } from "@/types/catalog";
import { ifMatch } from "@/utils/http-headers";

import { toAllowedValues, type AttributeDefinitionInput } from "./attribute-definition-input";

type UpdateAttributeDefinitionVariables = {
  id: string;
  version: number;
  data: AttributeDefinitionInput;
};

export const updateAttributeDefinition = async ({
  id,
  version,
  data,
}: UpdateAttributeDefinitionVariables): Promise<AttributeDefinition> => {
  const response = await api.put(
    `/attribute-definitions/${id}`,
    {
      name: data.name.trim(),
      allowedValues: toAllowedValues(data),
      isVariantAxis: data.isVariantAxis,
    },
    { headers: ifMatch(version) },
  );
  return parseResponse(attributeDefinitionSchema, response.data);
};

type UseUpdateAttributeDefinitionOptions = {
  mutationConfig?: MutationConfig<typeof updateAttributeDefinition>;
};

export const useUpdateAttributeDefinition = ({
  mutationConfig,
}: UseUpdateAttributeDefinitionOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attributeDefinitions.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: updateAttributeDefinition,
  });
};
