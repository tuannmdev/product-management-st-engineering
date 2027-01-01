import { Alert, AlertTitle } from "@mui/material";
import { useEffect } from "react";

import type { Notification as NotificationItem } from "./notifications-store";

const AUTO_HIDE_MS = 5000;

type NotificationProps = {
  notification: NotificationItem;
  onDismiss: (id: string) => void;
};

export const Notification = ({ notification, onDismiss }: NotificationProps) => {
  const { id, type, title, message } = notification;

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(id), AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <Alert severity={type} variant="filled" onClose={() => onDismiss(id)} sx={{ boxShadow: 3 }}>
      <AlertTitle sx={{ mb: message ? 0.5 : 0 }}>{title}</AlertTitle>
      {message}
    </Alert>
  );
};
