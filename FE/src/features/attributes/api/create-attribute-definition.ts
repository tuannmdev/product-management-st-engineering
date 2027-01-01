import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { attributeDefinitionSchema, type AttributeDefinition } from "@/types/catalog";

import { toAllowedValues, type AttributeDefinitionInput } from "./attribute-definition-input";

export const createAttributeDefinition = async ({
  data,
}: {
  data: AttributeDefinitionInput;
}): Promise<AttributeDefinition> => {
  const response = await api.post("/attribute-definitions", {
    code: data.code.trim(),
    name: data.name.trim(),
    dataType: data.dataType,
    allowedValues: toAllowedValues(data),
    isVariantAxis: data.isVariantAxis,
  });
  return parseResponse(attributeDefinitionSchema, response.data);
};

type UseCreateAttributeDefinitionOptions = {
  mutationConfig?: MutationConfig<typeof createAttributeDefinition>;
};

export const useCreateAttributeDefinition = ({
  mutationConfig,
}: UseCreateAttributeDefinitionOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attributeDefinitions.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: createAttributeDefinition,
  });
};
