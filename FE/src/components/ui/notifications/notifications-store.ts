import { create } from "zustand";

export type NotificationType = "info" | "success" | "warning" | "error";

export type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
};

type NotificationsStore = {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, "id">) => void;
  dismissNotification: (id: string) => void;
};

const MAX_VISIBLE = 4;

export const useNotifications = create<NotificationsStore>()((set) => ({
  notifications: [],
  addNotification: (notification) =>
    set((state) => {
      const duplicated = state.notifications.some(
        (item) => item.title === notification.title && item.message === notification.message,
      );
      if (duplicated) {
        return state;
      }
      return {
        notifications: [...state.notifications, { id: crypto.randomUUID(), ...notification }].slice(
          -MAX_VISIBLE,
        ),
      };
    }),
  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
}));
