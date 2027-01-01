import { Suspense } from "react";
import { ErrorBoundary as ReactErrorBoundary } from "react-error-boundary";
import { Outlet, useLocation } from "react-router";

import { RouteError } from "@/components/errors/route-error";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { ErrorState } from "@/components/ui/error-state";
import { Spinner } from "@/components/ui/spinner";

export const ErrorBoundary = () => (
  <DashboardLayout>
    <RouteError />
  </DashboardLayout>
);

const AppRoot = () => {
  const location = useLocation();

  return (
    <DashboardLayout>
      <Suspense fallback={<Spinner />}>
        <ReactErrorBoundary
          key={location.pathname}
          fallbackRender={({ resetErrorBoundary }) => (
            <ErrorState
              message="This section failed to render. You can try again or navigate elsewhere."
              onRetry={resetErrorBoundary}
            />
          )}
        >
          <Outlet />
        </ReactErrorBoundary>
      </Suspense>
    </DashboardLayout>
  );
};

export default AppRoot;
