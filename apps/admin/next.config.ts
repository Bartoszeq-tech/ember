import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { apiUrl } from "./src/lib/env";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT === "standalone" && {
    output: "standalone",
    outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  }),
  transpilePackages: ["@ember/api"],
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
        source: "/transfer/:path*",
        destination: `${apiUrl}/transfer/:path*`,
      },
      {
        source: "/files/:path*",
        destination: `${apiUrl}/files/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
