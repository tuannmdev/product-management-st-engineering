import type { Blocker } from "react-router";

import { ConfirmationDialog } from "../confirmation-dialog";

type UnsavedChangesDialogProps = {
  blocker: Blocker;
};

export const UnsavedChangesDialog = ({ blocker }: UnsavedChangesDialogProps) => (
  <ConfirmationDialog
    open={blocker.state === "blocked"}
    title="Discard unsaved changes?"
    body="You have changes that have not been saved. Leaving this page will discard them."
    confirmText="Discard changes"
    cancelText="Keep editing"
    tone="error"
    onConfirm={() => blocker.proceed?.()}
    onClose={() => blocker.reset?.()}
  />
);
