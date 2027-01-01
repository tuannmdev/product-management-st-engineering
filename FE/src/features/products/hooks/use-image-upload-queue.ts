import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import { getErrorMessage, getProblemCode, toApiError } from "@/lib/problem-details";

import { refreshProduct } from "../api/invalidate-product";
import { uploadProductImage } from "../api/upload-product-image";

export type UploadStatus = "queued" | "uploading" | "error";

export type UploadItem = {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: UploadStatus;
  error?: string;
};

const describeUploadError = (error: unknown) => {
  const apiError = toApiError(error);
  if (apiError.status === 413 || getProblemCode(error) === "payload_too_large") {
    return "The file is larger than 5 MB.";
  }
  if (getProblemCode(error) === "product.too_many_images") {
    return "This product already has the maximum of 10 images.";
  }
  const fileErrors = apiError.fieldErrors.file ?? apiError.fieldErrors.File;
  if (fileErrors?.length) {
    return fileErrors.join(" ");
  }
  return getErrorMessage(error);
};

export const useImageUploadQueue = (productId: string) => {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  const queue = useRef<UploadItem[]>([]);
  const running = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const previews = useRef(new Set<string>());

  const patch = useCallback((id: string, changes: Partial<UploadItem>) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, []);

  const discard = useCallback((id: string) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) {
        URL.revokeObjectURL(item.previewUrl);
        previews.current.delete(item.previewUrl);
      }
      return current.filter((entry) => entry.id !== id);
    });
  }, []);

  const run = useCallback(async () => {
    if (running.current) {
      return;
    }
    running.current = true;
    while (queue.current.length > 0) {
      const item = queue.current.shift();
      if (!item) {
        break;
      }
      controller.current = new AbortController();
      patch(item.id, { status: "uploading", progress: 0, error: undefined });
      try {
        await uploadProductImage({
          productId,
          file: item.file,
          signal: controller.current.signal,
          onProgress: (progress) => patch(item.id, { progress }),
        });
        discard(item.id);
        refreshProduct(queryClient, productId);
      } catch (error) {
        if (controller.current?.signal.aborted) {
          break;
        }
        patch(item.id, { status: "error", error: describeUploadError(error) });
      }
    }
    controller.current = null;
    running.current = false;
  }, [discard, patch, productId, queryClient]);

  const addFiles = useCallback(
    (files: File[]) => {
      const added = files.map<UploadItem>((file) => {
        const previewUrl = URL.createObjectURL(file);
        previews.current.add(previewUrl);
        return { id: crypto.randomUUID(), file, previewUrl, progress: 0, status: "queued" };
      });
      setItems((current) => [...current, ...added]);
      queue.current.push(...added);
      void run();
    },
    [run],
  );

  const retry = useCallback(
    (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (!item) {
        return;
      }
      patch(id, { status: "queued", progress: 0, error: undefined });
      queue.current.push(item);
      void run();
    },
    [items, patch, run],
  );

  useEffect(() => {
    const urls = previews.current;
    return () => {
      controller.current?.abort();
      queue.current = [];
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const pendingCount = items.filter((item) => item.status !== "error").length;

  return { items, addFiles, retry, discard, pendingCount };
};
