export async function authFetch(
  url: string,
  options: RequestInit = {}
) {
  // Keep each tab/window authenticated independently; refresh retains this storage.
  const token = sessionStorage.getItem("cipd_token");

  if (!token) {
    sessionStorage.removeItem("cipd_user");
    window.location.replace("/login");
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
  const requestUrl = url.replace(/^http:\/\/(127\.0\.0\.1|localhost):8000(?=\/|$)/, "/api");
  const response = await fetch(requestUrl, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    sessionStorage.removeItem("cipd_user");
    sessionStorage.removeItem("cipd_token");
    window.location.replace("/login");
  }

  return response;
}
