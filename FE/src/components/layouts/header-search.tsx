import SearchIcon from "@mui/icons-material/Search";
import { Box, IconButton, InputAdornment, Popover, TextField, Tooltip } from "@mui/material";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { paths } from "@/config/paths";

export const HeaderSearch = () => {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [term, setTerm] = useState("");

  const close = () => {
    setAnchor(null);
    setTerm("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const search = term.trim();
    const query = search ? `?${new URLSearchParams({ search }).toString()}` : "";
    navigate(`${paths.app.products.getHref()}${query}`);
    close();
  };

  return (
    <>
      <Tooltip title="Search products">
        <IconButton
          onClick={(event) => setAnchor(event.currentTarget)}
          aria-label="Search products"
          sx={{ width: 48, height: 48, borderRadius: "14px", bgcolor: "background.paper" }}
        >
          <SearchIcon />
        </IconButton>
      </Tooltip>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { mt: 1 } } }}
      >
        <Box component="form" onSubmit={submit} sx={{ p: 1.5, width: 320 }}>
          <TextField
            autoFocus
            fullWidth
            placeholder="Search products by name or SKU"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
              htmlInput: { "aria-label": "Search products", maxLength: 200 },
            }}
          />
        </Box>
      </Popover>
    </>
  );
};
