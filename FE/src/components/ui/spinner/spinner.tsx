import { Box, CircularProgress } from "@mui/material";

type SpinnerProps = {
  size?: number;
  minHeight?: number | string;
  label?: string;
};

export const Spinner = ({ size = 40, minHeight = 240, label = "Loading" }: SpinnerProps) => (
  <Box
    role="status"
    aria-label={label}
    sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight }}
  >
    <CircularProgress size={size} />
  </Box>
);
