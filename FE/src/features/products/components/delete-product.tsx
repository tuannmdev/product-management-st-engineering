import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import { Button, IconButton, Tooltip } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import {
  getErrorMessage,
  isConcurrencyConflict,
  isNotifiedGlobally,
  toApiError,
} from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";

import { useDeleteProduct } from "../api/delete-product";
import { getProductQueryOptions } from "../api/get-product";

type DeleteProductProps = {
  productId: string;
  productName: string;
  version?: number;
  variant?: "icon" | "button";
  onDeleted?: () => void;
};

export const DeleteProduct = ({
  productId,
  productName,
  version,
  variant = "icon",
  onDeleted,
}: DeleteProductProps) => {
  const [open, setOpen] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);

  const handleError = (error: unknown) => {
    setOpen(false);
    const apiError = toApiError(error);
    if (apiError.status === 404) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.lists() });
      addNotification({
        type: "info",
        title: "Product no longer exists",
        message: `${productName} was already removed.`,
      });
      onDeleted?.();
      return;
    }
    if (isConcurrencyConflict(error)) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productId) });
      addNotification({
        type: "warning",
        title: "Product was changed",
        message: "Someone else updated this product. Review the latest data and try again.",
      });
      return;
    }
    if (!isNotifiedGlobally(apiError)) {
      addNotification({
        type: "error",
        title: "Unable to delete product",
        message: getErrorMessage(error),
      });
    }
  };

  const deleteProduct = useDeleteProduct({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false);
        addNotification({ type: "success", title: "Product deleted", message: productName });
        onDeleted?.();
      },
      onError: handleError,
    },
  });

  const handleConfirm = async () => {
    let currentVersion = version;
    if (currentVersion === undefined) {
      setIsPreparing(true);
      try {
        const product = await queryClient.fetchQuery({
          ...getProductQueryOptions(productId),
          staleTime: 0,
        });
        currentVersion = product.version;
      } catch (error) {
        handleError(error);
        return;
      } finally {
        setIsPreparing(false);
      }
    }
    deleteProduct.mutate({ id: productId, version: currentVersion });
  };

  return (
    <>
      {variant === "icon" ? (
        <Tooltip title="Delete">
          <IconButton
            size="small"
            onClick={() => setOpen(true)}
            aria-label={`Delete ${productName}`}
          >
            <DeleteOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : (
        <Button color="error" startIcon={<DeleteOutlinedIcon />} onClick={() => setOpen(true)}>
          Delete
        </Button>
      )}
      <ConfirmationDialog
        open={open}
        title="Delete product?"
        body={`"${productName}" and all of its variants will be removed from the catalog.`}
        confirmText="Delete"
        tone="error"
        isLoading={isPreparing || deleteProduct.isPending}
        onConfirm={() => void handleConfirm()}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
