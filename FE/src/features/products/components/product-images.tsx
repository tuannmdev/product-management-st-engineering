import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import ReplayIcon from "@mui/icons-material/Replay";
import StarOutlineIcon from "@mui/icons-material/StarOutlined";
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";

import { ConfirmationDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FileUploader } from "@/components/ui/file-uploader";
import { useNotifications } from "@/components/ui/notifications";
import { useAuthorization } from "@/lib/authorization";
import { getErrorMessage } from "@/lib/problem-details";
import type { ProductDetails, ProductImage } from "@/types/catalog";
import { formatFileSize } from "@/utils/format";

import { useDeleteProductImage } from "../api/delete-product-image";
import { useReorderProductImages } from "../api/reorder-product-images";
import { useImageUploadQueue, type UploadItem } from "../hooks/use-image-upload-queue";

export const MAX_IMAGES = 10;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

type ProductImagesProps = {
  product: ProductDetails;
  editable?: boolean;
};

const Thumbnail = ({ src, alt }: { src: string; alt: string }) => (
  <Box
    component="img"
    src={src}
    alt={alt}
    loading="lazy"
    sx={{
      width: "100%",
      aspectRatio: "1 / 1",
      objectFit: "cover",
      display: "block",
      bgcolor: "grey.100",
    }}
  />
);

const UploadTile = ({
  item,
  onRetry,
  onDiscard,
}: {
  item: UploadItem;
  onRetry: (id: string) => void;
  onDiscard: (id: string) => void;
}) => (
  <Box
    sx={{
      border: 1,
      borderColor: item.status === "error" ? "error.main" : "divider",
      borderRadius: 1,
      overflow: "hidden",
    }}
  >
    <Box sx={{ position: "relative", opacity: item.status === "error" ? 0.5 : 0.8 }}>
      <Thumbnail src={item.previewUrl} alt={item.file.name} />
    </Box>
    <Box sx={{ p: 1 }}>
      <Typography variant="caption" noWrap component="div" title={item.file.name}>
        {item.file.name}
      </Typography>
      {item.status === "error" ? (
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="caption" color="error" sx={{ lineHeight: 1.2 }}>
            {item.error}
          </Typography>
          <Stack direction="row">
            <IconButton
              size="small"
              onClick={() => onRetry(item.id)}
              aria-label={`Retry ${item.file.name}`}
            >
              <ReplayIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => onDiscard(item.id)}
              aria-label={`Discard ${item.file.name}`}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      ) : (
        <>
          <LinearProgress
            variant={item.status === "queued" ? "indeterminate" : "determinate"}
            value={item.progress}
            sx={{ mt: 0.5 }}
          />
          <Typography variant="caption" color="text.secondary">
            {item.status === "queued"
              ? "Waiting…"
              : `${item.progress}% of ${formatFileSize(item.file.size)}`}
          </Typography>
        </>
      )}
    </Box>
  </Box>
);

export const ProductImages = ({ product, editable = false }: ProductImagesProps) => {
  const { canWrite } = useAuthorization();
  const addNotification = useNotifications((state) => state.addNotification);
  const [imageToDelete, setImageToDelete] = useState<ProductImage | null>(null);
  const uploads = useImageUploadQueue(product.id);
  const canManage = canWrite && editable;
  const images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);
  const remainingSlots = Math.max(0, MAX_IMAGES - images.length - uploads.pendingCount);

  const reorder = useReorderProductImages({
    mutationConfig: {
      onError: (error) =>
        addNotification({
          type: "error",
          title: "Unable to reorder images",
          message: getErrorMessage(error),
        }),
    },
  });
  const deleteImage = useDeleteProductImage({
    mutationConfig: {
      onSuccess: () => {
        setImageToDelete(null);
        addNotification({ type: "success", title: "Image deleted" });
      },
      onError: (error) => {
        setImageToDelete(null);
        addNotification({
          type: "error",
          title: "Unable to delete image",
          message: getErrorMessage(error),
        });
      },
    },
  });

  const move = (from: number, to: number) => {
    const ids = images.map((image) => image.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    reorder.mutate({ productId: product.id, imageIds: ids });
  };

  return (
    <Card>
      <CardHeader
        title="Images"
        subheader={`${images.length} / ${MAX_IMAGES} · the first image is the primary image`}
        slotProps={{ title: { variant: "h6" } }}
      />
      <CardContent sx={{ pt: 0 }}>
        <Stack spacing={2}>
          {canManage && (
            <FileUploader
              accept={ACCEPTED_TYPES}
              maxSize={MAX_IMAGE_SIZE}
              maxFiles={remainingSlots}
              onFilesAccepted={uploads.addFiles}
              hint={
                remainingSlots > 0
                  ? `JPEG, PNG or WebP up to 5 MB · ${remainingSlots} slot${remainingSlots === 1 ? "" : "s"} left`
                  : "The maximum number of images has been reached"
              }
            />
          )}

          {images.length === 0 && uploads.items.length === 0 ? (
            <EmptyState
              title="No images"
              description={canManage ? "Upload images to showcase this product." : undefined}
            />
          ) : (
            <Grid container spacing={2}>
              {images.map((image, index) => (
                <Grid key={image.id} size={{ xs: 6, sm: 4, md: 3, lg: 2 }}>
                  <Box
                    sx={{
                      position: "relative",
                      border: 1,
                      borderColor: image.isPrimary ? "primary.main" : "divider",
                      borderRadius: 1,
                      overflow: "hidden",
                    }}
                  >
                    <Thumbnail src={image.url} alt={`${product.name} image ${index + 1}`} />
                    {image.isPrimary && (
                      <Chip
                        label="Primary"
                        size="small"
                        color="primary"
                        sx={{ position: "absolute", top: 8, left: 8 }}
                      />
                    )}
                    {canManage && (
                      <Stack
                        direction="row"
                        sx={{
                          justifyContent: "space-between",
                          bgcolor: "background.paper",
                          borderTop: 1,
                          borderColor: "divider",
                        }}
                      >
                        <Stack direction="row">
                          <IconButton
                            size="small"
                            disabled={index === 0 || reorder.isPending}
                            onClick={() => move(index, index - 1)}
                            aria-label="Move image left"
                          >
                            <ChevronLeftIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            disabled={index === images.length - 1 || reorder.isPending}
                            onClick={() => move(index, index + 1)}
                            aria-label="Move image right"
                          >
                            <ChevronRightIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                        <Stack direction="row">
                          <Tooltip title="Set as primary">
                            <span>
                              <IconButton
                                size="small"
                                disabled={index === 0 || reorder.isPending}
                                onClick={() => move(index, 0)}
                                aria-label="Set as primary image"
                              >
                                <StarOutlineIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton
                              size="small"
                              onClick={() => setImageToDelete(image)}
                              aria-label="Delete image"
                            >
                              <DeleteOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Stack>
                    )}
                  </Box>
                </Grid>
              ))}
              {uploads.items.map((item) => (
                <Grid key={item.id} size={{ xs: 6, sm: 4, md: 3, lg: 2 }}>
                  <UploadTile item={item} onRetry={uploads.retry} onDiscard={uploads.discard} />
                </Grid>
              ))}
            </Grid>
          )}
        </Stack>
      </CardContent>
      <ConfirmationDialog
        open={!!imageToDelete}
        title="Delete image?"
        body="The image will be permanently removed from this product."
        confirmText="Delete"
        tone="error"
        isLoading={deleteImage.isPending}
        onConfirm={() =>
          imageToDelete && deleteImage.mutate({ productId: product.id, imageId: imageToDelete.id })
        }
        onClose={() => setImageToDelete(null)}
      />
    </Card>
  );
};
