import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { apiUrl } from "./src/lib/env";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ["@anymatch/api"],
  images: {
    // Placeholder tournament banners
    remotePatterns: [{ protocol: "https", hostname: "media.valorant-api.com" }],
  },
  async rewrites() {
    return [
      {
        source: "/api/auth/:path*",
        destination: `${apiUrl}/api/auth/:path*`,
      },
      {
        source: "/trpc/:path*",
        destination: `${apiUrl}/trpc/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
