import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { IconButton, Tooltip } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import { getErrorMessage, getProblemCode, isConcurrencyConflict } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import type { CategoryTreeNode } from "@/types/catalog";

import { useDeleteCategory } from "../api/delete-category";

const DELETE_ERRORS: Record<string, string> = {
  "category.has_children": "Move or delete its sub-categories first.",
  "category.in_use": "This category still has products.",
};

export const DeleteCategory = ({ category }: { category: CategoryTreeNode }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);

  const deleteCategory = useDeleteCategory({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false);
        addNotification({ type: "success", title: "Category deleted", message: category.name });
      },
      onError: (error) => {
        setOpen(false);
        if (isConcurrencyConflict(error)) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
          addNotification({
            type: "warning",
            title: "Category was changed",
            message: "The tree has been reloaded. Please review and try again.",
          });
          return;
        }
        const code = getProblemCode(error);
        addNotification({
          type: "error",
          title: "Unable to delete category",
          message: (code && DELETE_ERRORS[code]) ?? getErrorMessage(error),
        });
      },
    },
  });

  return (
    <>
      <Tooltip title="Delete">
        <span>
          <IconButton
            size="small"
            onClick={() => setOpen(true)}
            disabled={category.children.length > 0}
            aria-label={`Delete ${category.name}`}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <ConfirmationDialog
        open={open}
        title="Delete category?"
        body={`"${category.name}" will be removed. Categories that still have products cannot be deleted.`}
        confirmText="Delete"
        tone="error"
        isLoading={deleteCategory.isPending}
        onConfirm={() => deleteCategory.mutate({ id: category.id, version: category.version })}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
