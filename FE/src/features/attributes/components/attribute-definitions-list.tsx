import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import { useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";
import type { AttributeDefinition } from "@/types/catalog";

import { useAttributeDefinitions } from "../api/get-attribute-definitions";

import { AttributeDefinitionDialog } from "./attribute-definition-dialog";
import { DeleteAttributeDefinition } from "./delete-attribute-definition";

type DialogState = { open: false } | { open: true; definition: AttributeDefinition | null };

const MAX_VALUES_SHOWN = 6;

export const AttributeDefinitionsList = () => {
  const definitionsQuery = useAttributeDefinitions();
  const { canWrite } = useAuthorization();
  const [dialog, setDialog] = useState<DialogState>({ open: false });
  const columnCount = canWrite ? 5 : 4;

  return (
    <Paper variant="outlined">
      {canWrite && (
        <Stack direction="row" sx={{ p: 2, justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialog({ open: true, definition: null })}
          >
            New attribute
          </Button>
        </Stack>
      )}

      {definitionsQuery.isError ? (
        <ErrorState
          message={getErrorMessage(definitionsQuery.error)}
          onRetry={() => definitionsQuery.refetch()}
        />
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Allowed values</TableCell>
                {canWrite && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {definitionsQuery.isPending &&
                Array.from({ length: 5 }, (_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={columnCount}>
                      <Skeleton />
                    </TableCell>
                  </TableRow>
                ))}
              {definitionsQuery.data?.map((definition) => (
                <TableRow key={definition.id} hover>
                  <TableCell sx={{ fontFamily: "monospace" }}>{definition.code}</TableCell>
                  <TableCell>{definition.name}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      <Chip label={definition.dataType} size="small" variant="outlined" />
                      {definition.isVariantAxis && (
                        <Chip label="Variant axis" size="small" color="primary" />
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {definition.allowedValues.length === 0 ? (
                      <Box component="span" sx={{ color: "text.disabled" }}>
                        -
                      </Box>
                    ) : (
                      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
                        {definition.allowedValues.slice(0, MAX_VALUES_SHOWN).map((value) => (
                          <Chip key={value} label={value} size="small" />
                        ))}
                        {definition.allowedValues.length > MAX_VALUES_SHOWN && (
                          <Chip
                            label={`+${definition.allowedValues.length - MAX_VALUES_SHOWN}`}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </Stack>
                    )}
                  </TableCell>
                  {canWrite && (
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => setDialog({ open: true, definition })}
                          aria-label={`Edit ${definition.name}`}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <DeleteAttributeDefinition definition={definition} />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {definitionsQuery.isSuccess && definitionsQuery.data.length === 0 && (
            <EmptyState
              title="No attributes yet"
              description="Attributes describe products, e.g. material, size or colour."
            />
          )}
        </TableContainer>
      )}

      {dialog.open && (
        <AttributeDefinitionDialog
          open
          definition={dialog.definition}
          onClose={() => setDialog({ open: false })}
        />
      )}
    </Paper>
  );
};
