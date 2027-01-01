import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { ConflictDialog, FormDialog } from "@/components/ui/dialog";
import { FormSelect, FormTextField } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { getProblemCode, resolveFormError } from "@/lib/problem-details";
import { queryKeys } from "@/lib/query-keys";
import type { Category, CategoryTreeNode } from "@/types/catalog";

import { useCreateCategory } from "../api/create-category";
import { saveCategoryInputSchema, type SaveCategoryInput } from "../api/save-category-input";
import { useUpdateCategory } from "../api/update-category";
import { collectDescendantIds, flattenCategories } from "../utils/flatten-categories";

type CategoryFormDialogProps = {
  open: boolean;
  tree: readonly CategoryTreeNode[];
  category?: CategoryTreeNode | null;
  defaultParentId?: string | null;
  onClose: () => void;
};

const FIELDS = ["name", "slug", "parentId"] as const;

export const CategoryFormDialog = ({
  open,
  tree,
  category,
  defaultParentId = null,
  onClose,
}: CategoryFormDialogProps) => {
  const queryClient = useQueryClient();
  const addNotification = useNotifications((state) => state.addNotification);
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const isEdit = !!category;

  const { control, handleSubmit, setError } = useForm<SaveCategoryInput>({
    resolver: zodResolver(saveCategoryInputSchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      parentId: category ? category.parentId : defaultParentId,
    },
  });

  const parentOptions = useMemo(() => {
    const excluded = category ? collectDescendantIds(category) : new Set<string>();
    return flattenCategories(tree)
      .filter((item) => !excluded.has(item.id))
      .map((item) => ({ value: item.id, label: item.path }));
  }, [tree, category]);

  const handleError = (error: Error) => {
    if (getProblemCode(error) === "category.invalid_parent") {
      setError("parentId", { type: "server", message: "This parent would create a cycle" });
      return;
    }
    const result = resolveFormError(error, setError, FIELDS);
    setConflict(result.conflict);
    setFormError(result.message);
  };

  const onSaved = (saved: Category) => {
    addNotification({
      type: "success",
      title: isEdit ? "Category updated" : "Category created",
      message: saved.name,
    });
    onClose();
  };

  const createCategory = useCreateCategory({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });
  const updateCategory = useUpdateCategory({
    mutationConfig: { onSuccess: onSaved, onError: handleError },
  });

  const onSubmit = handleSubmit((data) => {
    setFormError(null);
    if (category) {
      updateCategory.mutate({ id: category.id, version: category.version, data });
    } else {
      createCategory.mutate({ data });
    }
  });

  return (
    <>
      <FormDialog
        open={open}
        title={isEdit ? "Edit category" : "New category"}
        submitText={isEdit ? "Save changes" : "Create category"}
        isSubmitting={createCategory.isPending || updateCategory.isPending}
        error={formError}
        onSubmit={onSubmit}
        onClose={onClose}
      >
        <FormTextField control={control} name="name" label="Name" required autoFocus />
        <FormTextField
          control={control}
          name="slug"
          label="Slug"
          helperText="Leave empty to generate it from the name"
        />
        <FormSelect
          control={control}
          name="parentId"
          label="Parent category"
          options={parentOptions}
          emptyLabel="None (top level)"
        />
      </FormDialog>
      <ConflictDialog
        open={conflict}
        onClose={() => setConflict(false)}
        onReload={() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
          setConflict(false);
          onClose();
        }}
      />
    </>
  );
};
