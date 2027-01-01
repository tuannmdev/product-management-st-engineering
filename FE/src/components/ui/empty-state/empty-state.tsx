import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
};

export const EmptyState = ({ title, description, icon, action }: EmptyStateProps) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      gap: 1,
      py: 6,
      px: 2,
      color: "text.secondary",
    }}
  >
    {icon ?? <InboxOutlinedIcon sx={{ fontSize: 48, color: "text.disabled" }} />}
    <Typography variant="h6" color="text.primary">
      {title}
    </Typography>
    {description && <Typography variant="body2">{description}</Typography>}
    {action && <Box sx={{ mt: 1 }}>{action}</Box>}
  </Box>
);
