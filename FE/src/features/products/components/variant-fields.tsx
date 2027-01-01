import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import CloseIcon from "@mui/icons-material/Close";
import {
  Alert,
  Box,
  Button,
  FormHelperText,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { useFieldArray, useFormState, type Control, type UseFormGetValues } from "react-hook-form";

import { FormNumberField, FormSelect, FormTextField } from "@/components/ui/form";
import type { CategoryAttribute } from "@/types/catalog";

import { createEmptyVariant, MAX_VARIANTS, type ProductFormValues } from "../utils/product-form";
import { generateMissingVariants } from "../utils/variant-combinations";

type VariantFieldsProps = {
  control: Control<ProductFormValues>;
  getValues: UseFormGetValues<ProductFormValues>;
  axes: readonly CategoryAttribute[];
  disabled?: boolean;
};

export const VariantFields = ({
  control,
  getValues,
  axes,
  disabled = false,
}: VariantFieldsProps) => {
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });
  const { errors } = useFormState({ control, name: "variants" });
  const rootError = errors.variants?.root?.message ?? errors.variants?.message;
  const canAdd = fields.length < MAX_VARIANTS && (axes.length > 0 || fields.length === 0);

  const handleGenerate = () => {
    const values = getValues();
    append(generateMissingVariants(axes, values.variants, values.name, values.basePrice));
  };

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ justifyContent: "space-between" }}
      >
        <Typography variant="body2" color="text.secondary">
          {axes.length > 0
            ? `Each variant needs a unique combination of ${axes.map((axis) => axis.name.toLowerCase()).join(" and ")}.`
            : "This category has no variant axes; add a single variant with its SKU, price and stock."}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {axes.length > 0 && (
            <Button
              size="small"
              startIcon={<AutoAwesomeOutlinedIcon />}
              onClick={handleGenerate}
              disabled={disabled || fields.length >= MAX_VARIANTS}
            >
              Generate combinations
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => append(createEmptyVariant(axes, getValues("basePrice")))}
            disabled={disabled || !canAdd}
          >
            Add variant
          </Button>
        </Stack>
      </Stack>

      {rootError && <FormHelperText error>{rootError}</FormHelperText>}

      {fields.length === 0 ? (
        <Alert severity="info">
          No variants yet. A product can be saved as a draft without variants, but it needs at least
          one variant to be activated.
        </Alert>
      ) : (
        <TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
          <Table size="small" sx={{ "& td": { verticalAlign: "top", py: 1.5 } }}>
            <TableHead>
              <TableRow>
                {axes.map((axis) => (
                  <TableCell key={axis.code} sx={{ minWidth: 120 }}>
                    {axis.name}
                  </TableCell>
                ))}
                <TableCell sx={{ minWidth: 180 }}>SKU</TableCell>
                <TableCell sx={{ minWidth: 140 }}>Price</TableCell>
                <TableCell sx={{ minWidth: 110 }}>Stock</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {fields.map((field, index) => (
                <TableRow key={field.id}>
                  {axes.map((axis) => (
                    <TableCell key={axis.code}>
                      <FormSelect
                        control={control}
                        name={`variants.${index}.options.${axis.code}`}
                        aria-label={`${axis.name} of variant ${index + 1}`}
                        options={axis.allowedValues.map((value) => ({ value, label: value }))}
                        disabled={disabled}
                      />
                    </TableCell>
                  ))}
                  <TableCell>
                    <FormTextField
                      control={control}
                      name={`variants.${index}.sku`}
                      placeholder="SKU"
                      disabled={disabled}
                      slotProps={{
                        htmlInput: { maxLength: 64, "aria-label": `SKU of variant ${index + 1}` },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <FormNumberField
                      control={control}
                      name={`variants.${index}.price`}
                      min={0}
                      disabled={disabled}
                      aria-label={`Price of variant ${index + 1}`}
                    />
                  </TableCell>
                  <TableCell>
                    <FormNumberField
                      control={control}
                      name={`variants.${index}.stockQuantity`}
                      min={0}
                      step={1}
                      disabled={disabled}
                      aria-label={`Stock of variant ${index + 1}`}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Remove">
                      <span>
                        <IconButton
                          size="small"
                          onClick={() => remove(index)}
                          disabled={disabled}
                          aria-label={`Remove variant ${index + 1}`}
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {fields.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary">
            {fields.length} / {MAX_VARIANTS} variants
          </Typography>
        </Box>
      )}
    </Stack>
  );
};
