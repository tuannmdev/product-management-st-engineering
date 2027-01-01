import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import CloseIcon from "@mui/icons-material/Close";
import {
  Alert,
  Autocomplete,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";

import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/problem-details";
import type { AttributeDefinition, CategoryTreeNode } from "@/types/catalog";

import { useCategory } from "../api/get-category";
import {
  useSetCategoryAttributes,
  type CategoryAttributeAssignment,
} from "../api/set-category-attributes";

type CategoryAttributesDialogProps = {
  open: boolean;
  category: CategoryTreeNode;
  definitions: readonly AttributeDefinition[];
  readOnly?: boolean;
  onClose: () => void;
};

type EditorProps = {
  category: CategoryTreeNode;
  definitions: readonly AttributeDefinition[];
  initial: CategoryAttributeAssignment[];
  readOnly: boolean;
  onClose: () => void;
};

const moveItem = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

const CategoryAttributesEditor = ({
  category,
  definitions,
  initial,
  readOnly,
  onClose,
}: EditorProps) => {
  const addNotification = useNotifications((state) => state.addNotification);
  const [assignments, setAssignments] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const definitionsById = useMemo(
    () => new Map(definitions.map((definition) => [definition.id, definition])),
    [definitions],
  );
  const available = useMemo(() => {
    const assigned = new Set(assignments.map((item) => item.attributeDefinitionId));
    return definitions.filter((definition) => !assigned.has(definition.id));
  }, [assignments, definitions]);

  const saveAttributes = useSetCategoryAttributes({
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: "success",
          title: "Category attributes saved",
          message: category.name,
        });
        onClose();
      },
      onError: (mutationError) => setError(getErrorMessage(mutationError)),
    },
  });

  const update = (index: number, changes: Partial<CategoryAttributeAssignment>) =>
    setAssignments((items) =>
      items.map((item, position) => (position === index ? { ...item, ...changes } : item)),
    );

  return (
    <>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <Typography variant="body2" color="text.secondary">
            Products in this category are validated against these attributes. Variant axes are used
            to build variants; the order below is the display order.
          </Typography>
          {assignments.length === 0 ? (
            <Alert severity="info">No attributes assigned yet.</Alert>
          ) : (
            <List dense disablePadding sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
              {assignments.map((assignment, index) => {
                const definition = definitionsById.get(assignment.attributeDefinitionId);
                const label = definition?.name ?? assignment.attributeDefinitionId;
                return (
                  <ListItem
                    key={assignment.attributeDefinitionId}
                    divider={index < assignments.length - 1}
                    secondaryAction={
                      readOnly ? (
                        <Chip
                          label={assignment.isRequired ? "Required" : "Optional"}
                          size="small"
                          variant={assignment.isRequired ? "filled" : "outlined"}
                        />
                      ) : (
                        <Stack direction="row" sx={{ alignItems: "center" }}>
                          <FormControlLabel
                            label="Required"
                            control={
                              <Switch
                                size="small"
                                checked={assignment.isRequired}
                                onChange={(event) =>
                                  update(index, { isRequired: event.target.checked })
                                }
                              />
                            }
                          />
                          <IconButton
                            size="small"
                            disabled={index === 0}
                            onClick={() =>
                              setAssignments((items) => moveItem(items, index, index - 1))
                            }
                            aria-label={`Move ${label} up`}
                          >
                            <ArrowUpwardIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            disabled={index === assignments.length - 1}
                            onClick={() =>
                              setAssignments((items) => moveItem(items, index, index + 1))
                            }
                            aria-label={`Move ${label} down`}
                          >
                            <ArrowDownwardIcon fontSize="small" />
                          </IconButton>
                          <Tooltip title="Remove">
                            <IconButton
                              size="small"
                              onClick={() =>
                                setAssignments((items) =>
                                  items.filter((_, position) => position !== index),
                                )
                              }
                              aria-label={`Remove ${label}`}
                            >
                              <CloseIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      )
                    }
                    sx={{ pr: readOnly ? 14 : 32 }}
                  >
                    <ListItemText
                      primary={label}
                      secondary={
                        definition && (
                          <Stack component="span" direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                            <Chip
                              component="span"
                              label={definition.code}
                              size="small"
                              variant="outlined"
                            />
                            <Chip
                              component="span"
                              label={definition.dataType}
                              size="small"
                              variant="outlined"
                            />
                            {definition.isVariantAxis && (
                              <Chip
                                component="span"
                                label="Variant axis"
                                size="small"
                                color="primary"
                              />
                            )}
                          </Stack>
                        )
                      }
                    />
                  </ListItem>
                );
              })}
            </List>
          )}
          {!readOnly && (
            <Autocomplete
              options={available}
              value={null}
              getOptionLabel={(option) => `${option.name} (${option.code})`}
              onChange={(_, definition) => {
                if (definition) {
                  setAssignments((items) => [
                    ...items,
                    { attributeDefinitionId: definition.id, isRequired: false },
                  ]);
                }
              }}
              noOptionsText="All attributes are assigned"
              renderInput={(params) => <TextField {...params} label="Add attribute" />}
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saveAttributes.isPending}>
          {readOnly ? "Close" : "Cancel"}
        </Button>
        {!readOnly && (
          <Button
            variant="contained"
            disabled={saveAttributes.isPending}
            startIcon={
              saveAttributes.isPending ? <CircularProgress size={16} color="inherit" /> : undefined
            }
            onClick={() => {
              setError(null);
              saveAttributes.mutate({ categoryId: category.id, assignments });
            }}
          >
            Save attributes
          </Button>
        )}
      </DialogActions>
    </>
  );
};

export const CategoryAttributesDialog = ({
  open,
  category,
  definitions,
  readOnly = false,
  onClose,
}: CategoryAttributesDialogProps) => {
  const categoryQuery = useCategory({ id: category.id, queryConfig: { staleTime: 0 } });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Attributes of {category.name}</DialogTitle>
      {categoryQuery.isPending && <Spinner minHeight={200} />}
      {categoryQuery.isError && (
        <ErrorState
          message={getErrorMessage(categoryQuery.error)}
          onRetry={() => categoryQuery.refetch()}
        />
      )}
      {categoryQuery.isSuccess && (
        <CategoryAttributesEditor
          category={category}
          definitions={definitions}
          initial={[...categoryQuery.data.attributes]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((item) => ({
              attributeDefinitionId: item.attributeDefinitionId,
              isRequired: item.isRequired,
            }))}
          readOnly={readOnly}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
};
