import { Box, Button, Typography } from "@mui/material";

export const MainErrorFallback = () => (
  <Box
    role="alert"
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
    <Typography variant="h5">Oops, something went wrong</Typography>
    <Typography color="text.secondary">
      An unexpected error occurred. Please reload the page to continue.
    </Typography>
    <Button variant="contained" onClick={() => window.location.assign(window.location.origin)}>
      Reload
    </Button>
  </Box>
);
