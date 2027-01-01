import MenuIcon from "@mui/icons-material/Menu";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useState, type ReactNode } from "react";
import { Link as RouterLink, NavLink } from "react-router";

import { paths } from "@/config/paths";

import { HeaderSearch } from "./header-search";
import { navigation } from "./navigation";
import { UserMenu } from "./user-menu";

const RAIL_WIDTH = 96;
const DRAWER_WIDTH = 264;
const HEADER_HEIGHT = 88;

const Brand = () => (
  <Stack
    component={RouterLink}
    to={paths.app.dashboard.getHref()}
    direction="row"
    spacing={2}
    sx={{ alignItems: "center", color: "text.primary", textDecoration: "none" }}
  >
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: "14px",
        bgcolor: "primary.main",
        color: "primary.contrastText",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
      }}
    >
      <StorefrontOutlinedIcon />
    </Box>
    <Typography sx={{ fontSize: 18, fontWeight: 500, lineHeight: 1.1 }}>
      Product
      <br />
      Catalog
    </Typography>
  </Stack>
);

const NavigationRail = () => (
  <Box
    component="nav"
    aria-label="Main navigation"
    sx={{
      width: RAIL_WIDTH,
      flexShrink: 0,
      position: "sticky",
      top: HEADER_HEIGHT,
      alignSelf: "flex-start",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 3,
      pt: 2,
    }}
  >
    {navigation.map((group, index) => (
      <Stack key={group.title ?? index} spacing={1.5}>
        {group.items.map((item) => (
          <Tooltip key={item.to} title={item.label} placement="right">
            <IconButton
              component={NavLink}
              to={item.to}
              end={item.end}
              aria-label={item.label}
              sx={{
                width: 52,
                height: 52,
                borderRadius: "14px",
                bgcolor: "background.paper",
                color: "text.primary",
                "&:hover": { bgcolor: "grey.100" },
                "&.active": {
                  bgcolor: "secondary.main",
                  color: "secondary.contrastText",
                },
              }}
            >
              <item.icon />
            </IconButton>
          </Tooltip>
        ))}
      </Stack>
    ))}
  </Box>
);

const DrawerNavigation = ({ onNavigate }: { onNavigate: () => void }) => (
  <Box sx={{ p: 2 }}>
    <Box sx={{ mb: 2 }}>
      <Brand />
    </Box>
    <Box component="nav" aria-label="Main navigation">
      {navigation.map((group, index) => (
        <List
          key={group.title ?? index}
          subheader={
            group.title ? (
              <ListSubheader disableSticky sx={{ bgcolor: "transparent", lineHeight: "36px" }}>
                {group.title}
              </ListSubheader>
            ) : undefined
          }
        >
          {group.items.map((item) => (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              sx={{
                borderRadius: "12px",
                mb: 0.5,
                "&.active": {
                  bgcolor: "secondary.main",
                  color: "secondary.contrastText",
                  "& .MuiListItemIcon-root": { color: "inherit" },
                },
                "&.active:hover": { bgcolor: "secondary.main" },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <item.icon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      ))}
    </Box>
  </Box>
);

export const DashboardLayout = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: theme.zIndex.appBar,
          height: HEADER_HEIGHT,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: { xs: 2, md: 3 },
          bgcolor: "background.default",
        }}
      >
        {!isDesktop && (
          <IconButton
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            sx={{ width: 48, height: 48, borderRadius: "14px", bgcolor: "background.paper" }}
          >
            <MenuIcon />
          </IconButton>
        )}
        <Brand />
        <Box sx={{ flexGrow: 1 }} />
        <HeaderSearch />
        <UserMenu />
      </Box>
      <Box sx={{ display: "flex" }}>
        {isDesktop && <NavigationRail />}
        <Box component="main" sx={{ flexGrow: 1, minWidth: 0, px: { xs: 2, sm: 3 }, pt: 1, pb: 4 }}>
          {children}
        </Box>
      </Box>
      {!isDesktop && (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          slotProps={{
            paper: {
              sx: { width: DRAWER_WIDTH, borderRadius: "0 24px 24px 0" },
            },
          }}
        >
          <DrawerNavigation onNavigate={() => setMobileOpen(false)} />
        </Drawer>
      )}
    </Box>
  );
};
