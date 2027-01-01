import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { MutationConfig } from "@/lib/react-query";
import { ifMatch } from "@/utils/http-headers";

export const deleteAttributeDefinition = async ({
  id,
  version,
}: {
  id: string;
  version: number;
}) => {
  await api.delete(`/attribute-definitions/${id}`, { headers: ifMatch(version) });
};

type UseDeleteAttributeDefinitionOptions = {
  mutationConfig?: MutationConfig<typeof deleteAttributeDefinition>;
};

export const useDeleteAttributeDefinition = ({
  mutationConfig,
}: UseDeleteAttributeDefinitionOptions = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restConfig } = mutationConfig ?? {};

  return useMutation({
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attributeDefinitions.all });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: deleteAttributeDefinition,
  });
};
