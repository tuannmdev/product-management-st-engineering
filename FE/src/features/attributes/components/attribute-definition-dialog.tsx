import { zodResolver } from "@hookform/resolvers/zod";
import { Autocomplete, Chip, TextField } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { ConflictDialog, FormDialog } from "@/components/ui/dialog";
import { FormSelect, FormSwitch, FormTextField } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { resolveFormError } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import { ATTRIBUTE_DATA_TYPES, type AttributeDefinition } from "@/types/catalog";

import {
  attributeDefinitionInputSchema,
  type AttributeDefinitionInput,
} from "../api/attribute-definition-input";
import { useCreateAttributeDefinition } from "../api/create-attribute-definition";
import { useUpdateAttributeDefinition } from "../api/update-attribute-definition";

type AttributeDefinitionDialogProps = {
  open: boolean;
  definition?: AttributeDefinition | null;
  onClose: () => void;
};

const FIELDS = ["code", "name", "dataType", "allowedValues", "isVariantAxis"] as const;

const DATA_TYPE_OPTIONS = ATTRIBUTE_DATA_TYPES.map((type) => ({ value: type, label: type }));

export const AttributeDefinitionDialog = ({
  open,
  definition,
  onClose,
}: AttributeDefinitionDialogProps) => {
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isEdit = !!definition;

  const { control, handleSubmit, setError } = useForm<AttributeDefinitionInput>({
    resolver: zodResolver(attributeDefinitionInputSchema),
    defaultValues: {
      code: definition?.code ?? "",
      name: definition?.name ?? "",
      dataType: definition?.dataType ?? "Text",
      allowedValues: definition?.allowedValues ?? [],
      isVariantAxis: definition?.isVariantAxis ?? false,
    },
  });
  const dataType = useWatch({ control, name: "dataType" });

  const handleError = (error: Error) => {
    const result = resolveFormError(error, setError, FIELDS);
    setConflict(result.conflict);
    setFormError(result.message);
  };

  const onSaved = (saved: AttributeDefinition) => {
    addNotification({
      type: "success",
      title: isEdit ? "Attribute updated" : "Attribute created",
      message: saved.name,
    });
    onClose();
  };

  const createDefinition = useCreateAttributeDefinition({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });
  const updateDefinition = useUpdateAttributeDefinition({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });

  const onSubmit = handleSubmit((data) => {
    setFormError(null);
    if (definition) {
      updateDefinition.mutate({ id: definition.id, version: definition.version, data });
    } else {
      createDefinition.mutate({ data });
    }
  });

  return (
    <>
      <FormDialog
        open={open}
        title={isEdit ? "Edit attribute" : "New attribute"}
        submitText={isEdit ? "Save changes" : "Create attribute"}
        isSubmitting={createDefinition.isPending || updateDefinition.isPending}
        error={formError}
        onSubmit={onSubmit}
        onClose={onClose}
      >
        <FormTextField
          control={control}
          name="code"
          label="Code"
          required
          disabled={isEdit}
          autoFocus={!isEdit}
          helperText={isEdit ? "The code cannot be changed" : "Used as the key, e.g. material"}
        />
        <FormTextField
          control={control}
          name="name"
          label="Display name"
          required
          autoFocus={isEdit}
        />
        <FormSelect
          control={control}
          name="dataType"
          label="Data type"
          options={DATA_TYPE_OPTIONS}
          disabled={isEdit}
          helperText={isEdit ? "The data type cannot be changed" : undefined}
        />
        {dataType === "Enum" && (
          <Controller
            control={control}
            name="allowedValues"
            render={({ field, fieldState }) => (
              <Autocomplete
                multiple
                freeSolo
                options={[]}
                value={field.value}
                onChange={(_, value) =>
                  field.onChange(value.map((item) => item.trim()).filter((item) => item.length > 0))
                }
                onBlur={field.onBlur}
                renderValue={(value, getItemProps) =>
                  value.map((option, index) => {
                    const { key, ...itemProps } = getItemProps({ index });
                    return <Chip key={key} label={option} size="small" {...itemProps} />;
                  })
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    inputRef={field.ref}
                    label="Allowed values"
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message ?? "Type a value and press Enter"}
                  />
                )}
              />
            )}
          />
        )}
        <FormSwitch
          control={control}
          name="isVariantAxis"
          label="Variant axis"
          disabled={dataType !== "Enum"}
          helperText="Variant axes (e.g. size, colour) define product variants"
        />
      </FormDialog>
      <ConflictDialog
        open={conflict}
        onClose={() => setConflict(false)}
        onReload={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.attributeDefinitions.all });
          setConflict(false);
          onClose();
        }}
      />
    </>
  );
};
