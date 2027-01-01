import { useCallback, type ReactNode } from "react";

import type { Role } from "@/types/api";

import { useUser } from "./auth";

export const ROLES = {
  ADMIN: "Admin",
  VIEWER: "Viewer",
} as const satisfies Record<string, Role>;

export const useAuthorization = () => {
  const { data: user } = useUser();

  const checkAccess = useCallback(
    ({ allowedRoles }: { allowedRoles: readonly Role[] }) =>
      !!user && allowedRoles.includes(user.role),
    [user],
  );

  return {
    checkAccess,
    role: user?.role ?? null,
    canWrite: user?.role === ROLES.ADMIN,
  };
};

type AuthorizationProps = {
  allowedRoles: readonly Role[];
  forbiddenFallback?: ReactNode;
  children: ReactNode;
};

export const Authorization = ({
  allowedRoles,
  forbiddenFallback = null,
  children,
}: AuthorizationProps) => {
  const { checkAccess } = useAuthorization();
  return checkAccess({ allowedRoles }) ? children : forbiddenFallback;
};
