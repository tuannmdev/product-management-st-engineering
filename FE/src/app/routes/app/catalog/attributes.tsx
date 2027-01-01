import type { QueryClient } from "@tanstack/react-query";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { paths } from "@/config/paths";
import { getAttributeDefinitionsQueryOptions } from "@/features/attributes/api/get-attribute-definitions";
import { AttributeDefinitionsList } from "@/features/attributes/components/attribute-definitions-list";

export const clientLoader = (queryClient: QueryClient) => () => {
  void queryClient.prefetchQuery(getAttributeDefinitionsQueryOptions());
  return null;
};

export const ErrorBoundary = RouteError;

const AttributesRoute = () => (
  <ContentLayout
    title="Attributes"
    breadcrumbs={[
      { label: "Dashboard", to: paths.app.dashboard.getHref() },
      { label: "Attributes" },
    ]}
  >
    <AttributeDefinitionsList />
  </ContentLayout>
);

export default AttributesRoute;
