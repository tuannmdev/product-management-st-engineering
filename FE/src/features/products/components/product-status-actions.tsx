import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import { Button, CircularProgress, Menu, MenuItem, Tooltip } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import {
  getErrorMessage,
  getProblemCode,
  isConcurrencyConflict,
  isNotifiedGlobally,
} from "@/lib/problem-details";
import type { ProductDetails, ProductStatus } from "@/types/catalog";

import { refreshProduct } from "../api/invalidate-product";
import { useUpdateProductStatus } from "../api/update-product-status";
import {
  getNextStatuses,
  STATUS_ACTION_LABELS,
  STATUS_ERROR_MESSAGES,
} from "../utils/product-status";

type ProductStatusActionsProps = {
  product: ProductDetails;
  disabledReason?: string | null;
};

export const ProductStatusActions = ({ product, disabledReason }: ProductStatusActionsProps) => {
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<ProductStatus | null>(null);

  const updateStatus = useUpdateProductStatus({
    mutationConfig: {
      onSuccess: (updated) => {
        setConfirmStatus(null);
        addNotification({
          type: "success",
          title: `Product is now ${updated.status.toLowerCase()}`,
        });
      },
      onError: (error) => {
        setConfirmStatus(null);
        if (isConcurrencyConflict(error)) {
          refreshProduct(queryClient, product.id);
          addNotification({
            type: "warning",
            title: "Product was changed",
            message: "The latest version has been loaded. Please try again.",
          });
          return;
        }
        if (isNotifiedGlobally(error)) {
          return;
        }
        const code = getProblemCode(error);
        addNotification({
          type: "error",
          title: "Unable to change status",
          message: (code && STATUS_ERROR_MESSAGES[code]) ?? getErrorMessage(error),
        });
      },
    },
  });

  const change = (status: ProductStatus) =>
    updateStatus.mutate({ id: product.id, version: product.version, status });

  const select = (status: ProductStatus) => {
    setAnchor(null);
    if (status === "Archived") {
      setConfirmStatus(status);
    } else {
      change(status);
    }
  };

  return (
    <>
      <Tooltip title={disabledReason ?? ""}>
        <span>
          <Button
            variant="outlined"
            endIcon={
              updateStatus.isPending ? <CircularProgress size={16} /> : <ArrowDropDownIcon />
            }
            disabled={updateStatus.isPending || !!disabledReason}
            onClick={(event) => setAnchor(event.currentTarget)}
            aria-haspopup="menu"
          >
            Change status
          </Button>
        </span>
      </Tooltip>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {getNextStatuses(product.status).map((status) => (
          <MenuItem
            key={status}
            onClick={() => select(status)}
            disabled={status === "Active" && product.variants.length === 0}
          >
            {STATUS_ACTION_LABELS[status]}
            {status === "Active" && product.variants.length === 0 ? " (needs a variant)" : ""}
          </MenuItem>
        ))}
      </Menu>
      <ConfirmationDialog
        open={confirmStatus !== null}
        title="Archive product?"
        body="Archived products are hidden from the storefront. You can move them back to draft later."
        confirmText="Archive"
        tone="error"
        isLoading={updateStatus.isPending}
        onConfirm={() => confirmStatus && change(confirmStatus)}
        onClose={() => setConfirmStatus(null)}
      />
    </>
  );
};
