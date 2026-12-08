// Path prefix where the portal is mounted, for example "/ambassador".
// Next.js inlines NEXT_PUBLIC_BASE_PATH at build time; it is empty for a root deployment.
let configuredBasePath = "";
try {
  configuredBasePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
} catch {
  // `process` is unavailable outside a Next.js build (for example, unit tests).
}

export const BASE_PATH = configuredBasePath.replace(/\/+$/, "");

/**
 * Prefix a root-relative portal path with the mounted base path.
 * Use for plain fetch() calls and window.location navigation; Next.js
 * <Link>, router.push/replace and redirect() already add the base path.
 */
export function withBasePath(path: string) {
  return BASE_PATH && path.startsWith("/") && !path.startsWith("//")
    ? `${BASE_PATH}${path}`
    : path;
}

export const LOGIN_PATH = withBasePath("/login");

export async function authFetch(
  url: string,
  options: RequestInit = {}
) {
  // Keep each tab/window authenticated independently; refresh retains this storage.
  const token = sessionStorage.getItem("cipd_token");

  if (!token) {
    sessionStorage.removeItem("cipd_user");
    window.location.replace(LOGIN_PATH);
    throw new Error("No authentication token.");
  }

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  // Route legacy API addresses through this portal in both local and hosted builds.
  const requestUrl = withBasePath(
    url.replace(/^http:\/\/(127\.0\.0\.1|localhost):8000(?=\/|$)/, "/api")
  );
  const response = await fetch(requestUrl, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    sessionStorage.removeItem("cipd_user");
    sessionStorage.removeItem("cipd_token");
    window.location.replace(LOGIN_PATH);
  }

  return response;
}
