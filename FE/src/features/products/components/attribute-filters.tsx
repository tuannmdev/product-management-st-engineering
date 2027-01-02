import { Grid, MenuItem, TextField } from "@mui/material";
import { useState } from "react";

import type { CategoryAttribute } from "@/types/catalog";

import { useCategoryAttributes } from "../api/get-category-attributes";
import { MAX_ATTRIBUTE_FILTERS } from "../hooks/use-product-filters";

type AttributeFiltersProps = {
  categoryId: string;
  values: Record<string, string> | undefined;
  onChange: (attributes: Record<string, string> | undefined) => void;
};

type AttributeFieldProps = {
  attribute: CategoryAttribute;
  value: string;
  disabled: boolean;
  onCommit: (value: string) => void;
};

const isValidNumber = (value: string) => value.trim() === "" || Number.isFinite(Number(value));

const AttributeInputFilter = ({ attribute, value, disabled, onCommit }: AttributeFieldProps) => {
  const [draft, setDraft] = useState(value);
  const isNumber = attribute.dataType === "Number";
  const invalid = isNumber && !isValidNumber(draft);

  const commit = () => {
    if (!invalid && draft.trim() !== value) {
      onCommit(draft.trim());
    }
  };

  return (
    <TextField
      fullWidth
      label={attribute.name}
      type={isNumber ? "number" : "text"}
      value={draft}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === "Enter" && commit()}
      error={invalid}
      helperText={invalid ? "Enter a number" : undefined}
      slotProps={{ htmlInput: { maxLength: 200 } }}
    />
  );
};

const AttributeSelectFilter = ({ attribute, value, disabled, onCommit }: AttributeFieldProps) => {
  const options =
    attribute.dataType === "Boolean"
      ? [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]
      : attribute.allowedValues.map((option) => ({ value: option, label: option }));

  return (
    <TextField
      select
      fullWidth
      label={attribute.name}
      value={options.some((option) => option.value === value) ? value : ""}
      disabled={disabled}
      onChange={(event) => onCommit(event.target.value)}
    >
      <MenuItem value="">
        <em>Any</em>
      </MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
};

export const AttributeFilters = ({ categoryId, values, onChange }: AttributeFiltersProps) => {
  const { data: attributes = [] } = useCategoryAttributes(categoryId);

  if (attributes.length === 0) {
    return null;
  }

  const current = values ?? {};
  const limitReached = Object.keys(current).length >= MAX_ATTRIBUTE_FILTERS;

  const handleCommit = (code: string, value: string) => {
    const rest = Object.fromEntries(Object.entries(current).filter(([key]) => key !== code));
    const next = value ? { ...rest, [code]: value } : rest;
    onChange(Object.keys(next).length > 0 ? next : undefined);
  };

  return (
    <Grid container spacing={2} size={12}>
      {attributes.map((attribute) => {
        const value = current[attribute.code] ?? "";
        const fieldProps: AttributeFieldProps = {
          attribute,
          value,
          disabled: limitReached && !value,
          onCommit: (next) => handleCommit(attribute.code, next),
        };
        return (
          <Grid key={attribute.attributeDefinitionId} size={{ xs: 12, sm: 6, md: 3, lg: 2 }}>
            {attribute.dataType === "Enum" || attribute.dataType === "Boolean" ? (
              <AttributeSelectFilter {...fieldProps} />
            ) : (
              <AttributeInputFilter key={`${attribute.code}:${value}`} {...fieldProps} />
            )}
          </Grid>
        );
      })}
    </Grid>
  );
};
