import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useNavigate } from "react-router";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { getBrandsQueryOptions, useBrands } from "@/features/brands/api/get-brands";
import { getCategoriesQueryOptions, useCategories } from "@/features/categories/api/get-categories";
import { toCategoryOptions } from "@/features/categories/utils/flatten-categories";
import { ProductForm } from "@/features/products/components/product-form";
import { Authorization, ROLES } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";

export const clientLoader = (queryClient: QueryClient) => () => {
  void queryClient.prefetchQuery(getCategoriesQueryOptions());
  void queryClient.prefetchQuery(getBrandsQueryOptions());
  return null;
};

export const ErrorBoundary = RouteError;

const CreateProductRoute = () => {
  const navigate = useNavigate();
  const addNotification = useNotifications((state) => state.addNotification);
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

  const renderContent = () => {
    if (categoriesQuery.isError || brandsQuery.isError) {
      return (
        <ErrorState
          title="Unable to load the form"
          message={getErrorMessage(categoriesQuery.error ?? brandsQuery.error)}
          onRetry={() => {
            void categoriesQuery.refetch();
            void brandsQuery.refetch();
          }}
        />
      );
    }
    if (categoriesQuery.isPending || brandsQuery.isPending) {
      return <Spinner />;
    }
    return (
      <ProductForm
        mode="create"
        categoryOptions={categoryOptions}
        brandOptions={brandOptions}
        onCancel={() => navigate(paths.app.products.getHref())}
        onSuccess={(product) => {
          addNotification({
            type: "success",
            title: "Product created",
            message: "You can now upload images and manage variants.",
          });
          navigate(paths.app.editProduct.getHref(product.id), { replace: true });
        }}
      />
    );
  };

  return (
    <ContentLayout
      title="New product"
      breadcrumbs={[
        { label: "Products", to: paths.app.products.getHref() },
        { label: "New product" },
      ]}
    >
      <Authorization
        allowedRoles={[ROLES.ADMIN]}
        forbiddenFallback={
          <ErrorState title="Access denied" message="Only administrators can create products." />
        }
      >
        {renderContent()}
      </Authorization>
    </ContentLayout>
  );
};

export default CreateProductRoute;
