import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo, type ComponentType } from "react";
import {
  Navigate,
  createBrowserRouter,
  RouterProvider,
  type ActionFunction,
  type LoaderFunction,
  type RouteObject,
} from "react-router";

import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { ProtectedRoute } from "@/lib/auth";

import AppRoot, { ErrorBoundary as AppRootErrorBoundary } from "./routes/app/root";

type RouteModule = {
  default: ComponentType;
  clientLoader?: (queryClient: QueryClient) => LoaderFunction;
  clientAction?: (queryClient: QueryClient) => ActionFunction;
  ErrorBoundary?: ComponentType;
};

const convert = (queryClient: QueryClient) => (module: RouteModule) => {
  const { clientLoader, clientAction, default: Component, ...rest } = module;
  return {
    ...rest,
    loader: clientLoader?.(queryClient),
    action: clientAction?.(queryClient),
    Component,
  };
};

export const createAppRoutes = (queryClient: QueryClient): RouteObject[] => [
  {
    path: paths.home.path,
    element: <Navigate to={paths.app.dashboard.getHref()} replace />,
  },
  {
    path: paths.auth.login.path,
    lazy: () => import("./routes/auth/login").then(convert(queryClient)),
  },
  {
    path: paths.app.root.path,
    element: (
      <ProtectedRoute>
        <AppRoot />
      </ProtectedRoute>
    ),
    ErrorBoundary: AppRootErrorBoundary,
    hydrateFallbackElement: <Spinner minHeight="100vh" />,
    children: [
      {
        index: true,
        lazy: () => import("./routes/app/dashboard").then(convert(queryClient)),
      },
      {
        path: paths.app.products.path,
        lazy: () => import("./routes/app/products/products").then(convert(queryClient)),
      },
      {
        path: paths.app.createProduct.path,
        lazy: () => import("./routes/app/products/create-product").then(convert(queryClient)),
      },
      {
        path: paths.app.product.path,
        lazy: () => import("./routes/app/products/product").then(convert(queryClient)),
      },
      {
        path: paths.app.editProduct.path,
        lazy: () => import("./routes/app/products/edit-product").then(convert(queryClient)),
      },
      {
        path: paths.app.categories.path,
        lazy: () => import("./routes/app/catalog/categories").then(convert(queryClient)),
      },
      {
        path: paths.app.brands.path,
        lazy: () => import("./routes/app/catalog/brands").then(convert(queryClient)),
      },
      {
        path: paths.app.attributes.path,
        lazy: () => import("./routes/app/catalog/attributes").then(convert(queryClient)),
      },
    ],
  },
  {
    path: "*",
    lazy: () => import("./routes/not-found").then(convert(queryClient)),
  },
];

export const AppRouter = () => {
  const queryClient = useQueryClient();
  const router = useMemo(() => createBrowserRouter(createAppRoutes(queryClient)), [queryClient]);
  return <RouterProvider router={router} />;
};
