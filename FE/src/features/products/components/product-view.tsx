import { Box, Card, CardContent, CardHeader, Chip, Grid, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

import type { AttributeValue, ProductDetails } from "@/types/catalog";
import { formatCurrency, formatDateTime } from "@/utils/format";

import { useCategoryAttributes } from "../api/get-category-attributes";

import { ProductImages } from "./product-images";
import { ProductStatusChip } from "./product-status-chip";
import { VariantsEditor } from "./variants-editor";

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box>
    <Typography variant="caption" color="text.secondary" component="div">
      {label}
    </Typography>
    <Typography variant="body2" component="div">
      {children}
    </Typography>
  </Box>
);

const formatAttributeValue = (value: AttributeValue | null) => {
  if (value === null) {
    return "-";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  return String(value);
};

export const ProductView = ({ product }: { product: ProductDetails }) => {
  const attributesQuery = useCategoryAttributes(product.categoryId);
  const labels = new Map(
    (attributesQuery.data ?? []).map((attribute) => [attribute.code, attribute.name]),
  );
  const attributes = Object.entries(product.attributes);

  return (
    <Stack spacing={3}>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: "100%" }}>
            <CardHeader
              title="Overview"
              slotProps={{ title: { variant: "h6" } }}
              action={<ProductStatusChip status={product.status} />}
            />
            <CardContent sx={{ pt: 0 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Slug">{product.slug}</Field>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Base price">
                    {formatCurrency(product.basePrice, product.currency)}
                  </Field>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Category">{product.categoryName}</Field>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Brand">{product.brandName ?? "-"}</Field>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Created">{formatDateTime(product.createdAt)}</Field>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Field label="Last updated">{formatDateTime(product.updatedAt)}</Field>
                </Grid>
                <Grid size={12}>
                  <Field label="Description">
                    <Box component="span" sx={{ whiteSpace: "pre-line" }}>
                      {product.description || "-"}
                    </Box>
                  </Field>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: "100%" }}>
            <CardHeader title="Attributes" slotProps={{ title: { variant: "h6" } }} />
            <CardContent sx={{ pt: 0 }}>
              {attributes.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No attributes.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {attributes.map(([code, value]) => (
                    <Stack
                      key={code}
                      direction="row"
                      spacing={1}
                      sx={{ justifyContent: "space-between" }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {labels.get(code) ?? code}
                      </Typography>
                      {typeof value === "boolean" ? (
                        <Chip label={formatAttributeValue(value)} size="small" variant="outlined" />
                      ) : (
                        <Typography variant="body2" sx={{ textAlign: "right", fontWeight: 500 }}>
                          {formatAttributeValue(value)}
                        </Typography>
                      )}
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <VariantsEditor product={product} />
      <ProductImages product={product} />
    </Stack>
  );
};
