export type ProductListParams = {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: string;
  brandId?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  attributes?: Record<string, string>;
};

export const queryKeys = {
  products: {
    all: ["products"] as const,
    lists: () => ["products", "list"] as const,
    list: (params: ProductListParams) => ["products", "list", params] as const,
    detail: (id: string) => ["products", "detail", id] as const,
  },
  categories: {
    all: ["categories"] as const,
    tree: () => ["categories", "tree"] as const,
    detail: (id: string) => ["categories", "detail", id] as const,
    attributes: (id: string) => ["categories", "attributes", id] as const,
  },
  brands: {
    all: ["brands"] as const,
    list: () => ["brands", "list"] as const,
    detail: (id: string) => ["brands", "detail", id] as const,
  },
  attributeDefinitions: {
    all: ["attribute-definitions"] as const,
    list: () => ["attribute-definitions", "list"] as const,
    detail: (id: string) => ["attribute-definitions", "detail", id] as const,
  },
};
