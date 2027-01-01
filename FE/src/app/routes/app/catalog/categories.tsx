import type { QueryClient } from "@tanstack/react-query";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { paths } from "@/config/paths";
import {
  getAttributeDefinitionsQueryOptions,
  useAttributeDefinitions,
} from "@/features/attributes/api/get-attribute-definitions";
import { getCategoriesQueryOptions } from "@/features/categories/api/get-categories";
import { CategoriesTree } from "@/features/categories/components/categories-tree";

export const clientLoader = (queryClient: QueryClient) => () => {
  void queryClient.prefetchQuery(getCategoriesQueryOptions());
  void queryClient.prefetchQuery(getAttributeDefinitionsQueryOptions());
  return null;
};

export const ErrorBoundary = RouteError;

const CategoriesRoute = () => {
  const definitionsQuery = useAttributeDefinitions();

  return (
    <ContentLayout
      title="Categories"
      breadcrumbs={[
        { label: "Dashboard", to: paths.app.dashboard.getHref() },
        { label: "Categories" },
      ]}
    >
      <CategoriesTree attributeDefinitions={definitionsQuery.data ?? []} />
    </ContentLayout>
  );
};

export default CategoriesRoute;
