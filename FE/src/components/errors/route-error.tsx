import { Box, Button } from "@mui/material";
import { isRouteErrorResponse, Link as RouterLink, useRouteError } from "react-router";

import { ErrorState } from "@/components/ui/error-state";
import { paths } from "@/config/paths";
import { ApiError } from "@/lib/api-error";
import { ResponseValidationError } from "@/lib/response-validation-error";

const describe = (error: unknown) => {
  if (
    (error instanceof ApiError && error.status === 404) ||
    (isRouteErrorResponse(error) && error.status === 404)
  ) {
    return {
      title: "Not found",
      message: "The resource you are looking for does not exist or has been removed.",
    };
  }
  if (error instanceof ApiError) {
    return { title: "Unable to load this page", message: error.message };
  }
  if (error instanceof ResponseValidationError) {
    return { title: "Unexpected response", message: error.message };
  }
  return {
    title: "Something went wrong",
    message: "An unexpected error occurred while loading this page.",
  };
};

export const RouteError = () => {
  const error = useRouteError();
  const { title, message } = describe(error);

  return (
    <Box sx={{ py: 4 }}>
      <ErrorState
        title={title}
        message={message}
        action={
          <>
            <Button variant="outlined" onClick={() => window.location.reload()}>
              Reload
            </Button>
            <Button component={RouterLink} to={paths.app.dashboard.getHref()} variant="contained">
              Go to dashboard
            </Button>
          </>
        }
      />
    </Box>
  );
};
