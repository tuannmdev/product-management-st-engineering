import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { IconButton, Tooltip } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import { getErrorMessage, getProblemCode, isConcurrencyConflict } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import type { Brand } from "@/types/catalog";

import { useDeleteBrand } from "../api/delete-brand";

export const DeleteBrand = ({ brand }: { brand: Brand }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);

  const deleteBrand = useDeleteBrand({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false);
        addNotification({ type: "success", title: "Brand deleted", message: brand.name });
      },
      onError: (error) => {
        setOpen(false);
        if (isConcurrencyConflict(error)) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.brands.all });
          addNotification({
            type: "warning",
            title: "Brand was changed",
            message: "The list has been reloaded. Please review and try again.",
          });
          return;
        }
        addNotification({
          type: "error",
          title: "Unable to delete brand",
          message:
            getProblemCode(error) === "brand.in_use"
              ? "This brand is still assigned to products."
              : getErrorMessage(error),
        });
      },
    },
  });

  return (
    <>
      <Tooltip title="Delete">
        <IconButton size="small" onClick={() => setOpen(true)} aria-label={`Delete ${brand.name}`}>
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <ConfirmationDialog
        open={open}
        title="Delete brand?"
        body={`"${brand.name}" will be removed. Brands used by products cannot be deleted.`}
        confirmText="Delete"
        tone="error"
        isLoading={deleteBrand.isPending}
        onConfirm={() => deleteBrand.mutate({ id: brand.id, version: brand.version })}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
