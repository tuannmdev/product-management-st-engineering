import { TextField, type TextFieldProps } from "@mui/material";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

type FormTextFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
} & Omit<TextFieldProps, "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "error">;

export const FormTextField = <TFieldValues extends FieldValues>({
  control,
  name,
  helperText,
  fullWidth = true,
  ...props
}: FormTextFieldProps<TFieldValues>) => (
  <Controller
    control={control}
    name={name}
    render={({ field: { ref, value, ...field }, fieldState }) => (
      <TextField
        {...props}
        {...field}
        inputRef={ref}
        value={value ?? ""}
        fullWidth={fullWidth}
        error={!!fieldState.error}
        helperText={fieldState.error?.message ?? helperText}
      />
    )}
  />
);
