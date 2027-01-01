import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { Button } from "@mui/material";
import type { QueryClient } from "@tanstack/react-query";
import { Link as RouterLink, useNavigate, useParams, type LoaderFunctionArgs } from "react-router";

import { RouteError } from "@/components/errors/route-error";
import { ContentLayout } from "@/components/layouts/content-layout";
import { ErrorState } from "@/components/ui/error-state";
import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { getProductQueryOptions, useProduct } from "@/features/products/api/get-product";
import { DeleteProduct } from "@/features/products/components/delete-product";
import { ProductStatusActions } from "@/features/products/components/product-status-actions";
import { ProductView } from "@/features/products/components/product-view";
import { Authorization, ROLES } from "@/lib/authorization";
import { getErrorMessage, toApiError } from "@/lib/problem-details";

export const clientLoader =
  (queryClient: QueryClient) =>
  async ({ params }: LoaderFunctionArgs) => {
    await queryClient.ensureQueryData(getProductQueryOptions(params.productId ?? ""));
    return null;
  };

export const ErrorBoundary = RouteError;

const ProductRoute = () => {
  const { productId = "" } = useParams();
  const navigate = useNavigate();
  const productQuery = useProduct({ id: productId });
  const product = productQuery.data;
  const breadcrumbs = [
    { label: "Products", to: paths.app.products.getHref() },
    { label: product?.name ?? "Product" },
  ];

  if (productQuery.isError && (!product || toApiError(productQuery.error).status === 404)) {
    const notFound = toApiError(productQuery.error).status === 404;
    return (
      <ContentLayout title={notFound ? "Product not found" : "Product"} breadcrumbs={breadcrumbs}>
        <ErrorState
          title={notFound ? "Product not found" : "Unable to load product"}
          message={
            notFound
              ? "This product does not exist or has been deleted."
              : getErrorMessage(productQuery.error)
          }
          onRetry={notFound ? undefined : () => productQuery.refetch()}
          action={
            <Button component={RouterLink} to={paths.app.products.getHref()} variant="contained">
              Back to products
            </Button>
          }
        />
      </ContentLayout>
    );
  }

  if (!product) {
    return <Spinner />;
  }

  return (
    <ContentLayout
      title={product.name}
      breadcrumbs={breadcrumbs}
      actions={
        <Authorization allowedRoles={[ROLES.ADMIN]}>
          <DeleteProduct
            productId={product.id}
            productName={product.name}
            version={product.version}
            variant="button"
            onDeleted={() => navigate(paths.app.products.getHref(), { replace: true })}
          />
          <ProductStatusActions product={product} />
          <Button
            component={RouterLink}
            to={paths.app.editProduct.getHref(product.id)}
            variant="contained"
            startIcon={<EditOutlinedIcon />}
          >
            Edit
          </Button>
        </Authorization>
      }
    >
      <ProductView product={product} />
    </ContentLayout>
  );
};

export default ProductRoute;
