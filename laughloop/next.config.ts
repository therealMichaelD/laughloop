import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  API_NO_STORE_HEADERS,
  createSecurityHeaders,
} from "./lib/security-headers";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: createSecurityHeaders(process.env.NODE_ENV === "development"),
      },
      {
        source: "/api/:path*",
        headers: API_NO_STORE_HEADERS,
      },
    ];
  },
};

export default nextConfig;
