import { zodResolver } from "@hookform/resolvers/zod";
import { Grid } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { ConflictDialog, FormDialog } from "@/components/ui/dialog";
import { FormNumberField, FormSelect, FormTextField } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { resolveFormError, toApiError } from "@/lib/problem-details";
import type { CategoryAttribute, ProductVariant } from "@/types/catalog";

import { useCreateVariant } from "../api/create-variant";
import { refreshProduct } from "../api/invalidate-product";
import { useUpdateVariant } from "../api/update-variant";
import {
  buildVariantSchema,
  optionsSignature,
  toVariantRequest,
  type VariantFormValues,
} from "../utils/product-form";

type VariantDialogProps = {
  open: boolean;
  productId: string;
  basePrice: number;
  axes: readonly CategoryAttribute[];
  variant?: ProductVariant | null;
  siblings: readonly ProductVariant[];
  onClose: () => void;
};

const FIELDS = ["sku", "price", "stockQuantity", "options"] as const;

export const VariantDialog = ({
  open,
  productId,
  basePrice,
  axes,
  variant,
  siblings,
  onClose,
}: VariantDialogProps) => {
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isEdit = !!variant;

  const schema = useMemo(() => {
    const others = siblings.filter((item) => item.id !== variant?.id);
    const takenSkus = new Set(others.map((item) => item.sku.toUpperCase()));
    const takenSignatures = new Set(others.map((item) => optionsSignature(item.options, axes)));
    return buildVariantSchema(axes).superRefine((values, context) => {
      if (takenSkus.has(values.sku.trim().toUpperCase())) {
        context.addIssue({
          code: "custom",
          path: ["sku"],
          message: "Another variant uses this SKU",
        });
      }
      if (
        axes.length > 0 &&
        axes.every((axis) => values.options[axis.code]) &&
        takenSignatures.has(optionsSignature(values.options, axes))
      ) {
        context.addIssue({
          code: "custom",
          path: ["options", axes[0].code],
          message: "Another variant already uses this combination",
        });
      }
    });
  }, [axes, siblings, variant?.id]);

  const { control, handleSubmit, setError } = useForm<VariantFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: variant?.sku ?? "",
      price: variant?.price ?? basePrice,
      stockQuantity: variant?.stockQuantity ?? 0,
      options: Object.fromEntries(
        axes.map((axis) => [axis.code, variant?.options[axis.code] ?? null]),
      ),
    },
  });

  const handleError = (error: Error) => {
    const apiError = toApiError(error);
    if (
      axes.length > 0 &&
      (apiError.fieldErrors.options || apiError.problem.code === "variant.duplicate_options")
    ) {
      setError(`options.${axes[0].code}`, {
        type: "server",
        message:
          apiError.fieldErrors.options?.join(" ") ??
          "Another variant already uses this combination",
      });
      return;
    }
    const result = resolveFormError(error, setError, FIELDS);
    setConflict(result.conflict);
    setFormError(result.message);
  };

  const onSaved = () => {
    addNotification({ type: "success", title: isEdit ? "Variant updated" : "Variant added" });
    onClose();
  };

  const createVariant = useCreateVariant({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });
  const updateVariant = useUpdateVariant({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const request = toVariantRequest(values, axes);
    if (variant) {
      updateVariant.mutate({
        productId,
        variantId: variant.id,
        version: variant.version,
        data: { sku: request.sku, price: request.price, options: request.options },
      });
    } else {
      createVariant.mutate({ productId, data: request });
    }
  });

  return (
    <>
      <FormDialog
        open={open}
        title={isEdit ? `Edit variant ${variant.sku}` : "Add variant"}
        submitText={isEdit ? "Save changes" : "Add variant"}
        isSubmitting={createVariant.isPending || updateVariant.isPending}
        error={formError}
        onSubmit={onSubmit}
        onClose={onClose}
      >
        <Grid container spacing={2}>
          {axes.map((axis) => (
            <Grid key={axis.code} size={{ xs: 12, sm: 6 }}>
              <FormSelect
                control={control}
                name={`options.${axis.code}`}
                label={axis.name}
                required
                options={axis.allowedValues.map((value) => ({ value, label: value }))}
              />
            </Grid>
          ))}
          <Grid size={12}>
            <FormTextField
              control={control}
              name="sku"
              label="SKU"
              required
              helperText="Saved in upper case"
              slotProps={{ htmlInput: { maxLength: 64 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormNumberField control={control} name="price" label="Price" required min={0} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormNumberField
              control={control}
              name="stockQuantity"
              label="Initial stock"
              min={0}
              step={1}
              disabled={isEdit}
              helperText={isEdit ? "Use stock adjustment to change stock" : undefined}
            />
          </Grid>
        </Grid>
      </FormDialog>
      <ConflictDialog
        open={conflict}
        onClose={() => setConflict(false)}
        onReload={() => {
          refreshProduct(queryClient, productId);
          setConflict(false);
          onClose();
        }}
      />
    </>
  );
};
