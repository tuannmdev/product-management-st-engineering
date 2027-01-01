import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { parseResponse } from "@/lib/parse-response";
import { queryKeys } from "@/lib/query-keys";
import type { QueryConfig } from "@/lib/react-query";
import { attributeDefinitionSchema, type AttributeDefinition } from "@/types/catalog";

export const getAttributeDefinitions = async (): Promise<AttributeDefinition[]> => {
  const response = await api.get("/attribute-definitions");
  return parseResponse(z.array(attributeDefinitionSchema), response.data);
};

export const getAttributeDefinitionsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.attributeDefinitions.list(),
    queryFn: getAttributeDefinitions,
    staleTime: 5 * 60_000,
  });

type UseAttributeDefinitionsOptions = {
  queryConfig?: QueryConfig<typeof getAttributeDefinitionsQueryOptions>;
};

export const useAttributeDefinitions = ({ queryConfig }: UseAttributeDefinitionsOptions = {}) =>
  useQuery({ ...getAttributeDefinitionsQueryOptions(), ...queryConfig });
