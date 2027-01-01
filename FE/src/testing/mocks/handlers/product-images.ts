import { http, HttpResponse } from "msw";

import { findProduct } from "../catalog-rules";
import type { MockImage } from "../catalog-seed";
import { toImageViews } from "../catalog-views";
import { persistDb } from "../db";
import {
  apiUrl,
  businessRule,
  networkDelay,
  newId,
  notFound,
  requireAdmin,
  validationProblem,
} from "../utils";

const MAX_IMAGES = 10;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const INLINE_LIMIT_BYTES = 256 * 1024;
const SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PLACEHOLDER_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><rect width='100%' height='100%' fill='#ECECEE'/></svg>",
)}`;

const toDataUrl = async (file: File) => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `data:${file.type};base64,${btoa(binary)}`;
};

export const productImageHandlers = [
  http.post(apiUrl("/products/:productId/images"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.productId as string);
    if (!product) {
      return notFound("Product");
    }
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || file.size === 0) {
      return validationProblem({ file: ["The file is empty."] });
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return validationProblem({ file: ["The file must not exceed 5 MB."] });
    }
    if (!SUPPORTED_TYPES.includes(file.type)) {
      return validationProblem({ file: ["Only JPEG, PNG and WebP images are supported."] });
    }
    if (product.images.length >= MAX_IMAGES) {
      return businessRule(
        "product.too_many_images",
        `A product can have at most ${MAX_IMAGES} images.`,
      );
    }
    const image: MockImage = {
      id: newId(),
      url: file.size <= INLINE_LIMIT_BYTES ? await toDataUrl(file) : PLACEHOLDER_URL,
      contentType: file.type,
      sizeBytes: file.size,
    };
    product.images.push(image);
    persistDb();
    const views = toImageViews(product.images);
    return HttpResponse.json(views[views.length - 1], { status: 201 });
  }),

  http.put(apiUrl("/products/:productId/images/order"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.productId as string);
    if (!product) {
      return notFound("Product");
    }
    const { imageIds = [] } = (await request.json()) as { imageIds?: string[] };
    const current = product.images.map((image) => image.id);
    const isPermutation =
      imageIds.length === current.length &&
      new Set(imageIds).size === imageIds.length &&
      imageIds.every((id) => current.includes(id));
    if (!isPermutation) {
      return validationProblem({
        imageIds: ["The order must contain every image of the product exactly once."],
      });
    }
    product.images = imageIds.map(
      (id) => product.images.find((image) => image.id === id) as MockImage,
    );
    persistDb();
    return HttpResponse.json(toImageViews(product.images));
  }),

  http.delete(apiUrl("/products/:productId/images/:imageId"), async ({ request, params }) => {
    await networkDelay();
    const { error } = requireAdmin(request);
    if (error) {
      return error;
    }
    const product = findProduct(params.productId as string);
    if (!product) {
      return notFound("Product");
    }
    if (!product.images.some((image) => image.id === params.imageId)) {
      return notFound("Product image");
    }
    product.images = product.images.filter((image) => image.id !== params.imageId);
    persistDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
