import type { QueryClient } from "@tanstack/react-query";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { paths } from "@/config/paths";
import { getBrandsQueryOptions } from "@/features/brands/api/get-brands";
import { BrandsList } from "@/features/brands/components/brands-list";

export const clientLoader = (queryClient: QueryClient) => () => {
  void queryClient.prefetchQuery(getBrandsQueryOptions());
  return null;
};

export const ErrorBoundary = RouteError;

const BrandsRoute = () => (
  <ContentLayout
    title="Brands"
    breadcrumbs={[{ label: "Dashboard", to: paths.app.dashboard.getHref() }, { label: "Brands" }]}
  >
    <BrandsList />
  </ContentLayout>
);

export default BrandsRoute;
