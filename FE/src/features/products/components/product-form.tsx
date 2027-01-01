import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Grid,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";

import { ConfirmationDialog, ConflictDialog, UnsavedChangesDialog } from "@/components/ui/dialog";
import {
  FormNumberField,
  FormSelect,
  FormTextField,
  type SelectOption,
} from "@/components/ui/form";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import {
  getErrorMessage,
  getProblemCode,
  IDEMPOTENCY_IN_PROGRESS_MESSAGE,
  isIdempotencyInProgress,
  resolveFormError,
} from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import { PRODUCT_STATUSES, type CategoryAttribute, type ProductDetails } from "@/types/catalog";
import { createIdempotencyKey } from "@/utils/http-headers";

import { useCreateProduct } from "../api/create-product";
import { useCategoryAttributes } from "../api/get-category-attributes";
import { useUpdateProduct } from "../api/update-product";
import { splitCategoryAttributes } from "../utils/build-attribute-schema";
import {
  buildAttributeDefaults,
  buildProductFormSchema,
  emptyProductFormValues,
  hasAttributeInput,
  PRODUCT_FORM_FIELDS,
  productToFormValues,
  toCreateProductRequest,
  toProductRequest,
  type ProductFormValues,
} from "../utils/product-form";

import { DynamicAttributeFields } from "./dynamic-attribute-fields";
import { VariantFields } from "./variant-fields";

type ProductFormProps = {
  mode: "create" | "edit";
  product?: ProductDetails;
  initialCategoryAttributes?: readonly CategoryAttribute[];
  categoryOptions: readonly SelectOption[];
  brandOptions: readonly SelectOption[];
  onSuccess: (product: ProductDetails) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onDiscard?: () => void;
};

const SERVER_MESSAGES: Record<string, string> = {
  "product.variants_incompatible":
    "The existing variants do not match the variant axes of the selected category.",
  "product.no_variants": "Add at least one variant before activating the product.",
  "variant.duplicate_options": "Two variants use the same combination of options.",
};

const STATUS_OPTIONS = PRODUCT_STATUSES.filter((status) => status !== "Archived").map((status) => ({
  value: status,
  label: status,
}));

export const ProductForm = ({
  mode,
  product,
  initialCategoryAttributes = [],
  categoryOptions,
  brandOptions,
  onSuccess,
  onCancel,
  onDirtyChange,
  onDiscard,
}: ProductFormProps) => {
  const queryClient = useQueryClient();
  const [baseVersion] = useState(() => product?.version);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(null);
  const schemaRef = useRef(buildProductFormSchema([], mode));

  const resolver = useMemo<Resolver<ProductFormValues>>(
    () => (values, context, options) => zodResolver(schemaRef.current)(values, context, options),
    [],
  );

  const form = useForm<ProductFormValues>({
    resolver,
    defaultValues: product
      ? productToFormValues(product, initialCategoryAttributes)
      : emptyProductFormValues,
  });
  const { control, handleSubmit, setError, setValue, getValues, formState } = form;

  const categoryId = useWatch({ control, name: "categoryId" });
  const attributesQuery = useCategoryAttributes(categoryId);
  const categoryAttributes = useMemo(() => attributesQuery.data ?? [], [attributesQuery.data]);
  const { descriptive, axes } = useMemo(
    () => splitCategoryAttributes(categoryAttributes),
    [categoryAttributes],
  );

  useEffect(() => {
    schemaRef.current = buildProductFormSchema(categoryAttributes, mode);
  }, [categoryAttributes, mode]);

  useEffect(() => {
    if (!attributesQuery.data) {
      return;
    }
    const current = getValues("attributes");
    const defaults = buildAttributeDefaults(attributesQuery.data, current);
    Object.entries(defaults).forEach(([code, value]) => {
      if (current[code] !== value) {
        setValue(`attributes.${code}`, value);
      }
    });
  }, [attributesQuery.data, getValues, setValue]);

  const hasUnsavedChanges = formState.isDirty && !saved;
  const { blocker, allowNavigation } = useUnsavedChanges(hasUnsavedChanges);

  useEffect(() => {
    onDirtyChange?.(hasUnsavedChanges);
  }, [hasUnsavedChanges, onDirtyChange]);

  const applyCategory = (nextId: string | null) => {
    setValue("categoryId", nextId, { shouldDirty: true, shouldValidate: true });
    setValue("attributes", {}, { shouldDirty: true });
    setValue(
      "variants",
      getValues("variants").map((variant) => ({ ...variant, options: {} })),
      { shouldDirty: true },
    );
  };

  const handleSuccess = (product: ProductDetails) => {
    setSaved(true);
    allowNavigation();
    onSuccess(product);
  };

  const handleError = (error: Error) => {
    const code = getProblemCode(error);
    if (isIdempotencyInProgress(error)) {
      setFormError(IDEMPOTENCY_IN_PROGRESS_MESSAGE);
      return;
    }
    if (code === "idempotency_key_reused") {
      setIdempotencyKey(createIdempotencyKey());
      setFormError(
        "A previous attempt with different data was already received. Check the product list to avoid duplicates, then submit again.",
      );
      return;
    }
    if (code === "product.variants_incompatible") {
      setError("categoryId", { type: "server", message: SERVER_MESSAGES[code] });
      return;
    }
    const result = resolveFormError(error, setError, PRODUCT_FORM_FIELDS);
    setConflict(result.conflict);
    setFormError(code && SERVER_MESSAGES[code] ? SERVER_MESSAGES[code] : result.message);
  };

  const createProduct = useCreateProduct({
    mutationConfig: { onSuccess: handleSuccess, onError: handleError },
  });
  const updateProduct = useUpdateProduct({
    mutationConfig: { onSuccess: handleSuccess, onError: handleError },
  });
  const isSubmitting = createProduct.isPending || updateProduct.isPending;

  const onSubmit = handleSubmit(
    (values) => {
      setFormError(null);
      if (mode === "create") {
        createProduct.mutate({
          data: toCreateProductRequest(values, categoryAttributes),
          idempotencyKey,
        });
      } else if (product && baseVersion !== undefined) {
        updateProduct.mutate({
          id: product.id,
          version: baseVersion,
          data: toProductRequest(values, categoryAttributes),
        });
      }
    },
    () => setFormError("Please fix the highlighted fields."),
  );

  const attributesLoading = !!categoryId && attributesQuery.isPending;

  return (
    <Stack component="form" spacing={3} onSubmit={onSubmit} noValidate>
      {formError && (
        <Alert severity="error" onClose={() => setFormError(null)}>
          {formError}
        </Alert>
      )}

      <Card>
        <CardHeader title="General information" slotProps={{ title: { variant: "h6" } }} />
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 8 }}>
              <FormTextField
                control={control}
                name="name"
                label="Name"
                required
                autoFocus={mode === "create"}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <FormTextField
                control={control}
                name="slug"
                label="Slug"
                helperText="Leave empty to generate it from the name"
              />
            </Grid>
            <Grid size={12}>
              <FormTextField
                control={control}
                name="description"
                label="Description"
                multiline
                minRows={3}
                maxRows={10}
                slotProps={{ htmlInput: { maxLength: 4000 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Controller
                control={control}
                name="categoryId"
                render={({ field, fieldState }) => (
                  <TextField
                    select
                    fullWidth
                    required
                    label="Category"
                    inputRef={field.ref}
                    value={field.value ?? ""}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      const nextId = event.target.value || null;
                      if (nextId === field.value) {
                        return;
                      }
                      if (field.value && hasAttributeInput(getValues())) {
                        setPendingCategoryId(nextId);
                      } else {
                        applyCategory(nextId);
                      }
                    }}
                    error={!!fieldState.error}
                    helperText={
                      fieldState.error?.message ??
                      (mode === "edit"
                        ? "Existing variants must match the new category"
                        : undefined)
                    }
                  >
                    {categoryOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormSelect
                control={control}
                name="brandId"
                label="Brand"
                options={brandOptions}
                emptyLabel="No brand"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <FormNumberField
                control={control}
                name="basePrice"
                label="Base price"
                required
                min={0}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <FormTextField
                control={control}
                name="currency"
                label="Currency"
                required
                slotProps={{ htmlInput: { maxLength: 3, style: { textTransform: "uppercase" } } }}
              />
            </Grid>
            {mode === "create" && (
              <Grid size={{ xs: 12, md: 4 }}>
                <FormSelect
                  control={control}
                  name="status"
                  label="Initial status"
                  options={STATUS_OPTIONS}
                />
              </Grid>
            )}
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Attributes"
          subheader="Fields depend on the selected category"
          slotProps={{ title: { variant: "h6" } }}
        />
        <CardContent>
          {!categoryId && (
            <Typography color="text.secondary">Select a category to see its attributes.</Typography>
          )}
          {attributesLoading && (
            <Grid container spacing={2}>
              {Array.from({ length: 4 }, (_, index) => (
                <Grid key={index} size={{ xs: 12, sm: 6 }}>
                  <Skeleton height={40} />
                </Grid>
              ))}
            </Grid>
          )}
          {attributesQuery.isError && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => attributesQuery.refetch()}>
                  Retry
                </Button>
              }
            >
              Unable to load attributes: {getErrorMessage(attributesQuery.error)}
            </Alert>
          )}
          {attributesQuery.isSuccess && descriptive.length === 0 && (
            <Typography color="text.secondary">
              This category has no descriptive attributes.
            </Typography>
          )}
          {attributesQuery.isSuccess && descriptive.length > 0 && (
            <DynamicAttributeFields
              control={control}
              attributes={descriptive}
              disabled={isSubmitting}
            />
          )}
        </CardContent>
      </Card>

      {mode === "create" && (
        <Card>
          <CardHeader title="Variants" slotProps={{ title: { variant: "h6" } }} />
          <CardContent>
            {categoryId && attributesQuery.isSuccess ? (
              <VariantFields
                control={control}
                getValues={getValues}
                axes={axes}
                disabled={isSubmitting}
              />
            ) : (
              <Typography color="text.secondary">Select a category to define variants.</Typography>
            )}
          </CardContent>
        </Card>
      )}

      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        <Button onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting || attributesLoading}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {mode === "create" ? "Create product" : "Save changes"}
        </Button>
      </Stack>

      <ConfirmationDialog
        open={pendingCategoryId !== null}
        title="Change category?"
        body="Attribute values and variant options entered for the current category will be cleared."
        confirmText="Change category"
        onConfirm={() => {
          applyCategory(pendingCategoryId);
          setPendingCategoryId(null);
        }}
        onClose={() => setPendingCategoryId(null)}
      />
      <ConflictDialog
        open={conflict}
        onClose={() => setConflict(false)}
        onReload={() => {
          if (product) {
            allowNavigation();
            void queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(product.id) });
            onDiscard?.();
          }
          setConflict(false);
        }}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </Stack>
  );
};
