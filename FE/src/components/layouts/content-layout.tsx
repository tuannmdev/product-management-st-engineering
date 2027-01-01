import { Box, Breadcrumbs, Link, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

export type Breadcrumb = {
  label: string;
  to?: string;
};

type ContentLayoutProps = {
  title: string;
  breadcrumbs?: readonly Breadcrumb[];
  actions?: ReactNode;
  children: ReactNode;
};

export const ContentLayout = ({ title, breadcrumbs, actions, children }: ContentLayoutProps) => (
  <>
    <title>{`${title} | Product Catalog Admin`}</title>
    <Box sx={{ maxWidth: 1400, mx: "auto", width: "100%" }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 3, justifyContent: "space-between", alignItems: { sm: "flex-end" } }}
      >
        <Box sx={{ minWidth: 0 }}>
          {breadcrumbs && breadcrumbs.length > 0 && (
            <Breadcrumbs sx={{ mb: 0.5, fontSize: 14 }}>
              {breadcrumbs.map((crumb) =>
                crumb.to ? (
                  <Link
                    key={crumb.label}
                    component={RouterLink}
                    to={crumb.to}
                    underline="hover"
                    color="inherit"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <Typography key={crumb.label} color="text.primary" sx={{ fontSize: 14 }}>
                    {crumb.label}
                  </Typography>
                ),
              )}
            </Breadcrumbs>
          )}
          <Typography variant="h5" component="h1" noWrap>
            {title}
          </Typography>
        </Box>
        {actions && (
          <Stack direction="row" spacing={1}>
            {actions}
          </Stack>
        )}
      </Stack>
      {children}
    </Box>
  </>
);
