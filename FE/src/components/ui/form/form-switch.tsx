import { FormControl, FormControlLabel, FormHelperText, Switch } from "@mui/material";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

type FormSwitchProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: Path<TFieldValues>;
  label: string;
  helperText?: string;
  disabled?: boolean;
};

export const FormSwitch = <TFieldValues extends FieldValues>({
  control,
  name,
  label,
  helperText,
  disabled,
}: FormSwitchProps<TFieldValues>) => (
  <Controller
    control={control}
    name={name}
    render={({ field: { ref: _ref, value, onChange, ...field }, fieldState }) => (
      <FormControl error={!!fieldState.error} disabled={disabled}>
        <FormControlLabel
          label={label}
          control={
            <Switch
              {...field}
              checked={value === true}
              onChange={(event) => onChange(event.target.checked)}
            />
          }
        />
        {(fieldState.error?.message ?? helperText) && (
          <FormHelperText>{fieldState.error?.message ?? helperText}</FormHelperText>
        )}
      </FormControl>
    )}
  />
);
