export const getSafeRedirect = (
  redirectTo: string | null | undefined,
  fallback: string,
): string => {
  if (!redirectTo || !redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    return fallback;
  }
  return redirectTo;
};
