import { Grid } from "@mui/material";
import type { Control } from "react-hook-form";

import { FormNumberField, FormSelect, FormSwitch, FormTextField } from "@/components/ui/form";
import type { CategoryAttribute } from "@/types/catalog";

import { TEXT_ATTRIBUTE_MAX_LENGTH } from "../utils/build-attribute-schema";
import type { ProductFormValues } from "../utils/product-form";

type DynamicAttributeFieldsProps = {
  control: Control<ProductFormValues>;
  attributes: readonly CategoryAttribute[];
  disabled?: boolean;
};

export const DynamicAttributeFields = ({
  control,
  attributes,
  disabled = false,
}: DynamicAttributeFieldsProps) => (
  <Grid container spacing={2}>
    {attributes.map((attribute) => {
      const name = `attributes.${attribute.code}` as const;
      const label = attribute.name;

      switch (attribute.dataType) {
        case "Boolean":
          return (
            <Grid key={attribute.code} size={{ xs: 12, sm: 6 }}>
              <FormSwitch control={control} name={name} label={label} disabled={disabled} />
            </Grid>
          );
        case "Number":
          return (
            <Grid key={attribute.code} size={{ xs: 12, sm: 6 }}>
              <FormNumberField
                control={control}
                name={name}
                label={label}
                required={attribute.isRequired}
                disabled={disabled}
              />
            </Grid>
          );
        case "Enum":
          return (
            <Grid key={attribute.code} size={{ xs: 12, sm: 6 }}>
              <FormSelect
                control={control}
                name={name}
                label={label}
                required={attribute.isRequired}
                disabled={disabled}
                emptyLabel="Not set"
                options={attribute.allowedValues.map((value) => ({ value, label: value }))}
              />
            </Grid>
          );
        case "Text":
        default:
          return (
            <Grid key={attribute.code} size={12}>
              <FormTextField
                control={control}
                name={name}
                label={label}
                required={attribute.isRequired}
                disabled={disabled}
                multiline
                maxRows={4}
                slotProps={{ htmlInput: { maxLength: TEXT_ATTRIBUTE_MAX_LENGTH } }}
              />
            </Grid>
          );
      }
    })}
  </Grid>
);
