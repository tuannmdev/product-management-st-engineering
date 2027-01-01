import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { z } from "zod";

import { paths } from "@/config/paths";
import { authResponseSchema, userSchema, type User } from "@/types/api";

import { api, refreshSession } from "./api-client";
import { useAuthStore } from "./auth-store";
import { parseResponse } from "./parse-response";
import { toApiError } from "./problem-details";

const getUser = async (options: { silent?: boolean } = {}): Promise<User> => {
  const response = await api.get("/auth/me", {
    skipAuthRefresh: options.silent,
    skipErrorNotification: options.silent,
  });
  return parseResponse(userSchema, response.data);
};

const restoreSession = async (): Promise<User | null> => {
  if (!useAuthStore.getState().accessToken) {
    const session = await refreshSession();
    return session?.user ?? null;
  }

  try {
    return await getUser({ silent: true });
  } catch (error) {
    if (toApiError(error).status === 401) {
      useAuthStore.getState().clear();
      return null;
    }
    throw error;
  }
};

export const userQueryKey = ["auth", "user"] as const;

export const getUserQueryOptions = () =>
  queryOptions({
    queryKey: userQueryKey,
    queryFn: restoreSession,
    staleTime: Infinity,
    retry: false,
  });

export const useUser = () => useQuery(getUserQueryOptions());

export const loginInputSchema = z.object({
  email: z.string().trim().min(1, "Email is required").pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

const loginWithEmailAndPassword = async (data: LoginInput): Promise<User> => {
  const response = await api.post("/auth/login", data, {
    skipAuthRefresh: true,
    skipErrorNotification: true,
  });
  const session = parseResponse(authResponseSchema, response.data);
  useAuthStore.getState().setAccessToken(session.accessToken);
  return session.user;
};

export const useLogin = ({ onSuccess }: { onSuccess?: (user: User) => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: loginWithEmailAndPassword,
    onSuccess: (user) => {
      queryClient.setQueryData(userQueryKey, user);
      onSuccess?.(user);
    },
  });
};

const logout = async (): Promise<void> => {
  try {
    await api.post("/auth/logout", undefined, {
      skipAuthRefresh: true,
      skipErrorNotification: true,
    });
  } catch {
    return;
  }
};

export const useLogout = ({ onSuccess }: { onSuccess?: () => void } = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      useAuthStore.getState().clear();
      queryClient.clear();
      queryClient.setQueryData(userQueryKey, null);
      onSuccess?.();
    },
  });
};

type AuthLoaderProps = {
  children: ReactNode;
  renderLoading: () => ReactNode;
  renderError: (error: Error, retry: () => void) => ReactNode;
};

export const AuthLoader = ({ children, renderLoading, renderError }: AuthLoaderProps) => {
  const { isPending, isFetching, isError, error, refetch } = useUser();
  if (isPending || (isError && isFetching)) {
    return renderLoading();
  }
  if (isError) {
    return renderError(error, () => void refetch());
  }
  return children;
};

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { data: user } = useUser();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate to={paths.auth.login.getHref(`${location.pathname}${location.search}`)} replace />
    );
  }

  return children;
};
