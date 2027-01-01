import { TextField, type TextFieldProps } from "@mui/material";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

type FormNumberFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  min?: number;
  step?: number | "any";
} & Omit<
  TextFieldProps,
  "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "error" | "type"
>;

export const FormNumberField = <TFieldValues extends FieldValues>({
  control,
  name,
  helperText,
  fullWidth = true,
  min,
  step = "any",
  slotProps,
  ...props
}: FormNumberFieldProps<TFieldValues>) => (
  <Controller
    control={control}
    name={name}
    render={({ field: { ref, value, onChange, ...field }, fieldState }) => (
      <TextField
        {...props}
        {...field}
        type="number"
        inputRef={ref}
        value={value ?? ""}
        onChange={(event) => {
          const raw = event.target.value;
          onChange(raw === "" ? null : Number(raw));
        }}
        fullWidth={fullWidth}
        error={!!fieldState.error}
        helperText={fieldState.error?.message ?? helperText}
        slotProps={{ ...slotProps, htmlInput: { min, step, inputMode: "decimal" } }}
      />
    )}
  />
);
