import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConflictDialog, FormDialog } from "@/components/ui/dialog";
import { FormTextField } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { resolveFormError } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import type { Brand } from "@/types/catalog";

import { useCreateBrand } from "../api/create-brand";
import { saveBrandInputSchema, type SaveBrandInput } from "../api/save-brand-input";
import { useUpdateBrand } from "../api/update-brand";

type BrandFormDialogProps = {
  open: boolean;
  brand?: Brand | null;
  onClose: () => void;
};

const FIELDS = ["name", "slug"] as const;

export const BrandFormDialog = ({ open, brand, onClose }: BrandFormDialogProps) => {
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isEdit = !!brand;

  const { control, handleSubmit, setError } = useForm<SaveBrandInput>({
    resolver: zodResolver(saveBrandInputSchema),
    defaultValues: { name: brand?.name ?? "", slug: brand?.slug ?? "" },
  });

  const handleError = (error: Error) => {
    const result = resolveFormError(error, setError, FIELDS);
    setConflict(result.conflict);
    setFormError(result.message);
  };

  const onSaved = (saved: Brand) => {
    addNotification({
      type: "success",
      title: isEdit ? "Brand updated" : "Brand created",
      message: saved.name,
    });
    onClose();
  };

  const createBrand = useCreateBrand({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });
  const updateBrand = useUpdateBrand({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });
  const isSubmitting = createBrand.isPending || updateBrand.isPending;

  const onSubmit = handleSubmit((data) => {
    setFormError(null);
    if (brand) {
      updateBrand.mutate({ id: brand.id, version: brand.version, data });
    } else {
      createBrand.mutate({ data });
    }
  });

  return (
    <>
      <FormDialog
        open={open}
        title={isEdit ? "Edit brand" : "New brand"}
        submitText={isEdit ? "Save changes" : "Create brand"}
        isSubmitting={isSubmitting}
        error={formError}
        maxWidth="xs"
        onSubmit={onSubmit}
        onClose={onClose}
      >
        <FormTextField control={control} name="name" label="Name" required autoFocus />
        <FormTextField
          control={control}
          name="slug"
          label="Slug"
          helperText="Leave empty to generate it from the name"
        />
      </FormDialog>
      <ConflictDialog
        open={conflict}
        onClose={() => setConflict(false)}
        onReload={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.brands.all });
          setConflict(false);
          onClose();
        }}
      />
    </>
  );
};
