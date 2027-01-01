import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import type { ReactNode } from "react";

type ConfirmationDialogProps = {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  tone?: "primary" | "error";
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export const ConfirmationDialog = ({
  open,
  title,
  body,
  confirmText = "Confirm",
  cancelText = "Cancel",
  tone = "primary",
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmationDialogProps) => (
  <Dialog
    open={open}
    onClose={isLoading ? undefined : onClose}
    maxWidth="xs"
    fullWidth
    aria-labelledby="confirmation-dialog-title"
  >
    <DialogTitle id="confirmation-dialog-title">{title}</DialogTitle>
    {body && (
      <DialogContent>
        {typeof body === "string" ? <DialogContentText>{body}</DialogContentText> : body}
      </DialogContent>
    )}
    <DialogActions>
      <Button onClick={onClose} disabled={isLoading}>
        {cancelText}
      </Button>
      <Button
        variant="contained"
        color={tone}
        onClick={onConfirm}
        disabled={isLoading}
        startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : undefined}
      >
        {confirmText}
      </Button>
    </DialogActions>
  </Dialog>
);
