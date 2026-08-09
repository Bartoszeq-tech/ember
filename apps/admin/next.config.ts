import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@anymatch/api", "@anymatch/db"],
};

export default nextConfig;
