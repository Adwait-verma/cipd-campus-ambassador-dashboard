import type { NextConfig } from "next";

// Mount point for the portal, e.g. "/ambassador" for https://cipd.iiitd.ac.in/ambassador.
// Leave unset for local development at the site root. Fixed at build time.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");
if (basePath && !/^(\/[A-Za-z0-9._~-]+)+$/.test(basePath)) {
  throw new Error(`NEXT_PUBLIC_BASE_PATH must look like "/ambassador"; received "${basePath}".`);
}

const nextConfig: NextConfig = {
  output: "standalone",
  basePath: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  async rewrites() {
    const backend = (process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
    // With a base path, Next.js matches this as `${basePath}/api/:path*`.
    return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  },
};

export default nextConfig;
