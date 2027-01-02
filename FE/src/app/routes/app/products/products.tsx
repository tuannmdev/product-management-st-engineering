import AddIcon from "@mui/icons-material/Add";
import { Button, Divider, Paper } from "@mui/material";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Link as RouterLink, type LoaderFunctionArgs } from "react-router";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { paths } from "@/config/paths";
import { getBrandsQueryOptions, useBrands } from "@/features/brands/api/get-brands";
import { getCategoriesQueryOptions, useCategories } from "@/features/categories/api/get-categories";
import { toCategoryOptions } from "@/features/categories/utils/flatten-categories";
import { getCategoryAttributesQueryOptions } from "@/features/products/api/get-category-attributes";
import { getProductsQueryOptions } from "@/features/products/api/get-products";
import { ProductsFilter } from "@/features/products/components/products-filter";
import { ProductsList } from "@/features/products/components/products-list";
import {
  parseProductFilters,
  useProductFilters,
} from "@/features/products/hooks/use-product-filters";
import { Authorization, ROLES } from "@/lib/authorization";

export const clientLoader =
  (queryClient: QueryClient) =>
  ({ request }: LoaderFunctionArgs) => {
    const params = parseProductFilters(new URL(request.url).searchParams);
    void queryClient.prefetchQuery(getProductsQueryOptions(params));
    void queryClient.prefetchQuery(getCategoriesQueryOptions());
    void queryClient.prefetchQuery(getBrandsQueryOptions());
    if (params.categoryId) {
      void queryClient.prefetchQuery(getCategoryAttributesQueryOptions(params.categoryId));
    }
    return null;
  };

export const ErrorBoundary = RouteError;

const ProductsRoute = () => {
  const { params, setFilters, setPagination, resetFilters, hasActiveFilters } = useProductFilters();
  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();

  const categoryOptions = useMemo(
    () => toCategoryOptions(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const brandOptions = useMemo(
    () => (brandsQuery.data ?? []).map((brand) => ({ value: brand.id, label: brand.name })),
    [brandsQuery.data],
  );

  return (
    <ContentLayout
      title="Products"
      breadcrumbs={[
        { label: "Dashboard", to: paths.app.dashboard.getHref() },
        { label: "Products" },
      ]}
      actions={
        <Authorization allowedRoles={[ROLES.ADMIN]}>
          <Button
            component={RouterLink}
            to={paths.app.createProduct.getHref()}
            variant="contained"
            startIcon={<AddIcon />}
          >
            New product
          </Button>
        </Authorization>
      }
    >
      <Paper variant="outlined">
        <ProductsFilter
          params={params}
          categoryOptions={categoryOptions}
          brandOptions={brandOptions}
          hasActiveFilters={hasActiveFilters}
          onChange={setFilters}
          onReset={resetFilters}
        />
        <Divider />
        <ProductsList
          params={params}
          hasActiveFilters={hasActiveFilters}
          onFiltersChange={setFilters}
          onPaginationChange={setPagination}
          onClearFilters={resetFilters}
        />
      </Paper>
    </ContentLayout>
  );
};

export default ProductsRoute;
