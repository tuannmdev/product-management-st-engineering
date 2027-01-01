import { Box, CssBaseline, ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Suspense, useState, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";

import { MainErrorFallback } from "@/components/errors/main";
import { ErrorState } from "@/components/ui/error-state";
import { Notifications } from "@/components/ui/notifications";
import { Spinner } from "@/components/ui/spinner";
import { AuthLoader } from "@/lib/auth";
import { getErrorMessage } from "@/lib/problem-details";
import { queryConfig } from "@/lib/react-query";

import { theme } from "./theme";

type AppProviderProps = {
  children: ReactNode;
  queryClient?: QueryClient;
};

export const AppProvider = ({ children, queryClient: providedClient }: AppProviderProps) => {
  const [queryClient] = useState(
    () => providedClient ?? new QueryClient({ defaultOptions: queryConfig }),
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Suspense fallback={<Spinner minHeight="100vh" />}>
        <ErrorBoundary FallbackComponent={MainErrorFallback}>
          <QueryClientProvider client={queryClient}>
            {import.meta.env.DEV && import.meta.env.MODE !== "test" && (
              <ReactQueryDevtools buttonPosition="bottom-left" />
            )}
            <Notifications />
            <AuthLoader
              renderLoading={() => <Spinner minHeight="100vh" />}
              renderError={(error, retry) => (
                <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
                  <ErrorState
                    title="Unable to restore your session"
                    message={getErrorMessage(error)}
                    onRetry={retry}
                  />
                </Box>
              )}
            >
              {children}
            </AuthLoader>
          </QueryClientProvider>
        </ErrorBoundary>
      </Suspense>
    </ThemeProvider>
  );
};
