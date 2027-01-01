import { ConfirmationDialog } from "../confirmation-dialog";

type ConflictDialogProps = {
  open: boolean;
  isReloading?: boolean;
  onReload: () => void;
  onClose: () => void;
};

export const ConflictDialog = ({ open, isReloading, onReload, onClose }: ConflictDialogProps) => (
  <ConfirmationDialog
    open={open}
    title="This record was changed by someone else"
    body="Your copy is out of date. Reload the latest version and apply your changes again."
    confirmText="Reload latest"
    cancelText="Close"
    isLoading={isReloading}
    onConfirm={onReload}
    onClose={onClose}
  />
);
