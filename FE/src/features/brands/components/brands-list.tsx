import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SearchIcon from "@mui/icons-material/Search";
import {
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from "@mui/material";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";
import type { Brand } from "@/types/catalog";

import { useBrands } from "../api/get-brands";

import { BrandFormDialog } from "./brand-form-dialog";
import { DeleteBrand } from "./delete-brand";

type DialogState = { open: false } | { open: true; brand: Brand | null };

export const BrandsList = () => {
  const brandsQuery = useBrands();
  const { canWrite } = useAuthorization();
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<DialogState>({ open: false });

  const brands = useMemo(() => {
    const term = search.trim().toLowerCase();
    const items = brandsQuery.data ?? [];
    return term
      ? items.filter(
          (brand) =>
            brand.name.toLowerCase().includes(term) || brand.slug.toLowerCase().includes(term),
        )
      : items;
  }, [brandsQuery.data, search]);

  return (
    <Paper variant="outlined">
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ p: 2, justifyContent: "space-between" }}
      >
        <TextField
          placeholder="Search brands"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ maxWidth: { sm: 320 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        {canWrite && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialog({ open: true, brand: null })}
          >
            New brand
          </Button>
        )}
      </Stack>

      {brandsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(brandsQuery.error)}
          onRetry={() => brandsQuery.refetch()}
        />
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Slug</TableCell>
                {canWrite && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {brandsQuery.isPending &&
                Array.from({ length: 5 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={canWrite ? 3 : 2}>
                      <Skeleton />
                    </TableCell>
                  </TableRow>
                ))}
              {brands.map((brand) => (
                <TableRow key={brand.id} hover>
                  <TableCell>{brand.name}</TableCell>
                  <TableCell sx={{ color: "text.secondary" }}>{brand.slug}</TableCell>
                  {canWrite && (
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => setDialog({ open: true, brand })}
                          aria-label={`Edit ${brand.name}`}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <DeleteBrand brand={brand} />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!brandsQuery.isPending && brands.length === 0 && (
            <EmptyState
              title={search ? "No brands match your search" : "No brands yet"}
              action={
                search ? <Button onClick={() => setSearch("")}>Clear search</Button> : undefined
              }
            />
          )}
        </TableContainer>
      )}

      {dialog.open && (
        <BrandFormDialog open brand={dialog.brand} onClose={() => setDialog({ open: false })} />
      )}
    </Paper>
  );
};
