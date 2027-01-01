import AddIcon from "@mui/icons-material/Add";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import {
  Box,
  Button,
  Collapse,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
} from "@mui/material";
import { useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";
import type { AttributeDefinition, CategoryTreeNode } from "@/types/catalog";

import { useCategories } from "../api/get-categories";

import { CategoryAttributesDialog } from "./category-attributes-dialog";
import { CategoryFormDialog } from "./category-form-dialog";
import { DeleteCategory } from "./delete-category";

type DialogState =
  | { type: "none" }
  | { type: "form"; category: CategoryTreeNode | null; parentId: string | null }
  | { type: "attributes"; category: CategoryTreeNode };

type CategoryRowProps = {
  node: CategoryTreeNode;
  depth: number;
  canWrite: boolean;
  onEdit: (node: CategoryTreeNode) => void;
  onAddChild: (node: CategoryTreeNode) => void;
  onAttributes: (node: CategoryTreeNode) => void;
};

const CategoryRow = ({
  node,
  depth,
  canWrite,
  onEdit,
  onAddChild,
  onAttributes,
}: CategoryRowProps) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <>
      <ListItem
        divider
        sx={{ pl: 2 + depth * 3 }}
        secondaryAction={
          <Stack direction="row">
            <Tooltip title="Attributes">
              <IconButton
                size="small"
                onClick={() => onAttributes(node)}
                aria-label={`Attributes of ${node.name}`}
              >
                <TuneOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            {canWrite && (
              <>
                <Tooltip title="Add sub-category">
                  <IconButton
                    size="small"
                    onClick={() => onAddChild(node)}
                    aria-label={`Add sub-category to ${node.name}`}
                  >
                    <CreateNewFolderOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton
                    size="small"
                    onClick={() => onEdit(node)}
                    aria-label={`Edit ${node.name}`}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <DeleteCategory category={node} />
              </>
            )}
          </Stack>
        }
      >
        <Box sx={{ width: 32, flexShrink: 0 }}>
          {hasChildren && (
            <IconButton
              size="small"
              onClick={() => setExpanded((value) => !value)}
              aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              aria-expanded={expanded}
            >
              <ExpandMoreIcon
                fontSize="small"
                sx={{
                  transform: expanded ? "none" : "rotate(-90deg)",
                  transition: "transform 150ms",
                }}
              />
            </IconButton>
          )}
        </Box>
        <ListItemText
          primary={node.name}
          secondary={node.slug}
          slotProps={{ primary: { sx: { fontWeight: depth === 0 ? 600 : 400 } } }}
        />
      </ListItem>
      {hasChildren && (
        <Collapse in={expanded} unmountOnExit>
          {node.children.map((child) => (
            <CategoryRow
              key={child.id}
              node={child}
              depth={depth + 1}
              canWrite={canWrite}
              onEdit={onEdit}
              onAddChild={onAddChild}
              onAttributes={onAttributes}
            />
          ))}
        </Collapse>
      )}
    </>
  );
};

type CategoriesTreeProps = {
  attributeDefinitions: readonly AttributeDefinition[];
};

export const CategoriesTree = ({ attributeDefinitions }: CategoriesTreeProps) => {
  const categoriesQuery = useCategories();
  const { canWrite } = useAuthorization();
  const [dialog, setDialog] = useState<DialogState>({ type: "none" });
  const tree = categoriesQuery.data ?? [];
  const closeDialog = () => setDialog({ type: "none" });

  return (
    <Paper variant="outlined">
      {canWrite && (
        <Stack direction="row" sx={{ p: 2, justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialog({ type: "form", category: null, parentId: null })}
          >
            New category
          </Button>
        </Stack>
      )}

      {categoriesQuery.isPending && (
        <Box sx={{ p: 2 }}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={40} />
          ))}
        </Box>
      )}
      {categoriesQuery.isError && (
        <ErrorState
          message={getErrorMessage(categoriesQuery.error)}
          onRetry={() => categoriesQuery.refetch()}
        />
      )}
      {categoriesQuery.isSuccess && tree.length === 0 && (
        <EmptyState
          title="No categories yet"
          description="Create a category to start organising products."
        />
      )}
      {tree.length > 0 && (
        <List disablePadding aria-label="Category tree">
          {tree.map((node) => (
            <CategoryRow
              key={node.id}
              node={node}
              depth={0}
              canWrite={canWrite}
              onEdit={(category) =>
                setDialog({ type: "form", category, parentId: category.parentId ?? null })
              }
              onAddChild={(parent) =>
                setDialog({ type: "form", category: null, parentId: parent.id })
              }
              onAttributes={(category) => setDialog({ type: "attributes", category })}
            />
          ))}
        </List>
      )}

      {dialog.type === "form" && (
        <CategoryFormDialog
          open
          tree={tree}
          category={dialog.category}
          defaultParentId={dialog.parentId}
          onClose={closeDialog}
        />
      )}
      {dialog.type === "attributes" && (
        <CategoryAttributesDialog
          open
          category={dialog.category}
          definitions={attributeDefinitions}
          readOnly={!canWrite}
          onClose={closeDialog}
        />
      )}
    </Paper>
  );
};
