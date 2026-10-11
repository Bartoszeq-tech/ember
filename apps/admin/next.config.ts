import type { NextConfig } from "next";
import { apiUrl } from "./src/lib/env";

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

export default nextConfig;
