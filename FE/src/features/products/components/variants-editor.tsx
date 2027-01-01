import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import InventoryOutlinedIcon from "@mui/icons-material/InventoryOutlined";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useNotifications } from "@/components/ui/notifications";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage, getProblemCode, isConcurrencyConflict } from "@/lib/problem-details";
import type { ProductDetails, ProductVariant } from "@/types/catalog";
import { formatCurrency, formatNumber } from "@/utils/format";

import { useDeleteVariant } from "../api/delete-variant";
import { useCategoryAttributes } from "../api/get-category-attributes";
import { refreshProduct } from "../api/invalidate-product";
import { splitCategoryAttributes } from "../utils/build-attribute-schema";

import { AdjustStockDialog } from "./adjust-stock-dialog";
import { VariantDialog } from "./variant-dialog";

type VariantsEditorProps = {
  product: ProductDetails;
  allowEdit?: boolean;
};

type DialogState =
  | { type: "none" }
  | { type: "variant"; variant: ProductVariant | null }
  | { type: "stock"; variant: ProductVariant }
  | { type: "delete"; variant: ProductVariant };

const LOW_STOCK_THRESHOLD = 5;

export const VariantsEditor = ({ product, allowEdit = false }: VariantsEditorProps) => {
  const queryClient = useQueryClient();
  const { canWrite } = useAuthorization();
  const addNotification = useNotifications((state) => state.addNotification);
  const [dialog, setDialog] = useState<DialogState>({ type: "none" });
  const attributesQuery = useCategoryAttributes(product.categoryId);
  const axes = useMemo(
    () => splitCategoryAttributes(attributesQuery.data ?? []).axes,
    [attributesQuery.data],
  );
  const closeDialog = () => setDialog({ type: "none" });

  const optionColumns = useMemo(() => {
    if (axes.length > 0) {
      return axes.map((axis) => ({ code: axis.code, name: axis.name }));
    }
    const codes = new Set(product.variants.flatMap((variant) => Object.keys(variant.options)));
    return [...codes].map((code) => ({ code, name: code }));
  }, [axes, product.variants]);

  const deleteVariant = useDeleteVariant({
    mutationConfig: {
      onSuccess: () => {
        closeDialog();
        addNotification({ type: "success", title: "Variant deleted" });
      },
      onError: (error) => {
        closeDialog();
        if (isConcurrencyConflict(error)) {
          refreshProduct(queryClient, product.id);
          addNotification({
            type: "warning",
            title: "Variant was changed",
            message: "The latest data has been loaded. Please try again.",
          });
          return;
        }
        addNotification({
          type: "error",
          title: "Unable to delete variant",
          message:
            getProblemCode(error) === "product.last_variant"
              ? "An active product must keep at least one variant. Move it to draft first."
              : getErrorMessage(error),
        });
      },
    },
  });

  const canManage = canWrite && allowEdit;
  const totalStock = product.variants.reduce((sum, variant) => sum + variant.stockQuantity, 0);

  return (
    <Card>
      <CardHeader
        title="Variants"
        subheader={`${product.variants.length} variant${product.variants.length === 1 ? "" : "s"} · ${formatNumber(totalStock)} in stock`}
        slotProps={{ title: { variant: "h6" } }}
        action={
          canManage && (
            <Button
              startIcon={<AddIcon />}
              onClick={() => setDialog({ type: "variant", variant: null })}
              disabled={
                !attributesQuery.isSuccess || (axes.length === 0 && product.variants.length > 0)
              }
            >
              Add variant
            </Button>
          )
        }
      />
      <CardContent sx={{ pt: 0 }}>
        {product.variants.length === 0 ? (
          <EmptyState
            title="No variants"
            description="Add at least one variant with SKU, price and stock before activating the product."
          />
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {optionColumns.map((column) => (
                    <TableCell key={column.code}>{column.name}</TableCell>
                  ))}
                  <TableCell>SKU</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Stock</TableCell>
                  {canWrite && <TableCell align="right">Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {product.variants.map((variant) => (
                  <TableRow key={variant.id} hover>
                    {optionColumns.map((column) => (
                      <TableCell key={column.code}>{variant.options[column.code] ?? "-"}</TableCell>
                    ))}
                    <TableCell sx={{ fontFamily: "monospace" }}>{variant.sku}</TableCell>
                    <TableCell align="right">
                      {formatCurrency(variant.price, product.currency)}
                    </TableCell>
                    <TableCell align="right">
                      {variant.stockQuantity === 0 ? (
                        <Chip label="Out of stock" size="small" color="error" variant="outlined" />
                      ) : (
                        <Typography
                          variant="body2"
                          color={
                            variant.stockQuantity <= LOW_STOCK_THRESHOLD
                              ? "warning.main"
                              : "text.primary"
                          }
                        >
                          {formatNumber(variant.stockQuantity)}
                        </Typography>
                      )}
                    </TableCell>
                    {canWrite && (
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Tooltip title="Adjust stock">
                          <IconButton
                            size="small"
                            onClick={() => setDialog({ type: "stock", variant })}
                            aria-label={`Adjust stock of ${variant.sku}`}
                          >
                            <InventoryOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {allowEdit && (
                          <>
                            <Tooltip title="Edit">
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={!attributesQuery.isSuccess}
                                  onClick={() => setDialog({ type: "variant", variant })}
                                  aria-label={`Edit ${variant.sku}`}
                                >
                                  <EditOutlinedIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton
                                size="small"
                                onClick={() => setDialog({ type: "delete", variant })}
                                aria-label={`Delete ${variant.sku}`}
                              >
                                <DeleteOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>

      {dialog.type === "variant" && (
        <VariantDialog
          open
          productId={product.id}
          basePrice={product.basePrice}
          axes={axes}
          variant={dialog.variant}
          siblings={product.variants}
          onClose={closeDialog}
        />
      )}
      {dialog.type === "stock" && (
        <AdjustStockDialog
          open
          productId={product.id}
          variant={dialog.variant}
          onClose={closeDialog}
        />
      )}
      <ConfirmationDialog
        open={dialog.type === "delete"}
        title="Delete variant?"
        body={
          dialog.type === "delete" ? `Variant ${dialog.variant.sku} will be removed.` : undefined
        }
        confirmText="Delete"
        tone="error"
        isLoading={deleteVariant.isPending}
        onConfirm={() =>
          dialog.type === "delete" &&
          deleteVariant.mutate({
            productId: product.id,
            variantId: dialog.variant.id,
            version: dialog.variant.version,
          })
        }
        onClose={closeDialog}
      />
    </Card>
  );
};
