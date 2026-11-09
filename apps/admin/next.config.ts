import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { apiUrl } from "./src/lib/env";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ["@anymatch/api"],
  devIndicators: {
    position: "top-right",
  },
  async rewrites() {
    return [
      {
        source: "/api/health",
        destination: `${apiUrl}/health`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${apiUrl}/api/auth/:path*`,
      },
      {
        source: "/trpc/:path*",
        destination: `${apiUrl}/trpc/:path*`,
      },
      {
        source: "/uploads",
        destination: `${apiUrl}/uploads`,
      },
      {
        source: "/files/:path*",
        destination: `${apiUrl}/files/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
