import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { Box, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Navigate, useSearchParams } from "react-router";

import { paths } from "@/config/paths";
import { useUser } from "@/lib/auth";
import { getSafeRedirect } from "@/utils/safe-redirect";

type AuthLayoutProps = {
  title: string;
  children: ReactNode;
};

export const AuthLayout = ({ title, children }: AuthLayoutProps) => {
  const { data: user } = useUser();
  const [searchParams] = useSearchParams();

  if (user) {
    return (
      <Navigate
        to={getSafeRedirect(searchParams.get("redirectTo"), paths.app.dashboard.getHref())}
        replace
      />
    );
  }

  return (
    <>
      <title>{`${title} | Product Catalog Admin`}</title>
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
          px: 2,
        }}
      >
        <Paper sx={{ width: "100%", maxWidth: 440, p: { xs: 3, sm: 5 } }}>
          <Stack spacing={1} sx={{ alignItems: "center", mb: 4 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                mb: 1,
                borderRadius: "16px",
                bgcolor: "primary.main",
                color: "primary.contrastText",
                display: "grid",
                placeItems: "center",
              }}
            >
              <StorefrontOutlinedIcon sx={{ fontSize: 30 }} />
            </Box>
            <Typography variant="h5" component="h1">
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Product Catalog Admin
            </Typography>
          </Stack>
          {children}
        </Paper>
      </Box>
    </>
  );
};
