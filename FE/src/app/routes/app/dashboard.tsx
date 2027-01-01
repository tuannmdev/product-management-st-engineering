import type { SvgIconComponent } from "@mui/icons-material";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import NorthEastIcon from "@mui/icons-material/NorthEast";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import {
  Box,
  Card,
  CardContent,
  Grid,
  IconButton,
  Skeleton,
  Stack,
  Typography,
  type SxProps,
  type Theme,
} from "@mui/material";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

import { ContentLayout } from "@/components/layouts/content-layout";
import { ErrorState } from "@/components/ui/error-state";
import { paths } from "@/config/paths";
import {
  getAttributeDefinitionsQueryOptions,
  useAttributeDefinitions,
} from "@/features/attributes/api/get-attribute-definitions";
import { getBrandsQueryOptions, useBrands } from "@/features/brands/api/get-brands";
import { getCategoriesQueryOptions, useCategories } from "@/features/categories/api/get-categories";
import { flattenCategories } from "@/features/categories/utils/flatten-categories";
import { useProductCounts } from "@/features/products/api/get-product-counts";
import { useUser } from "@/lib/auth";
import { getErrorMessage } from "@/lib/problem-details";
import { formatNumber } from "@/utils/format";

export const clientLoader = (queryClient: QueryClient) => async () => {
  void queryClient.prefetchQuery(getCategoriesQueryOptions());
  void queryClient.prefetchQuery(getBrandsQueryOptions());
  void queryClient.prefetchQuery(getAttributeDefinitionsQueryOptions());
  return null;
};

const percentage = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 100);

type KpiCardProps = {
  title: string;
  value: number | undefined;
  caption: ReactNode;
  to: string;
  linkLabel: string;
  sx: SxProps<Theme>;
  children?: ReactNode;
};

const KpiCard = ({ title, value, caption, to, linkLabel, sx, children }: KpiCardProps) => (
  <Card sx={{ height: "100%", ...sx }}>
    <CardContent sx={{ height: "100%", display: "flex", flexDirection: "column", gap: 0.5 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        <IconButton
          component={RouterLink}
          to={to}
          size="small"
          aria-label={linkLabel}
          sx={{ color: "inherit" }}
        >
          <NorthEastIcon fontSize="small" />
        </IconButton>
      </Stack>
      <Typography
        sx={{ fontSize: 44, fontWeight: 500, lineHeight: 1.15, letterSpacing: "-0.03em" }}
      >
        {value === undefined ? (
          <Skeleton width={96} sx={{ bgcolor: "currentColor", opacity: 0.2 }} />
        ) : (
          formatNumber(value)
        )}
      </Typography>
      <Typography variant="body2" sx={{ opacity: 0.75 }}>
        {caption}
      </Typography>
      {children && <Box sx={{ mt: "auto", pt: 3 }}>{children}</Box>}
    </CardContent>
  </Card>
);

const ShareBar = ({ share, labels }: { share: number; labels: [string, string] }) => (
  <Box>
    <Stack direction="row" spacing={0.5} sx={{ height: 56 }}>
      <Box
        sx={{
          flexBasis: `${Math.max(share, 12)}%`,
          bgcolor: "background.paper",
          color: "text.primary",
          borderRadius: "12px",
          p: 1.25,
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <Typography variant="body2">{share}%</Typography>
      </Box>
      <Box
        sx={{
          flexGrow: 1,
          bgcolor: "secondary.main",
          color: "secondary.contrastText",
          borderRadius: "12px",
          p: 1.25,
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <Typography variant="body2">{100 - share}%</Typography>
      </Box>
    </Stack>
    <Stack direction="row" sx={{ justifyContent: "space-between", mt: 1 }}>
      {labels.map((label) => (
        <Typography key={label} variant="caption" sx={{ opacity: 0.85 }}>
          {label}
        </Typography>
      ))}
    </Stack>
  </Box>
);

type CatalogEntry = {
  label: string;
  count: number | undefined;
  to: string;
  icon: SvgIconComponent;
};

const CatalogOverview = ({ entries }: { entries: CatalogEntry[] }) => (
  <Card sx={{ height: "100%" }}>
    <CardContent>
      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
        Catalog setup
      </Typography>
      <Stack spacing={1.5}>
        {entries.map((entry) => (
          <Stack
            key={entry.to}
            component={RouterLink}
            to={entry.to}
            direction="row"
            spacing={2}
            sx={{
              alignItems: "center",
              p: 1.5,
              borderRadius: "16px",
              bgcolor: "grey.100",
              color: "text.primary",
              textDecoration: "none",
              "&:hover": { bgcolor: "grey.200" },
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "12px",
                bgcolor: "background.paper",
                display: "grid",
                placeItems: "center",
              }}
            >
              <entry.icon fontSize="small" />
            </Box>
            <Typography sx={{ flexGrow: 1 }}>{entry.label}</Typography>
            <Typography sx={{ fontSize: 22, fontWeight: 500 }}>
              {entry.count === undefined ? <Skeleton width={32} /> : formatNumber(entry.count)}
            </Typography>
            <NorthEastIcon fontSize="small" sx={{ color: "text.secondary" }} />
          </Stack>
        ))}
      </Stack>
    </CardContent>
  </Card>
);

const productsWithStatus = (status: string) =>
  `${paths.app.products.getHref()}?${new URLSearchParams({ status }).toString()}`;

const DashboardRoute = () => {
  const { data: user } = useUser();
  const counts = useProductCounts();
  const categoriesQuery = useCategories();
  const brandsQuery = useBrands();
  const definitionsQuery = useAttributeDefinitions();
  const data = counts.data;

  const catalogEntries: CatalogEntry[] = [
    {
      label: "Categories",
      count: categoriesQuery.data ? flattenCategories(categoriesQuery.data).length : undefined,
      to: paths.app.categories.getHref(),
      icon: CategoryOutlinedIcon,
    },
    {
      label: "Brands",
      count: brandsQuery.data?.length,
      to: paths.app.brands.getHref(),
      icon: LocalOfferOutlinedIcon,
    },
    {
      label: "Attributes",
      count: definitionsQuery.data?.length,
      to: paths.app.attributes.getHref(),
      icon: TuneOutlinedIcon,
    },
  ];

  return (
    <ContentLayout title="Dashboard">
      <Typography color="text.secondary" sx={{ mt: -2, mb: 3 }}>
        Signed in as <strong>{user?.displayName}</strong> ({user?.role})
      </Typography>
      {counts.error && !data ? (
        <Card>
          <ErrorState
            title="Unable to load product statistics"
            message={getErrorMessage(counts.error)}
            onRetry={counts.refetch}
          />
        </Card>
      ) : (
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              title="Total products"
              value={data?.total}
              caption="Across all statuses"
              to={paths.app.products.getHref()}
              linkLabel="View all products"
              sx={{ bgcolor: "secondary.main", color: "secondary.contrastText" }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              title="Active"
              value={data?.Active}
              caption="Visible in the storefront"
              to={productsWithStatus("Active")}
              linkLabel="View active products"
              sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}
            >
              {data && (
                <ShareBar
                  share={percentage(data.Active, data.total)}
                  labels={["Active", "Other statuses"]}
                />
              )}
            </KpiCard>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              title="Draft"
              value={data?.Draft}
              caption={data ? `${formatNumber(data.Archived)} archived` : "Not published yet"}
              to={productsWithStatus("Draft")}
              linkLabel="View draft products"
              sx={{ bgcolor: "grey.300", color: "text.primary" }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <CatalogOverview entries={catalogEntries} />
          </Grid>
        </Grid>
      )}
    </ContentLayout>
  );
};

export default DashboardRoute;
