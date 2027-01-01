import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { FormDialog } from "@/components/ui/dialog";
import { FormNumberField, FormTextField } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import {
  getErrorMessage,
  getProblemCode,
  IDEMPOTENCY_IN_PROGRESS_MESSAGE,
  isIdempotencyInProgress,
  isNotifiedGlobally,
} from "@/lib/problem-details";
import type { ProductVariant } from "@/types/catalog";
import { formatNumber } from "@/utils/format";
import { createIdempotencyKey } from "@/utils/http-headers";

import { useAdjustStock } from "../api/adjust-stock";
import { MAX_STOCK } from "../utils/product-form";

type AdjustStockDialogProps = {
  open: boolean;
  productId: string;
  variant: ProductVariant;
  onClose: () => void;
};

type AdjustStockValues = {
  direction: "increase" | "decrease";
  quantity: number | null;
  reason: string;
};

export const AdjustStockDialog = ({
  open,
  productId,
  variant,
  onClose,
}: AdjustStockDialogProps) => {
  const addNotification = useNotifications((state) => state.addNotification);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z
        .object({
          direction: z.enum(["increase", "decrease"]),
          quantity: z
            .number({ error: "Quantity must be a number" })
            .nullable()
            .refine((value) => value !== null, { message: "Quantity is required" })
            .refine((value) => value === null || (Number.isInteger(value) && value > 0), {
              message: "Enter a whole number greater than 0",
            })
            .refine((value) => value === null || value <= MAX_STOCK, {
              message: `At most ${formatNumber(MAX_STOCK)} per adjustment`,
            }),
          reason: z.string().trim().max(200, "Reason must be at most 200 characters"),
        })
        .superRefine((values, context) => {
          if (values.direction === "decrease" && (values.quantity ?? 0) > variant.stockQuantity) {
            context.addIssue({
              code: "custom",
              path: ["quantity"],
              message: `Only ${formatNumber(variant.stockQuantity)} in stock`,
            });
          }
        }),
    [variant.stockQuantity],
  );

  const { control, handleSubmit } = useForm<AdjustStockValues>({
    resolver: zodResolver(schema),
    defaultValues: { direction: "increase", quantity: null, reason: "" },
  });
  const [direction, quantity] = useWatch({ control, name: ["direction", "quantity"] });
  const delta = (quantity ?? 0) * (direction === "decrease" ? -1 : 1);

  const adjustStock = useAdjustStock({
    mutationConfig: {
      onSuccess: (updated) => {
        addNotification({
          type: "success",
          title: "Stock updated",
          message: `${updated.sku}: ${formatNumber(updated.stockQuantity)} in stock`,
        });
        onClose();
      },
      onError: (error) => {
        if (isIdempotencyInProgress(error)) {
          setFormError(IDEMPOTENCY_IN_PROGRESS_MESSAGE);
          return;
        }
        const code = getProblemCode(error);
        if (code === "idempotency_key_reused") {
          setIdempotencyKey(createIdempotencyKey());
          setFormError("This adjustment changed after a previous attempt. Please submit again.");
          return;
        }
        if (code === "variant.insufficient_stock") {
          setFormError("Not enough stock for this decrease. The stock may have changed meanwhile.");
          return;
        }
        if (!isNotifiedGlobally(error)) {
          setFormError(getErrorMessage(error));
        }
      },
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    adjustStock.mutate({
      productId,
      variantId: variant.id,
      delta: (values.quantity ?? 0) * (values.direction === "decrease" ? -1 : 1),
      reason: values.reason.trim() || null,
      idempotencyKey,
    });
  });

  return (
    <FormDialog
      open={open}
      title={`Adjust stock – ${variant.sku}`}
      submitText="Apply adjustment"
      isSubmitting={adjustStock.isPending}
      error={formError}
      maxWidth="xs"
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <Typography variant="body2" color="text.secondary">
        Current stock: <strong>{formatNumber(variant.stockQuantity)}</strong>
      </Typography>
      <Controller
        control={control}
        name="direction"
        render={({ field }) => (
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            color="primary"
            value={field.value}
            onChange={(_, value: AdjustStockValues["direction"] | null) =>
              value && field.onChange(value)
            }
          >
            <ToggleButton value="increase">Add stock</ToggleButton>
            <ToggleButton value="decrease">Remove stock</ToggleButton>
          </ToggleButtonGroup>
        )}
      />
      <FormNumberField
        control={control}
        name="quantity"
        label="Quantity"
        required
        min={1}
        step={1}
        autoFocus
      />
      <FormTextField
        control={control}
        name="reason"
        label="Reason"
        placeholder="e.g. Restock, damaged item"
        slotProps={{ htmlInput: { maxLength: 200 } }}
      />
      <Stack direction="row" spacing={1}>
        <Typography variant="body2" color="text.secondary">
          New stock:
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {formatNumber(Math.max(0, variant.stockQuantity + delta))}
        </Typography>
      </Stack>
    </FormDialog>
  );
};
