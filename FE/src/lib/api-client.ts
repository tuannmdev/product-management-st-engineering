import Axios, { AxiosError } from "axios";

import { useNotifications } from "@/components/ui/notifications";
import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { authResponseSchema, type AuthResponse } from "@/types/api";

import type { ApiError } from "./api-error";
import { useAuthStore } from "./auth-store";
import { toApiError } from "./problem-details";

export const api = Axios.create({
  baseURL: env.API_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<AuthResponse | null> | null = null;

export const refreshSession = (): Promise<AuthResponse | null> => {
  refreshPromise ??= api
    .post("/auth/refresh", undefined, { skipAuthRefresh: true, skipErrorNotification: true })
    .then((response) => {
      const session = authResponseSchema.parse(response.data);
      useAuthStore.getState().setAccessToken(session.accessToken);
      return session;
    })
    .catch((error: unknown) => {
      const apiError = toApiError(error);
      if (apiError.status === 401) {
        useAuthStore.getState().clear();
        return null;
      }
      throw apiError;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
};

const redirectToLogin = () => {
  if (window.location.pathname === paths.auth.login.path) {
    return;
  }
  const current = `${window.location.pathname}${window.location.search}`;
  window.location.assign(paths.auth.login.getHref(current));
};

const notifyError = (error: ApiError) => {
  const { addNotification } = useNotifications.getState();

  if (error.isNetworkError) {
    addNotification({ type: "error", title: "Network error", message: error.message });
    return;
  }

  if (error.status === 403) {
    addNotification({
      type: "warning",
      title: "Permission denied",
      message: "You do not have permission to perform this action.",
    });
    return;
  }

  if (error.status === 429) {
    addNotification({
      type: "warning",
      title: "Too many requests",
      message: "Please wait a moment and try again.",
    });
    return;
  }

  if (error.status >= 500) {
    addNotification({
      type: "error",
      title: "Server error",
      message: error.problem.traceId
        ? `Something went wrong. Reference: ${error.problem.traceId}`
        : "Something went wrong. Please try again later.",
    });
  }
};

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const silent = error instanceof AxiosError && !!error.config?.skipErrorNotification;

    if (error instanceof AxiosError && error.config && error.response?.status === 401) {
      const { config } = error;
      if (!config.skipAuthRefresh && !config.retriedAfterRefresh) {
        config.retriedAfterRefresh = true;
        let session: AuthResponse | null;
        try {
          session = await refreshSession();
        } catch (refreshError) {
          const apiError = toApiError(refreshError);
          if (!silent) {
            notifyError(apiError);
          }
          return Promise.reject(apiError);
        }
        if (session) {
          return api(config);
        }
        redirectToLogin();
      }
    }

    const apiError = toApiError(error);
    if (!silent) {
      notifyError(apiError);
    }
    return Promise.reject(apiError);
  },
);
