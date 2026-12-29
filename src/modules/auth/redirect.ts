/** Resolve an auth return path without accepting an external destination. */
export function sanitizeRedirectPath(nextPath?: string | null, fallback = "/") {
  if (!nextPath?.startsWith("/") || nextPath.startsWith("//") || /[\\\p{Cc}]/u.test(nextPath)) {
    return fallback;
  }
  // Dot segments can turn an apparently local path into a network-path reference.
  const target = new URL(nextPath, "https://app.invalid");
  if (target.pathname.startsWith("//")) return fallback;
  return nextPath;
}
