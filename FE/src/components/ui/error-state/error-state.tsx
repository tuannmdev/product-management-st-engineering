import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import { Box, Button, Typography } from "@mui/material";
import type { ReactNode } from "react";

type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  action?: ReactNode;
};

export const ErrorState = ({
  title = "Something went wrong",
  message,
  onRetry,
  action,
}: ErrorStateProps) => (
  <Box
    role="alert"
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      gap: 1,
      py: 6,
      px: 2,
    }}
  >
    <ErrorOutlineIcon color="error" sx={{ fontSize: 48 }} />
    <Typography variant="h6">{title}</Typography>
    {message && (
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    )}
    <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          Try again
        </Button>
      )}
      {action}
    </Box>
  </Box>
);
