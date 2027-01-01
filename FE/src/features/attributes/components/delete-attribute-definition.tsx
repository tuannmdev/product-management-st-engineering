import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { IconButton, Tooltip } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import { getErrorMessage, getProblemCode, isConcurrencyConflict } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import type { AttributeDefinition } from "@/types/catalog";

import { useDeleteAttributeDefinition } from "../api/delete-attribute-definition";

export const DeleteAttributeDefinition = ({ definition }: { definition: AttributeDefinition }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);

  const deleteDefinition = useDeleteAttributeDefinition({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false);
        addNotification({ type: "success", title: "Attribute deleted", message: definition.name });
      },
      onError: (error) => {
        setOpen(false);
        if (isConcurrencyConflict(error)) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.attributeDefinitions.all });
          addNotification({
            type: "warning",
            title: "Attribute was changed",
            message: "The list has been reloaded. Please review and try again.",
          });
          return;
        }
        addNotification({
          type: "error",
          title: "Unable to delete attribute",
          message:
            getProblemCode(error) === "attribute.in_use"
              ? "This attribute is assigned to one or more categories."
              : getErrorMessage(error),
        });
      },
    },
  });

  return (
    <>
      <Tooltip title="Delete">
        <IconButton
          size="small"
          onClick={() => setOpen(true)}
          aria-label={`Delete ${definition.name}`}
        >
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <ConfirmationDialog
        open={open}
        title="Delete attribute?"
        body={`"${definition.name}" will be removed. Attributes assigned to categories cannot be deleted.`}
        confirmText="Delete"
        tone="error"
        isLoading={deleteDefinition.isPending}
        onConfirm={() =>
          deleteDefinition.mutate({ id: definition.id, version: definition.version })
        }
        onClose={() => setOpen(false)}
      />
    </>
  );
};
