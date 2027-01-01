import LogoutIcon from "@mui/icons-material/Logout";
import {
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router";

import { paths } from "@/config/paths";
import { useLogout, useUser } from "@/lib/auth";

export const UserMenu = () => {
  const { data: user } = useUser();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const logout = useLogout({
    onSuccess: () => navigate(paths.auth.login.getHref(), { replace: true }),
  });

  if (!user) {
    return null;
  }

  return (
    <>
      <Tooltip title="Account">
        <IconButton
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-label="Open account menu"
          sx={{ p: 0, borderRadius: "14px" }}
        >
          <Avatar
            variant="rounded"
            sx={{
              width: 48,
              height: 48,
              borderRadius: "14px",
              bgcolor: "secondary.main",
              fontSize: 18,
              fontWeight: 500,
            }}
          >
            {(user.displayName || user.email).charAt(0).toUpperCase()}
          </Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Box sx={{ px: 2, py: 1, minWidth: 220 }}>
          <Typography variant="subtitle2" noWrap>
            {user.displayName}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {user.email}
          </Typography>
          <Chip
            label={user.role}
            size="small"
            color={user.role === "Admin" ? "primary" : "default"}
            sx={{ mt: 0.75 }}
          />
        </Box>
        <Divider />
        <MenuItem onClick={() => logout.mutate()} disabled={logout.isPending}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
};
