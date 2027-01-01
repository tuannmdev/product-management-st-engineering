import { Box, Button, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { paths } from "@/config/paths";

const NotFoundRoute = () => (
  <>
    <title>Page not found | Product Catalog Admin</title>
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        textAlign: "center",
        px: 2,
      }}
    >
      <Typography variant="h2" component="p" color="primary" sx={{ fontWeight: 700 }}>
        404
      </Typography>
      <Typography variant="h5" component="h1">
        Page not found
      </Typography>
      <Typography color="text.secondary">The page you are looking for does not exist.</Typography>
      <Button component={RouterLink} to={paths.home.getHref()} variant="contained" replace>
        Back to home
      </Button>
    </Box>
  </>
);

export default NotFoundRoute;
