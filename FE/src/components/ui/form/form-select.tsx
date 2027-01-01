import { MenuItem, TextField, type TextFieldProps } from "@mui/material";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

export type SelectOption = {
  value: string;
  label: string;
};

type FormSelectProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  options: readonly SelectOption[];
  emptyLabel?: string;
} & Omit<
  TextFieldProps,
  "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "error" | "select" | "children"
>;

export const FormSelect = <TFieldValues extends FieldValues>({
  control,
  name,
  options,
  emptyLabel,
  helperText,
  fullWidth = true,
  ...props
}: FormSelectProps<TFieldValues>) => (
  <Controller
    control={control}
    name={name}
    render={({ field: { ref, value, onChange, ...field }, fieldState }) => (
      <TextField
        {...props}
        {...field}
        select
        inputRef={ref}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value === "" ? null : event.target.value)}
        fullWidth={fullWidth}
        error={!!fieldState.error}
        helperText={fieldState.error?.message ?? helperText}
      >
        {emptyLabel !== undefined && (
          <MenuItem value="">
            <em>{emptyLabel}</em>
          </MenuItem>
        )}
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    )}
  />
);
