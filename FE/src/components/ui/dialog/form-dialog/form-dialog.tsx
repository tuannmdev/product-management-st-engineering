import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
} from "@mui/material";
import type { FormEventHandler, ReactNode } from "react";

type FormDialogProps = {
  open: boolean;
  title: string;
  submitText?: string;
  isSubmitting?: boolean;
  error?: string | null;
  maxWidth?: "xs" | "sm" | "md";
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  children: ReactNode;
};

export const FormDialog = ({
  open,
  title,
  submitText = "Save",
  isSubmitting = false,
  error,
  maxWidth = "sm",
  onSubmit,
  onClose,
  children,
}: FormDialogProps) => (
  <Dialog
    open={open}
    onClose={isSubmitting ? undefined : onClose}
    maxWidth={maxWidth}
    fullWidth
    aria-labelledby="form-dialog-title"
  >
    <form onSubmit={onSubmit} noValidate>
      <DialogTitle id="form-dialog-title">{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          {children}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {submitText}
        </Button>
      </DialogActions>
    </form>
  </Dialog>
);
