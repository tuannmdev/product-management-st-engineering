import type { DefaultOptions, UseMutationOptions } from "@tanstack/react-query";

import { ApiError } from "./api-error";

export const queryConfig = {
  queries: {
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: (failureCount: number, error: Error) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  },
  mutations: {
    retry: false,
  },
} satisfies DefaultOptions;

export type ApiFnReturnType<TFn extends (...args: never[]) => Promise<unknown>> = Awaited<
  ReturnType<TFn>
>;

export type QueryConfig<TFn extends (...args: never[]) => unknown> = Omit<
  ReturnType<TFn>,
  "queryKey" | "queryFn"
>;

export type MutationConfig<TFn extends (...args: never[]) => Promise<unknown>> = UseMutationOptions<
  ApiFnReturnType<TFn>,
  Error,
  Parameters<TFn>[0]
>;
