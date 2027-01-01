import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { Alert, Button, Stack } from "@mui/material";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useParams, type LoaderFunctionArgs } from "react-router";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { getBrandsQueryOptions, useBrands } from "@/features/brands/api/get-brands";
import { getCategoriesQueryOptions, useCategories } from "@/features/categories/api/get-categories";
import { toCategoryOptions } from "@/features/categories/utils/flatten-categories";
import {
  getCategoryAttributesQueryOptions,
  useCategoryAttributes,
} from "@/features/products/api/get-category-attributes";
import { getProductQueryOptions, useProduct } from "@/features/products/api/get-product";
import { ProductForm } from "@/features/products/components/product-form";
import { ProductImages } from "@/features/products/components/product-images";
import { ProductStatusActions } from "@/features/products/components/product-status-actions";
import { VariantsEditor } from "@/features/products/components/variants-editor";
import { Authorization, ROLES } from "@/lib/authorization";
import { getErrorMessage, toApiError } from "@/lib/problem-details";

export const clientLoader =
  (queryClient: QueryClient) =>
  async ({ params }: LoaderFunctionArgs) => {
    void queryClient.prefetchQuery(getCategoriesQueryOptions());
    void queryClient.prefetchQuery(getBrandsQueryOptions());
    const product = await queryClient.ensureQueryData(
      getProductQueryOptions(params.productId ?? ""),
    );
    void queryClient.prefetchQuery(getCategoryAttributesQueryOptions(product.categoryId));
    return null;
  };

export const ErrorBoundary = RouteError;

const EditProductRoute = () => {
  const { productId = "" } = useParams();
  const navigate = useNavigate();
  const addNotification = useNotifications((state) => state.addNotification);
  const productQuery = useProduct({ id: productId });
  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();
  const product = productQuery.data;
  const attributesQuery = useCategoryAttributes(product?.categoryId ?? null);
  const [formDirty, setFormDirty] = useState(false);
  const [formVersion, setFormVersion] = useState(product?.version);
  const [discardCount, setDiscardCount] = useState(0);
  if (!formDirty && product && product.version !== formVersion) {
    setFormVersion(product.version);
  }

  const categoryOptions = useMemo(
    () => toCategoryOptions(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );
  const brandOptions = useMemo(
    () => (brandsQuery.data ?? []).map((brand) => ({ value: brand.id, label: brand.name })),
    [brandsQuery.data],
  );

  const renderContent = () => {
    const error =
      productQuery.error ?? categoriesQuery.error ?? brandsQuery.error ?? attributesQuery.error;
    const attributesReady = formDirty || !!attributesQuery.data;
    if (productQuery.isError && toApiError(productQuery.error).status === 404) {
      return (
        <ErrorState
          title="Product not found"
          message="This product does not exist or has been deleted."
          action={
            <Button component={RouterLink} to={paths.app.products.getHref()} variant="contained">
              Back to products
            </Button>
          }
        />
      );
    }
    if (error && (!product || !categoriesQuery.data || !brandsQuery.data || !attributesReady)) {
      return (
        <ErrorState
          message={getErrorMessage(error)}
          onRetry={() => {
            void productQuery.refetch();
            void categoriesQuery.refetch();
            void brandsQuery.refetch();
            void attributesQuery.refetch();
          }}
        />
      );
    }
    if (!product || !categoriesQuery.data || !brandsQuery.data || !attributesReady) {
      return <Spinner />;
    }
    return (
      <Stack spacing={3}>
        {formVersion !== undefined && product.version !== formVersion && (
          <Alert severity="warning">
            This product was updated after you started editing. Saving will report a conflict so you
            can reload the latest version.
          </Alert>
        )}
        <ProductForm
          key={`${product.id}:${formVersion ?? product.version}:${discardCount}`}
          mode="edit"
          product={product}
          initialCategoryAttributes={attributesQuery.data}
          categoryOptions={categoryOptions}
          brandOptions={brandOptions}
          onCancel={() => navigate(paths.app.product.getHref(product.id))}
          onDirtyChange={setFormDirty}
          onDiscard={() => {
            setFormDirty(false);
            setDiscardCount((count) => count + 1);
          }}
          onSuccess={(saved) => {
            addNotification({ type: "success", title: "Product saved", message: saved.name });
            navigate(paths.app.product.getHref(saved.id));
          }}
        />
        <VariantsEditor product={product} allowEdit />
        <ProductImages product={product} editable />
      </Stack>
    );
  };

  return (
    <ContentLayout
      title={product ? `Edit ${product.name}` : "Edit product"}
      breadcrumbs={[
        { label: "Products", to: paths.app.products.getHref() },
        ...(product ? [{ label: product.name, to: paths.app.product.getHref(product.id) }] : []),
        { label: "Edit" },
      ]}
      actions={
        product && (
          <Authorization allowedRoles={[ROLES.ADMIN]}>
            <ProductStatusActions
              product={product}
              disabledReason={
                formDirty ? "Save or discard your changes before changing status" : null
              }
            />
            <Button
              component={RouterLink}
              to={paths.app.product.getHref(product.id)}
              startIcon={<VisibilityOutlinedIcon />}
            >
              View
            </Button>
          </Authorization>
        )
      }
    >
      <Authorization
        allowedRoles={[ROLES.ADMIN]}
        forbiddenFallback={
          <ErrorState title="Access denied" message="Only administrators can edit products." />
        }
      >
        {renderContent()}
      </Authorization>
    </ContentLayout>
  );
};

export default EditProductRoute;
