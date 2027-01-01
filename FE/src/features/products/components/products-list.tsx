import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { Avatar, Box, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
  type GridSortModel,
} from "@mui/x-data-grid";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo } from "react";
import { Link as RouterLink } from "react-router";

import { ErrorState } from "@/components/ui/error-state";
import { paths } from "@/config/paths";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";
import type { ProductListParams } from "@/lib/query-keys";
import type { ProductListItem } from "@/types/catalog";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

import { getProductQueryOptions } from "../api/get-product";
import { useProducts } from "../api/get-products";
import { PAGE_SIZE_OPTIONS, type ProductFilterChanges } from "../hooks/use-product-filters";

import { DeleteProduct } from "./delete-product";
import { ProductStatusChip } from "./product-status-chip";
import { ProductsNoRows } from "./products-no-rows";

type ProductsListProps = {
  params: ProductListParams;
  hasActiveFilters: boolean;
  onFiltersChange: (changes: ProductFilterChanges) => void;
  onPaginationChange: (page: number, pageSize: number) => void;
  onClearFilters: () => void;
};

const SORT_FIELDS: Record<string, string> = {
  name: "name",
  basePrice: "price",
  createdAt: "createdAt",
};

const toSortModel = (sort: string | undefined): GridSortModel => {
  if (!sort) {
    return [];
  }
  const descending = sort.startsWith("-");
  const key = descending ? sort.slice(1) : sort;
  const field = Object.entries(SORT_FIELDS).find(([, value]) => value === key)?.[0];
  return field ? [{ field, sort: descending ? "desc" : "asc" }] : [];
};

const formatPriceRange = (item: ProductListItem) => {
  if (item.minPrice == null || item.maxPrice == null) {
    return formatCurrency(item.basePrice, item.currency);
  }
  if (item.minPrice === item.maxPrice) {
    return formatCurrency(item.minPrice, item.currency);
  }
  return `${formatCurrency(item.minPrice, item.currency)} – ${formatCurrency(item.maxPrice, item.currency)}`;
};

export const ProductsList = ({
  params,
  hasActiveFilters,
  onFiltersChange,
  onPaginationChange,
  onClearFilters,
}: ProductsListProps) => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuthorization();
  const productsQuery = useProducts({ params });
  const data = productsQuery.data;

  useEffect(() => {
    if (data && data.totalPages > 0 && params.page > data.totalPages) {
      onPaginationChange(data.totalPages, params.pageSize);
    }
  }, [data, params.page, params.pageSize, onPaginationChange]);

  const prefetchProduct = useCallback(
    (id: string) => {
      void queryClient.prefetchQuery(getProductQueryOptions(id));
    },
    [queryClient],
  );

  const columns = useMemo<GridColDef<ProductListItem>[]>(
    () => [
      {
        field: "primaryImageUrl",
        headerName: "",
        width: 72,
        sortable: false,
        renderCell: ({ row }) => (
          <Avatar
            variant="rounded"
            src={row.primaryImageUrl ?? undefined}
            alt={row.name}
            sx={{
              width: 48,
              height: 48,
              borderRadius: "12px",
              bgcolor: "grey.100",
              color: "grey.300",
            }}
            slotProps={{ img: { loading: "lazy" } }}
          >
            <ImageOutlinedIcon />
          </Avatar>
        ),
      },
      {
        field: "name",
        headerName: "Product",
        flex: 1,
        minWidth: 220,
        renderCell: ({ row }) => (
          <Box sx={{ minWidth: 0, py: 1 }}>
            <Link
              component={RouterLink}
              to={paths.app.product.getHref(row.id)}
              underline="hover"
              color="text.primary"
              sx={{ fontWeight: 500, display: "block" }}
              noWrap
            >
              {row.name}
            </Link>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {row.slug}
            </Typography>
          </Box>
        ),
      },
      {
        field: "categoryName",
        headerName: "Category",
        width: 150,
        sortable: false,
      },
      {
        field: "brandName",
        headerName: "Brand",
        width: 140,
        sortable: false,
        valueFormatter: (value: string | null) => value ?? "-",
      },
      {
        field: "basePrice",
        headerName: "Price",
        width: 190,
        renderCell: ({ row }) => formatPriceRange(row),
      },
      {
        field: "totalStock",
        headerName: "Stock",
        width: 120,
        sortable: false,
        renderCell: ({ row }) => (
          <Box>
            <Typography
              variant="body2"
              color={row.variantCount > 0 && row.totalStock === 0 ? "error" : "text.primary"}
            >
              {formatNumber(row.totalStock)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {row.variantCount} variant{row.variantCount === 1 ? "" : "s"}
            </Typography>
          </Box>
        ),
      },
      {
        field: "status",
        headerName: "Status",
        width: 110,
        sortable: false,
        renderCell: ({ row }) => <ProductStatusChip status={row.status} />,
      },
      {
        field: "createdAt",
        headerName: "Created",
        width: 170,
        valueFormatter: (value: string) => formatDateTime(value),
      },
      {
        field: "actions",
        headerName: "",
        width: canWrite ? 130 : 60,
        sortable: false,
        align: "right",
        renderCell: ({ row }) => (
          <Stack direction="row" sx={{ justifyContent: "flex-end", width: "100%" }}>
            <Tooltip title="View">
              <IconButton
                size="small"
                component={RouterLink}
                to={paths.app.product.getHref(row.id)}
                aria-label={`View ${row.name}`}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            {canWrite && (
              <>
                <Tooltip title="Edit">
                  <IconButton
                    size="small"
                    component={RouterLink}
                    to={paths.app.editProduct.getHref(row.id)}
                    aria-label={`Edit ${row.name}`}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <DeleteProduct productId={row.id} productName={row.name} />
              </>
            )}
          </Stack>
        ),
      },
    ],
    [canWrite],
  );

  const paginationModel = useMemo<GridPaginationModel>(
    () => ({ page: params.page - 1, pageSize: params.pageSize }),
    [params.page, params.pageSize],
  );
  const sortModel = useMemo(() => toSortModel(params.sort), [params.sort]);

  if (productsQuery.isError && !data) {
    return (
      <ErrorState
        title="Unable to load products"
        message={getErrorMessage(productsQuery.error)}
        onRetry={() => productsQuery.refetch()}
      />
    );
  }

  return (
    <DataGrid
      rows={data?.items ?? []}
      columns={columns}
      rowCount={data?.totalCount ?? 0}
      loading={productsQuery.isPending || productsQuery.isPlaceholderData}
      autoHeight
      rowHeight={72}
      paginationMode="server"
      sortingMode="server"
      paginationModel={paginationModel}
      onPaginationModelChange={(model) => onPaginationChange(model.page + 1, model.pageSize)}
      pageSizeOptions={[...PAGE_SIZE_OPTIONS]}
      sortModel={sortModel}
      sortingOrder={["asc", "desc"]}
      onSortModelChange={(model) => {
        const [item] = model;
        const field = item ? SORT_FIELDS[item.field] : undefined;
        onFiltersChange({
          sort: field ? `${item?.sort === "desc" ? "-" : ""}${field}` : undefined,
        });
      }}
      disableColumnFilter
      disableColumnMenu
      disableRowSelectionOnClick
      slots={{ noRowsOverlay: ProductsNoRows }}
      slotProps={{
        noRowsOverlay: { hasActiveFilters, onClearFilters },
        row: {
          onMouseEnter: (event) => {
            const id = event.currentTarget.getAttribute("data-id");
            if (id) {
              prefetchProduct(id);
            }
          },
        },
        loadingOverlay: { variant: "skeleton", noRowsVariant: "skeleton" },
      }}
      sx={{ "--DataGrid-overlayHeight": "280px" }}
    />
  );
};
