export const paths = {
  home: {
    path: "/",
    getHref: () => "/",
  },
  auth: {
    login: {
      path: "/auth/login",
      getHref: (redirectTo?: string | null) =>
        `/auth/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""}`,
    },
  },
  app: {
    root: {
      path: "/app",
      getHref: () => "/app",
    },
    dashboard: {
      path: "",
      getHref: () => "/app",
    },
    products: {
      path: "products",
      getHref: () => "/app/products",
    },
    createProduct: {
      path: "products/new",
      getHref: () => "/app/products/new",
    },
    product: {
      path: "products/:productId",
      getHref: (id: string) => `/app/products/${id}`,
    },
    editProduct: {
      path: "products/:productId/edit",
      getHref: (id: string) => `/app/products/${id}/edit`,
    },
    categories: {
      path: "catalog/categories",
      getHref: () => "/app/catalog/categories",
    },
    brands: {
      path: "catalog/brands",
      getHref: () => "/app/catalog/brands",
    },
    attributes: {
      path: "catalog/attributes",
      getHref: () => "/app/catalog/attributes",
    },
  },
} as const;
