import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import { Alert, Box, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { ErrorCode, useDropzone, type FileRejection } from "react-dropzone";

import { formatFileSize } from "@/utils/format";

type FileUploaderProps = {
  accept: Record<string, string[]>;
  maxSize: number;
  maxFiles: number;
  disabled?: boolean;
  hint?: string;
  onFilesAccepted: (files: File[]) => void;
};

const describeRejection = (rejection: FileRejection, maxSize: number, maxFiles: number) => {
  const [error] = rejection.errors;
  switch (error?.code) {
    case ErrorCode.FileTooLarge:
      return `${rejection.file.name} is larger than ${formatFileSize(maxSize)}.`;
    case ErrorCode.FileInvalidType:
      return `${rejection.file.name} is not a supported file type.`;
    case ErrorCode.TooManyFiles:
      return `You can add at most ${maxFiles} more file${maxFiles === 1 ? "" : "s"}.`;
    default:
      return `${rejection.file.name}: ${error?.message ?? "file rejected"}.`;
  }
};

export const FileUploader = ({
  accept,
  maxSize,
  maxFiles,
  disabled = false,
  hint,
  onFilesAccepted,
}: FileUploaderProps) => {
  const [errors, setErrors] = useState<string[]>([]);
  const isDisabled = disabled || maxFiles <= 0;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize,
    maxFiles,
    multiple: maxFiles > 1,
    disabled: isDisabled,
    onDrop: (accepted, rejected) => {
      const tooMany = rejected.some((item) =>
        item.errors.some((error) => error.code === ErrorCode.TooManyFiles),
      );
      const messages = tooMany
        ? [describeRejection(rejected[0], maxSize, maxFiles)]
        : rejected.map((item) => describeRejection(item, maxSize, maxFiles));
      setErrors(messages);
      if (accepted.length > 0) {
        onFilesAccepted(accepted);
      }
    },
  });

  return (
    <Stack spacing={1}>
      <Box
        {...getRootProps()}
        sx={{
          border: 2,
          borderStyle: "dashed",
          borderColor: isDragActive ? "primary.main" : "divider",
          borderRadius: 2,
          bgcolor: isDragActive ? "action.hover" : "background.paper",
          p: 3,
          textAlign: "center",
          cursor: isDisabled ? "not-allowed" : "pointer",
          opacity: isDisabled ? 0.6 : 1,
          transition: "border-color 150ms, background-color 150ms",
        }}
      >
        <input {...getInputProps()} aria-label="Upload files" />
        <CloudUploadOutlinedIcon
          color={isDisabled ? "disabled" : "primary"}
          sx={{ fontSize: 36 }}
        />
        <Typography variant="subtitle2">
          {isDragActive ? "Drop the files here" : "Drag and drop files, or click to browse"}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Box>
      {errors.length > 0 && (
        <Alert severity="warning" onClose={() => setErrors([])}>
          {errors.map((message) => (
            <div key={message}>{message}</div>
          ))}
        </Alert>
      )}
    </Stack>
  );
};
