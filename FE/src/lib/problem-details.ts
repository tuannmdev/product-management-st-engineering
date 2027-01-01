import { AxiosError } from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { problemDetailsSchema, type ProblemDetails } from "@/types/api";

import { ApiError } from "./api-error";

const toProblemDetails = (status: number, data: unknown, fallbackTitle: string): ProblemDetails => {
  const parsed = problemDetailsSchema.safeParse(data);
  if (parsed.success && (parsed.data.title || parsed.data.detail || parsed.data.errors)) {
    return parsed.data;
  }
  return { status, title: fallbackTitle };
};

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof AxiosError) {
    if (!error.response) {
      const timedOut =
        error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT;
      return new ApiError(0, {
        status: 0,
        title: timedOut
          ? "The server took too long to respond. Please try again."
          : "Unable to reach the server. Please check your connection.",
      });
    }
    const { status, data } = error.response;
    return new ApiError(status, toProblemDetails(status, data, error.message));
  }

  return new ApiError(-1, {
    title: error instanceof Error ? error.message : "Unexpected error",
  });
};

const toFieldPath = (key: string) =>
  key
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter((segment) => segment.length > 0)
    .map((segment) => segment.charAt(0).toLowerCase() + segment.slice(1))
    .join(".");

export const getErrorMessage = (error: unknown): string => {
  const apiError = toApiError(error);
  const fieldMessages = Object.values(apiError.fieldErrors).flat();
  if (apiError.status === 400 && fieldMessages.length > 0 && !apiError.problem.detail) {
    return fieldMessages[0];
  }
  return apiError.message;
};

export const applyProblemToForm = <TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  knownFields: readonly string[] = [],
): string[] => {
  const apiError = toApiError(error);
  const unmatched: string[] = [];
  let focused = false;

  Object.entries(apiError.fieldErrors).forEach(([key, messages]) => {
    const path = toFieldPath(key);
    const root = path.split(".")[0];
    const message = messages.join(" ");
    if (knownFields.length === 0 || knownFields.includes(root)) {
      setError(path as Path<TFieldValues>, { type: "server", message }, { shouldFocus: !focused });
      focused = true;
    } else {
      unmatched.push(message);
    }
  });

  return unmatched;
};

export const getProblemCode = (error: unknown): string | undefined =>
  toApiError(error).problem.code;

export const IDEMPOTENCY_IN_PROGRESS_MESSAGE =
  "A previous request is still being processed. Please try again in a moment.";

export const isIdempotencyInProgress = (error: unknown): boolean =>
  getProblemCode(error) === "idempotency_in_progress";

export const isConcurrencyConflict = (error: unknown): boolean => {
  const apiError = toApiError(error);
  return (
    apiError.status === 412 ||
    apiError.status === 428 ||
    (apiError.status === 409 && apiError.problem.code === "concurrency_conflict")
  );
};

export const isNotifiedGlobally = (error: unknown): boolean => {
  const apiError = toApiError(error);
  return (
    apiError.isNetworkError ||
    apiError.status === 403 ||
    apiError.status === 429 ||
    apiError.status >= 500
  );
};

export type FormErrorResolution = {
  conflict: boolean;
  message: string | null;
};

export const resolveFormError = <TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  knownFields: readonly string[],
): FormErrorResolution => {
  if (isConcurrencyConflict(error)) {
    return { conflict: true, message: null };
  }

  const apiError = toApiError(error);
  if (isNotifiedGlobally(apiError)) {
    return { conflict: false, message: null };
  }

  const unmatched = applyProblemToForm(apiError, setError, knownFields);
  const hasFieldErrors = Object.keys(apiError.fieldErrors).length > unmatched.length;

  if (unmatched.length > 0) {
    return { conflict: false, message: unmatched.join(" ") };
  }
  return { conflict: false, message: hasFieldErrors ? null : apiError.message };
};
