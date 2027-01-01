import { Stack } from "@mui/material";

import { Notification } from "./notification";
import { useNotifications } from "./notifications-store";

export const Notifications = () => {
  const notifications = useNotifications((state) => state.notifications);
  const dismissNotification = useNotifications((state) => state.dismissNotification);

  return (
    <Stack
      spacing={1}
      aria-live="polite"
      sx={{
        position: "fixed",
        right: 24,
        bottom: 24,
        width: 380,
        maxWidth: "calc(100vw - 48px)",
        zIndex: (theme) => theme.zIndex.snackbar,
      }}
    >
      {notifications.map((notification) => (
        <Notification
          key={notification.id}
          notification={notification}
          onDismiss={dismissNotification}
        />
      ))}
    </Stack>
  );
};
